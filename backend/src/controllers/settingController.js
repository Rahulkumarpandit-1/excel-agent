import Setting from '../models/Setting.js';
import logger from '../utils/logger.js';

// @desc    Get current user's settings
// @route   GET /api/settings
// @access  Private
export const getSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let settings = await Setting.findOne({ where: { userId } });

    if (!settings) {
      // Auto-create a blank settings row for this user
      settings = await Setting.create({ userId });
    }

    // Mask sensitive API keys for transport — only return last 6 chars
    const safeSettings = {
      ...settings.toJSON(),
      smtpPass: settings.smtpPass ? '••••••' + settings.smtpPass.slice(-4) : '',
      openaiApiKey: settings.openaiApiKey ? '••••••' + settings.openaiApiKey.slice(-6) : '',
      geminiApiKey: settings.geminiApiKey ? '••••••' + settings.geminiApiKey.slice(-6) : ''
    };

    res.status(200).json({ success: true, settings: safeSettings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user's settings
// @route   PUT /api/settings
// @access  Private
export const updateSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const updates = req.body;

    let settings = await Setting.findOne({ where: { userId } });

    if (!settings) {
      settings = await Setting.create({ userId });
    }

    const allowedFields = [
      'smtpHost', 'smtpPort', 'smtpUser', 'smtpPass',
      'fromEmail', 'openaiApiKey', 'geminiApiKey',
      'signature', 'companyName', 'followUpDays', 'theme'
    ];

    for (const field of allowedFields) {
      // Only update if the value is explicitly provided AND not a masked placeholder
      if (updates[field] !== undefined && !String(updates[field]).startsWith('••••••')) {
        settings[field] = updates[field];
      }
    }

    await settings.save();
    logger.info(`Settings updated for user ID ${userId}`);

    res.status(200).json({ success: true, message: 'Settings saved successfully.' });
  } catch (error) {
    next(error);
  }
};
