import { Sequelize } from 'sequelize';
import path from 'path';
import dotenv from 'dotenv';
import logger from '../utils/logger.js';

dotenv.config();

const storagePath = process.env.DB_STORAGE_PATH || './database.sqlite';

logger.info(`Initializing database with SQLite storage: ${storagePath}`);

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: storagePath,
  logging: (msg) => logger.debug(msg),
  define: {
    timestamps: true,
    underscored: true
  }
});

export default sequelize;
