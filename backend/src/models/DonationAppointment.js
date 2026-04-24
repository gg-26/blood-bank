const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const DonationAppointment = sequelize.define('DonationAppointment', {
  appointment_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  donor_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  slot_id: {
    type: DataTypes.UUID,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed'),
    allowNull: false,
    defaultValue: 'confirmed'
  }
}, {
  tableName: 'donation_appointments',
  timestamps: true,
  underscored: true
});

module.exports = DonationAppointment;
