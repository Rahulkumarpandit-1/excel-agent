import express from 'express';
import { generateDrafts, addToQueue, getLogs, getCampaignStats } from '../controllers/emailController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/generate', protect, generateDrafts);
router.post('/queue', protect, addToQueue);
router.get('/logs', protect, getLogs);
router.get('/stats', protect, getCampaignStats);

export default router;
