import express from 'express';
import { uploadLeads, getLeadStats } from '../controllers/leadController.js';
import { getLeads, updateLead, deleteLead, createLead } from '../controllers/leadManagementController.js';
import { protect } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Route: GET /api/leads/stats
// Returns numeric counts for the user dashboard
router.get('/stats', protect, getLeadStats);

// Route: POST /api/leads/upload
// Secure endpoint that expects multipart/form-data with key 'file'
router.post('/upload', protect, upload.single('file'), uploadLeads);

// Route: GET /api/leads
// Returns list of leads with pagination, search, and status filters
router.get('/', protect, getLeads);

// Route: POST /api/leads
// Manually creates a new lead
router.post('/', protect, createLead);

// Route: PUT /api/leads/:id
// Updates lead fields or status
router.put('/:id', protect, updateLead);

// Route: DELETE /api/leads/:id
// Deletes a lead
router.delete('/:id', protect, deleteLead);

export default router;
