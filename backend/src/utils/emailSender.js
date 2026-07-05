import nodemailer from 'nodemailer';
import logger from './logger.js';

/**
 * Resolves SMTP config: merges DB settings with .env fallbacks.
 * DB settings (saved via the Settings page) take priority over .env.
 */
function resolveSmtp(settings) {
  return {
    host: settings?.smtpHost || process.env.SMTP_HOST,
    port: parseInt(settings?.smtpPort || process.env.SMTP_PORT || '587'),
    user: settings?.smtpUser || process.env.SMTP_USER,
    pass: settings?.smtpPass || process.env.SMTP_PASS,
    from: settings?.fromEmail || process.env.FROM_EMAIL,
    company: settings?.companyName || 'AI Outreach',
    signature: settings?.signature || ''
  };
}

/**
 * Sends a single email to a real recipient.
 * Uses Gmail (or any SMTP) from settings or .env.
 * Falls back to Ethereal test preview ONLY if no SMTP credentials at all.
 */
export async function sendEmail({ to, subject, body, settings }) {
  const smtp = resolveSmtp(settings);

  let transport;
  let usingEthereal = false;

  if (smtp.host && smtp.user && smtp.pass && !smtp.pass.includes('YOUR_16_CHAR')) {
    // Real SMTP transport (Gmail, Resend, Mailtrap, etc.)
    transport = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass
      },
      tls: {
        rejectUnauthorized: false // needed for some Gmail configs
      }
    });
    logger.info(`Using SMTP: ${smtp.host}:${smtp.port} as ${smtp.user}`);
  } else {
    // Ethereal test fallback — email won't arrive in inbox, only previewable via URL
    logger.warn('⚠️  No real SMTP configured — using Ethereal test inbox. Emails will NOT reach real inboxes!');
    logger.warn('  → To send real emails: set SMTP_USER + SMTP_PASS in backend/.env');
    usingEthereal = true;
    const testAccount = await nodemailer.createTestAccount();
    transport = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  }

  const fromAddress = smtp.from || smtp.user || 'outreach@ai-agent.dev';
  const signature = smtp.signature ? `\n\n--\n${smtp.signature}` : '';

  const info = await transport.sendMail({
    from: `"${smtp.company}" <${fromAddress}>`,
    to,
    subject,
    text: body + signature,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#333">${
      (body + signature).replace(/\n/g, '<br>')
    }</div>`
  });

  if (usingEthereal) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    logger.info(`📬 Ethereal preview (not a real inbox): ${previewUrl}`);
  } else {
    logger.info(`✅ Email sent to ${to} | messageId: ${info.messageId}`);
  }

  return {
    accepted: info.accepted,
    messageId: info.messageId,
    previewUrl: usingEthereal ? nodemailer.getTestMessageUrl(info) : null
  };
}
