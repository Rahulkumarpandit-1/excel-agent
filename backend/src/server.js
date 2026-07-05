import app from './app.js';
import sequelize from './config/db.js';
import logger from './utils/logger.js';
import User from './models/User.js';
import Lead from './models/Lead.js';
import Setting from './models/Setting.js';
import EmailQueue from './models/EmailQueue.js';
import { startEmailWorker } from './workers/emailWorker.js';

// Setup database relations
User.hasMany(Lead, { foreignKey: 'userId', onDelete: 'CASCADE' });
Lead.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Setting, { foreignKey: 'userId', onDelete: 'CASCADE' });
Setting.belongsTo(User, { foreignKey: 'userId' });

Lead.hasMany(EmailQueue, { foreignKey: 'leadId', onDelete: 'CASCADE' });
EmailQueue.belongsTo(Lead, { foreignKey: 'leadId' });

User.hasMany(EmailQueue, { foreignKey: 'userId', onDelete: 'CASCADE' });
EmailQueue.belongsTo(User, { foreignKey: 'userId' });


const PORT = process.env.PORT || 5000;

// Test DB Connection and Sync Models
async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('Database connection has been established successfully.');
    
    // Sync Models (creates tables if they don't exist)
    // In production we would run formal migrations, but sync is standard for dev SQLite
    await sequelize.sync();
    logger.info('Database synchronized (tables verified/created).');

    app.listen(PORT, () => {
      logger.info(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      startEmailWorker();
    });
  } catch (error) {
    logger.error('Unable to start the server: %o', error);
    process.exit(1);
  }
}

startServer();
