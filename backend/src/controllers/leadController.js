import xlsx from 'xlsx';
import Lead from '../models/Lead.js';
import logger from '../utils/logger.js';

// Helper to normalize keys to find column names case-insensitively
const findKeyCaseInsensitive = (row, patterns) => {
  const keys = Object.keys(row);
  for (const pattern of patterns) {
    const key = keys.find(k => k.trim().toLowerCase() === pattern.toLowerCase());
    if (key) return row[key];
  }
  
  // Regex search fallback
  for (const pattern of patterns) {
    const regex = new RegExp(pattern, 'i');
    const key = keys.find(k => regex.test(k.trim()));
    if (key) return row[key];
  }
  
  return null;
};

// @desc    Upload Excel leads
// @route   POST /api/leads/upload
// @access  Private
export const uploadLeads = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload an Excel file');
    }

    const userId = req.user.id;
    
    // Parse workbook from memory buffer
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      res.status(400);
      throw new Error('Spreadsheet is empty');
    }

    const worksheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(worksheet, { defval: '' });

    if (rows.length === 0) {
      res.status(400);
      throw new Error('No rows found in the sheet');
    }

    // Load existing leads for this user to perform database deduplication
    const existingLeads = await Lead.findAll({
      where: { userId },
      attributes: ['email']
    });
    
    const existingEmailsSet = new Set(
      existingLeads.map(lead => lead.email.trim().toLowerCase())
    );

    const leadsToInsert = [];
    const allProcessedLeads = []; // Contains everything (new, duplicates, errors) for frontend table
    const batchSeenEmails = new Set();
    let duplicatesCount = 0;
    let errorsCount = 0;
    const skippedRowsInfo = [];

    // Loop and normalize columns
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = findKeyCaseInsensitive(row, ['name', 'full name', 'contact name']);
      const company = findKeyCaseInsensitive(row, ['company', 'company name', 'organization']);
      const email = findKeyCaseInsensitive(row, ['email', 'email address', 'mail']);
      const website = findKeyCaseInsensitive(row, ['website', 'site', 'url', 'web']);
      const industry = findKeyCaseInsensitive(row, ['industry', 'sector', 'business type']);

      const rowNumber = i + 2; // Row number in sheet (1-based + 1 for header)

      // Row Validation
      if (!name || !company || !email) {
        errorsCount++;
        skippedRowsInfo.push({
          row: rowNumber,
          reason: `Missing required field: Name (${!!name}), Company (${!!company}), Email (${!!email})`
        });
        
        allProcessedLeads.push({
          name: name ? name.toString().trim() : 'Unknown',
          company: company ? company.toString().trim() : 'Unknown',
          email: email ? email.toString().trim() : 'Missing Required',
          website: website ? website.toString().trim() : '',
          industry: industry ? industry.toString().trim() : '',
          status: 'Failed',
          importStatus: 'Error',
          reason: 'Missing Name, Company, or Email'
        });
        continue;
      }

      const cleanEmail = email.toString().trim().toLowerCase();
      
      // Email format check
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        errorsCount++;
        skippedRowsInfo.push({
          row: rowNumber,
          reason: `Invalid email format: "${email}"`
        });
        
        allProcessedLeads.push({
          name: name.toString().trim(),
          company: company.toString().trim(),
          email: cleanEmail,
          website: website ? website.toString().trim() : '',
          industry: industry ? industry.toString().trim() : '',
          status: 'Failed',
          importStatus: 'Error',
          reason: 'Invalid Email Format'
        });
        continue;
      }

      // Deduplication checks
      if (existingEmailsSet.has(cleanEmail) || batchSeenEmails.has(cleanEmail)) {
        duplicatesCount++;
        allProcessedLeads.push({
          name: name.toString().trim(),
          company: company.toString().trim(),
          email: cleanEmail,
          website: website ? website.toString().trim() : '',
          industry: industry ? industry.toString().trim() : '',
          status: 'New',
          importStatus: 'Duplicate',
          reason: 'Email already exists'
        });
        continue;
      }

      // Add to batch seen
      batchSeenEmails.add(cleanEmail);

      const newLead = {
        name: name.toString().trim(),
        company: company.toString().trim(),
        email: cleanEmail,
        website: website ? website.toString().trim() : null,
        industry: industry ? industry.toString().trim() : null,
        status: 'New',
        userId: userId
      };

      leadsToInsert.push(newLead);
      allProcessedLeads.push({
        ...newLead,
        importStatus: 'Imported',
        reason: 'Success'
      });
    }

    // Bulk insert new leads
    if (leadsToInsert.length > 0) {
      await Lead.bulkCreate(leadsToInsert);
      logger.info(`Successfully bulk created ${leadsToInsert.length} leads for user ID ${userId}`);
    }

    // Fetch total count of leads for user
    const totalLeadsCount = await Lead.count({ where: { userId } });

    res.status(200).json({
      success: true,
      summary: {
        totalRows: rows.length,
        inserted: leadsToInsert.length,
        duplicates: duplicatesCount,
        errors: errorsCount,
        totalLeadsCount,
        skippedRows: skippedRowsInfo
      },
      insertedLeads: allProcessedLeads // Return all rows for complete preview table
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get lead stats
// @route   GET /api/leads/stats
// @access  Private
export const getLeadStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const totalLeads = await Lead.count({ where: { userId } });
    
    // Future stats (placeholders for now until subsequent phases are completed)
    const sentLeads = await Lead.count({ where: { userId, status: 'Sent' } });
    const failedLeads = await Lead.count({ where: { userId, status: 'Failed' } });
    const repliedLeads = await Lead.count({ where: { userId, status: 'Replied' } });
    
    const replyRate = totalLeads > 0 && sentLeads > 0 
      ? `${Math.round((repliedLeads / sentLeads) * 100)}%` 
      : '0%';

    res.status(200).json({
      success: true,
      stats: {
        totalLeads,
        sent: sentLeads,
        failed: failedLeads,
        replies: repliedLeads,
        replyRate
      }
    });
  } catch (error) {
    next(error);
  }
};
