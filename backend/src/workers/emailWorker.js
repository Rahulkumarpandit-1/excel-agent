import EmailQueue from '../models/EmailQueue.js';
import Lead from '../models/Lead.js';
import Setting from '../models/Setting.js';
import { sendEmail } from '../utils/emailSender.js';
import logger from '../utils/logger.js';
import { Op } from 'sequelize';

const MAX_RETRIES = 3;
const POLL_INTERVAL_MS = 20_000; // 20 seconds
const SEND_DELAY_MS = 5_000;     // 5 second gap between sends

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Schedule follow-up emails based on the user's setting.
 */
async function scheduleFollowUps(queueJob, lead, settings) {
  const delayDays = settings?.followUpDays || 3;
  const followUpTypes = ['FollowUp1', 'FollowUp2', 'FollowUp3'];

  // Check which follow-ups already exist for this lead
  const existing = await EmailQueue.findAll({
    where: { leadId: lead.id, userId: queueJob.userId, type: { [Op.ne]: 'Initial' } }
  });

  const existingTypes = new Set(existing.map((e) => e.type));

  for (let i = 0; i < followUpTypes.length; i++) {
    const followType = followUpTypes[i];
    if (existingTypes.has(followType)) continue;

    const scheduledAt = new Date();
    scheduledAt.setDate(scheduledAt.getDate() + delayDays * (i + 1));

    await EmailQueue.create({
      subject: `Following up: ${queueJob.subject}`,
      body: `Hi ${lead.name},\n\nI just wanted to follow up on my previous email and see if you had a chance to review it.\n\nWould love to connect and discuss how we can help ${lead.company}.\n\nBest regards`,
      scheduledAt,
      status: 'Pending',
      type: followType,
      leadId: lead.id,
      userId: queueJob.userId
    });

    logger.info(`Scheduled ${followType} for lead ${lead.name} on ${scheduledAt.toDateString()}`);
  }
}

/**
 * Main poller that processes pending emails from the queue.
 */
async function processQueue() {
  try {
    const now = new Date();

    // Fetch all pending emails that are due now
    const pendingJobs = await EmailQueue.findAll({
      where: {
        status: 'Pending',
        scheduledAt: { [Op.lte]: now },
        attempts: { [Op.lt]: MAX_RETRIES }
      },
      include: [
        { model: Lead, required: true }
      ],
      order: [['scheduledAt', 'ASC']],
      limit: 20
    });

    if (pendingJobs.length > 0) {
      logger.info(`Email worker: found ${pendingJobs.length} pending job(s) to process.`);
    }

    for (const job of pendingJobs) {
      const lead = job.Lead;

      // Skip if the lead replied — cancel future follow-ups
      if (lead.status === 'Replied') {
        await job.update({ status: 'Failed', error: 'Lead already replied — follow-up cancelled.' });
        continue;
      }

      // Load user settings for SMTP credentials
      const settings = await Setting.findOne({ where: { userId: job.userId } });

      // Mark as Sending
      await job.update({ status: 'Sending', attempts: job.attempts + 1 });

      try {
        await sendEmail({
          to: lead.email,
          subject: job.subject,
          body: job.body,
          settings
        });

        const sentAt = new Date();
        await job.update({ status: 'Sent', sentAt, error: null });

        // Update lead status to Sent if not already replied
        if (lead.status !== 'Replied') {
          await lead.update({ status: 'Sent' });
        }

        // Schedule follow-ups only after first successful initial email
        if (job.type === 'Initial') {
          await scheduleFollowUps(job, lead, settings);
        }

        logger.info(`✅ Email sent successfully to ${lead.email} [${job.type}]`);
        await sleep(SEND_DELAY_MS); // Rate-limit between sends
      } catch (err) {
        logger.error(`❌ Failed to send email to ${lead.email}: ${err.message}`);
        const isFinalAttempt = job.attempts >= MAX_RETRIES;

        await job.update({
          status: isFinalAttempt ? 'Failed' : 'Pending',
          error: err.message
        });

        if (isFinalAttempt && lead.status !== 'Replied') {
          await lead.update({ status: 'Failed' });
        }
      }
    }
  } catch (err) {
    logger.error(`Email worker poll error: ${err.message}`);
  }
}

/**
 * Start the background polling loop.
 */
export function startEmailWorker() {
  logger.info(`Email worker started. Polling every ${POLL_INTERVAL_MS / 1000}s.`);
  processQueue(); // Run immediately on boot
  setInterval(processQueue, POLL_INTERVAL_MS);
}
