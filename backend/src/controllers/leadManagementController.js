import { Op } from 'sequelize';
import Lead from '../models/Lead.js';
import logger from '../utils/logger.js';

// @desc    Get paginated leads with search and filter
// @route   GET /api/leads
// @access  Private
export const getLeads = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, search = '', status = '' } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    // Construct search/filter query
    const where = { userId };

    if (status) {
      where.status = status;
    }

    if (search.trim() !== '') {
      const searchTerms = `%${search.trim()}%`;
      where[Op.or] = [
        { name: { [Op.like]: searchTerms } },
        { company: { [Op.like]: searchTerms } },
        { email: { [Op.like]: searchTerms } },
        { industry: { [Op.like]: searchTerms } }
      ];
    }

    const { count, rows } = await Lead.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    });

    res.status(200).json({
      success: true,
      total: count,
      totalPages: Math.ceil(count / parseInt(limit)),
      currentPage: parseInt(page),
      leads: rows
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Update lead details or status
// @route   PUT /api/leads/:id
// @access  Private
export const updateLead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { name, company, email, website, industry, status } = req.body;

    const lead = await Lead.findOne({ where: { id, userId } });

    if (!lead) {
      res.status(404);
      throw new Error('Lead not found');
    }

    // Verify fields
    if (name) lead.name = name.trim();
    if (company) lead.company = company.trim();
    if (email) {
      const cleanEmail = email.trim().toLowerCase();
      // Verify format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        res.status(400);
        throw new Error('Invalid email format');
      }
      lead.email = cleanEmail;
    }
    
    if (website !== undefined) lead.website = website ? website.trim() : null;
    if (industry !== undefined) lead.industry = industry ? industry.trim() : null;
    
    if (status) {
      const allowedStatuses = ['New', 'Ready', 'Sent', 'Failed', 'Replied'];
      if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error('Invalid status value');
      }
      lead.status = status;
    }

    await lead.save();
    logger.info(`Lead ID ${lead.id} successfully updated by user ID ${userId}`);

    res.status(200).json({
      success: true,
      lead
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private
export const deleteLead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const lead = await Lead.findOne({ where: { id, userId } });

    if (!lead) {
      res.status(404);
      throw new Error('Lead not found');
    }

    await lead.destroy();
    logger.info(`Lead ID ${id} successfully deleted by user ID ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Lead deleted successfully'
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Create lead manually
// @route   POST /api/leads
// @access  Private
export const createLead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name, company, email, website, industry } = req.body;

    if (!name || !company || !email) {
      res.status(400);
      throw new Error('Name, company, and email are required');
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      res.status(400);
      throw new Error('Invalid email format');
    }

    // Check for existing lead with same email for this user
    const existing = await Lead.findOne({ where: { userId, email: cleanEmail } });
    if (existing) {
      res.status(400);
      throw new Error('A lead with this email address already exists');
    }

    const lead = await Lead.create({
      userId,
      name: name.trim(),
      company: company.trim(),
      email: cleanEmail,
      website: website ? website.trim() : null,
      industry: industry ? industry.trim() : null,
      status: 'New'
    });

    logger.info(`Lead manually created by user ID ${userId} | Lead ID: ${lead.id}`);

    res.status(201).json({
      success: true,
      lead
    });

  } catch (error) {
    next(error);
  }
};

