import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';
import User from './User.js';

const Lead = sequelize.define('Lead', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  company: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: 'user_email_unique', // Part of composite unique constraint
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  website: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isUrlOrEmpty(value) {
        if (value && value.trim() !== '') {
          // Soft validation for url format
          const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
          if (!pattern.test(value)) {
            throw new Error('Website must be a valid URL or empty');
          }
        }
      }
    }
  },
  industry: {
    type: DataTypes.STRING,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('New', 'Ready', 'Sent', 'Failed', 'Replied'),
    allowNull: false,
    defaultValue: 'New'
  },
  customizedSubject: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  customizedBody: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: 'user_email_unique', // Part of composite unique constraint
    references: {
      model: User,
      key: 'id'
    }
  }
});

export default Lead;
