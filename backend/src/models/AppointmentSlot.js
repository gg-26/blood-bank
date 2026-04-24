const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AppointmentSlot = sequelize.define('AppointmentSlot', {
  slot_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  hospital_user_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  start_at: {
    type: DataTypes.DATE,
    allowNull: false
  },
  end_at: {
    type: DataTypes.DATE,
    allowNull: false
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: { min: 1 }
  },
  booked_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 }
  }
}, {
  tableName: 'appointment_slots',
  timestamps: true,
  underscored: true
});

module.exports = AppointmentSlot;
