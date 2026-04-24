const User = require('./User');
const Hospital = require('./Hospital');
const BloodInventory = require('./BloodInventory');
const Request = require('./Request');
const HospitalNetwork = require('./HospitalNetwork');
const CampDrive = require('./CampDrive');
const AppointmentSlot = require('./AppointmentSlot');
const DonationAppointment = require('./DonationAppointment');

// Hospital to BloodInventory (one-to-many)
Hospital.hasMany(BloodInventory, {
  foreignKey: 'storage_location_id',
  as: 'inventory'
});

BloodInventory.belongsTo(Hospital, {
  foreignKey: 'storage_location_id',
  as: 'hospital'
});

// User to BloodInventory (donor relationship)
User.hasMany(BloodInventory, {
  foreignKey: 'donor_id',
  as: 'donations'
});

BloodInventory.belongsTo(User, {
  foreignKey: 'donor_id',
  as: 'donor'
});

// User to Request (hospital makes requests)
User.hasMany(Request, {
  foreignKey: 'hospital_id',
  as: 'requests'
});

Request.belongsTo(User, {
  foreignKey: 'hospital_id',
  as: 'hospital'
});

// Requester
User.hasMany(Request, {
  foreignKey: 'requester_id',
  as: 'requested_blood'
});

Request.belongsTo(User, {
  foreignKey: 'requester_id',
  as: 'requester'
});

// Fulfilled by (hospital user who last updated fulfillment)
Request.belongsTo(User, {
  foreignKey: 'fulfilled_by_user_id',
  as: 'fulfilled_by'
});

// Networks
User.belongsTo(HospitalNetwork, { foreignKey: 'network_id', as: 'network' });
HospitalNetwork.hasMany(User, { foreignKey: 'network_id', as: 'member_users' });

Hospital.belongsTo(HospitalNetwork, { foreignKey: 'network_id', as: 'network' });
HospitalNetwork.hasMany(Hospital, { foreignKey: 'network_id', as: 'storage_sites' });

// Camp drives
User.hasMany(CampDrive, { foreignKey: 'host_hospital_user_id', as: 'hosted_camps' });
CampDrive.belongsTo(User, { foreignKey: 'host_hospital_user_id', as: 'host' });
CampDrive.belongsTo(HospitalNetwork, { foreignKey: 'network_id', as: 'network' });
HospitalNetwork.hasMany(CampDrive, { foreignKey: 'network_id', as: 'camps' });

// Appointments
User.hasMany(AppointmentSlot, { foreignKey: 'hospital_user_id', as: 'appointment_slots' });
AppointmentSlot.belongsTo(User, { foreignKey: 'hospital_user_id', as: 'hospital' });

User.hasMany(DonationAppointment, { foreignKey: 'donor_id', as: 'donation_appointments' });
DonationAppointment.belongsTo(User, { foreignKey: 'donor_id', as: 'donor' });
AppointmentSlot.hasMany(DonationAppointment, { foreignKey: 'slot_id', as: 'bookings' });
DonationAppointment.belongsTo(AppointmentSlot, { foreignKey: 'slot_id', as: 'slot' });

module.exports = {
  User,
  Hospital,
  BloodInventory,
  Request,
  HospitalNetwork,
  CampDrive,
  AppointmentSlot,
  DonationAppointment
};
