import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';
import User from './User.js';

const Setting = sequelize.define('Setting', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  smtpHost: {
    type: DataTypes.STRING,
    allowNull: true
  },
  smtpPort: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  smtpUser: {
    type: DataTypes.STRING,
    allowNull: true
  },
  smtpPass: {
    type: DataTypes.STRING,
    allowNull: true
  },
  fromEmail: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isEmailOrEmpty(value) {
        if (value && value.trim() !== '') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            throw new Error('From Email must be a valid email format or empty');
          }
        }
      }
    }
  },
  openaiApiKey: {
    type: DataTypes.STRING,
    allowNull: true
  },
  geminiApiKey: {
    type: DataTypes.STRING,
    allowNull: true
  },
  signature: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  companyName: {
    type: DataTypes.STRING,
    allowNull: true
  },
  followUpDays: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    validate: {
      min: 1,
      max: 30
    }
  },
  theme: {
    type: DataTypes.ENUM('light', 'dark'),
    allowNull: false,
    defaultValue: 'dark'
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    references: {
      model: User,
      key: 'id'
    }
  }
});

export default Setting;
