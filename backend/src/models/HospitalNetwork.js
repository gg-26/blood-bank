const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HospitalNetwork = sequelize.define('HospitalNetwork', {
  network_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  }
}, {
  tableName: 'hospital_networks',
  timestamps: true,
  underscored: true
});

module.exports = HospitalNetwork;
