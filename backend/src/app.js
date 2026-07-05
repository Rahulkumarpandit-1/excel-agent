import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import emailRoutes from './routes/emailRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors({
  origin: '*', // Allow all origins for dev; specify in production
  credentials: true
}));

// Route logging with morgan piped to winston
app.use(morgan('combined', { 
  stream: { write: (message) => logger.info(message.trim()) } 
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Base Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'up', time: new Date() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/settings', settingRoutes);

// Catch 404
app.use((req, res, next) => {
  res.status(404);
  next(new Error(`Not Found - ${req.originalUrl}`));
});

// Error Middleware
app.use(errorHandler);

export default app;
