const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcrypt');

const User = sequelize.define('User', {
  user_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  blood_group: {
    type: DataTypes.ENUM('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
    allowNull: true
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: true
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: true
  },
  last_donation_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  donation_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  date_of_birth: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  weight_kg: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true
  },
  network_id: {
    type: DataTypes.UUID,
    allowNull: true
  },
  account_status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active'
  },
  role: {
    type: DataTypes.ENUM('donor', 'admin', 'hospital'),
    allowNull: false,
    defaultValue: 'donor'
  }
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password_hash) {
        user.password_hash = await bcrypt.hash(user.password_hash, 10);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password_hash')) {
        user.password_hash = await bcrypt.hash(user.password_hash, 10);
      }
    }
  }
});

// Instance method to compare password
User.prototype.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password_hash);
};

module.exports = User;

