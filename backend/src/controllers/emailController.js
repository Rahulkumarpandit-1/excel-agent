import Lead from '../models/Lead.js';
import EmailQueue from '../models/EmailQueue.js';
import Setting from '../models/Setting.js';
import { generateEmail } from '../utils/aiClient.js';
import logger from '../utils/logger.js';
import { Op } from 'sequelize';

// @desc    Generate AI email drafts for selected leads
// @route   POST /api/emails/generate
// @access  Private
export const generateDrafts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { leadIds } = req.body;

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      res.status(400);
      throw new Error('Please provide an array of lead IDs to generate emails for.');
    }

    const leads = await Lead.findAll({ where: { id: { [Op.in]: leadIds }, userId } });

    if (leads.length === 0) {
      res.status(404);
      throw new Error('No leads found for the provided IDs.');
    }

    // Load user settings for AI keys and company name
    const settings = await Setting.findOne({ where: { userId } });

    const results = [];

    for (const lead of leads) {
      try {
        const draft = await generateEmail(lead, settings);
        results.push({
          leadId: lead.id,
          name: lead.name,
          email: lead.email,
          company: lead.company,
          subject: draft.subject,
          body: draft.body,
          success: true
        });
        logger.info(`AI draft generated for lead: ${lead.name}`);
      } catch (err) {
        logger.error(`Failed to generate draft for ${lead.name}: ${err.message}`);
        results.push({
          leadId: lead.id,
          name: lead.name,
          email: lead.email,
          success: false,
          error: err.message
        });
      }
    }

    res.status(200).json({ success: true, drafts: results });
  } catch (error) {
    next(error);
  }
};

// @desc    Add email drafts to the sending queue
// @route   POST /api/emails/queue
// @access  Private
export const addToQueue = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { emails } = req.body; // Array of { leadId, subject, body }

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      res.status(400);
      throw new Error('Please provide an array of email drafts to queue.');
    }

    const queued = [];
    for (const email of emails) {
      const { leadId, subject, body } = email;

      // Verify the lead belongs to this user
      const lead = await Lead.findOne({ where: { id: leadId, userId } });
      if (!lead) continue;

      // Avoid duplicate initial queued emails
      const existing = await EmailQueue.findOne({
        where: { leadId, userId, type: 'Initial', status: { [Op.in]: ['Pending', 'Sending', 'Sent'] } }
      });
      if (existing) {
        queued.push({ leadId, skipped: true, reason: 'Already queued or sent.' });
        continue;
      }

      const job = await EmailQueue.create({
        subject,
        body,
        status: 'Pending',
        type: 'Initial',
        scheduledAt: new Date(),
        leadId,
        userId
      });

      // Update lead status to Ready
      await lead.update({ status: 'Ready' });

      queued.push({ leadId, queueId: job.id, queued: true });
      logger.info(`Lead ${lead.name} added to sending queue.`);
    }

    res.status(200).json({ success: true, queued });
  } catch (error) {
    next(error);
  }
};

// @desc    Get email queue status/logs for the user
// @route   GET /api/emails/logs
// @access  Private
export const getLogs = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, status = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { userId };
    if (status) where.status = status;

    const { count, rows } = await EmailQueue.findAndCountAll({
      where,
      include: [{ model: Lead, attributes: ['name', 'email', 'company'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    res.status(200).json({
      success: true,
      total: count,
      totalPages: Math.ceil(count / parseInt(limit)),
      currentPage: parseInt(page),
      logs: rows
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get campaign stats (sent, pending, failed counts)
// @route   GET /api/emails/stats
// @access  Private
export const getCampaignStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [pending, sent, failed, total] = await Promise.all([
      EmailQueue.count({ where: { userId, status: 'Pending' } }),
      EmailQueue.count({ where: { userId, status: 'Sent' } }),
      EmailQueue.count({ where: { userId, status: 'Failed' } }),
      EmailQueue.count({ where: { userId } })
    ]);

    res.status(200).json({ success: true, pending, sent, failed, total });
  } catch (error) {
    next(error);
  }
};
