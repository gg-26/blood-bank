const { AppointmentSlot, DonationAppointment, User } = require('../models');
const { computeEligibility } = require('../utils/eligibility');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

const listSlots = async (req, res) => {
  try {
    const { hospital_user_id, from, to, only_available } = req.query;
    const where = {};

    // Hospital users default to their own slots unless they explicitly ask for another hospital
    if (req.user?.role === 'hospital' && !hospital_user_id) {
      where.hospital_user_id = req.user.user_id;
    } else if (hospital_user_id) {
      where.hospital_user_id = hospital_user_id;
    }

    const fromD = from ? new Date(from) : new Date();
    where.start_at = { [Op.gte]: fromD };
    if (to) {
      where.end_at = { [Op.lte]: new Date(to) };
    }

    if (only_available === '1' || only_available === 'true') {
      where[Op.and] = [sequelize.literal('"AppointmentSlot"."booked_count" < "AppointmentSlot"."capacity"')];
    }

    const slots = await AppointmentSlot.findAll({
      where,
      include: [
        { model: User, as: 'hospital', attributes: ['user_id', 'name', 'email', 'phone', 'latitude', 'longitude'] }
      ],
      order: [['start_at', 'ASC']]
    });
    res.json({ success: true, slots });
  } catch (error) {
    console.error('listSlots', error);
    res.status(500).json({ error: 'Failed to list slots', message: error.message });
  }
};

const createSlot = async (req, res) => {
  try {
    if (req.user.role !== 'hospital' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hospital or admin only' });
    }
    const { start_at, end_at, capacity } = req.body;
    if (!start_at || !end_at) {
      return res.status(400).json({ error: 'start_at and end_at required' });
    }
    if (new Date(start_at) >= new Date(end_at)) {
      return res.status(400).json({ error: 'end_at must be after start_at' });
    }
    const cap = Math.max(1, parseInt(capacity || 1, 10));
    const slot = await AppointmentSlot.create({
      hospital_user_id: req.user.user_id,
      start_at,
      end_at,
      capacity: cap,
      booked_count: 0
    });
    res.status(201).json({ success: true, slot });
  } catch (error) {
    console.error('createSlot', error);
    res.status(500).json({ error: 'Failed to create slot', message: error.message });
  }
};

const bookSlot = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    if (req.user.role !== 'donor') {
      await t.rollback();
      return res.status(403).json({ error: 'Only donors can book' });
    }
    const { slot_id } = req.body;
    if (!slot_id) {
      await t.rollback();
      return res.status(400).json({ error: 'slot_id required' });
    }

    const donor = await User.findByPk(req.user.user_id, { transaction: t });
    const elig = computeEligibility(donor, { strict: true });
    if (!elig.eligible) {
      await t.rollback();
      return res.status(400).json({ error: 'Not eligible to book', details: elig });
    }

    const slot = await AppointmentSlot.findByPk(slot_id, {
      lock: t.LOCK.UPDATE,
      transaction: t
    });
    if (!slot) {
      await t.rollback();
      return res.status(404).json({ error: 'Slot not found' });
    }
    if (slot.booked_count >= slot.capacity) {
      await t.rollback();
      return res.status(400).json({ error: 'This slot is full' });
    }

    const existing = await DonationAppointment.findOne({
      where: { donor_id: req.user.user_id, slot_id },
      transaction: t
    });
    if (existing) {
      await t.rollback();
      return res.status(400).json({ error: 'You already have an appointment for this slot' });
    }

    await slot.increment('booked_count', { by: 1, transaction: t });
    const appt = await DonationAppointment.create(
      { donor_id: req.user.user_id, slot_id, status: 'confirmed' },
      { transaction: t }
    );
    await t.commit();

    const withSlot = await DonationAppointment.findByPk(appt.appointment_id, {
      include: [
        {
          model: AppointmentSlot,
          as: 'slot',
          include: [{ model: User, as: 'hospital', attributes: ['user_id', 'name', 'email', 'phone'] }]
        }
      ]
    });

    res.status(201).json({ success: true, appointment: withSlot, eligibility: elig });
  } catch (error) {
    await t.rollback();
    console.error('bookSlot', error);
    res.status(500).json({ error: 'Failed to book', message: error.message });
  }
};

const myAppointments = async (req, res) => {
  try {
    const rows = await DonationAppointment.findAll({
      where: { donor_id: req.user.user_id, status: { [Op.in]: ['pending', 'confirmed'] } },
      include: [
        {
          model: AppointmentSlot,
          as: 'slot',
          include: [
            {
              model: User,
              as: 'hospital',
              attributes: ['user_id', 'name', 'email', 'phone', 'latitude', 'longitude']
            }
          ]
        }
      ]
    });
    rows.sort(
      (a, b) =>
        new Date(a.slot.start_at).getTime() - new Date(b.slot.start_at).getTime()
    );
    res.json({ success: true, appointments: rows });
  } catch (error) {
    console.error('myAppointments', error);
    res.status(500).json({ error: 'Failed to load appointments', message: error.message });
  }
};

const cancelMyAppointment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const appt = await DonationAppointment.findOne({
      where: { appointment_id: id, donor_id: req.user.user_id },
      transaction: t
    });
    if (!appt) {
      await t.rollback();
      return res.status(404).json({ error: 'Not found' });
    }
    const slot = await AppointmentSlot.findByPk(appt.slot_id, { lock: t.LOCK.UPDATE, transaction: t });
    if (slot && slot.booked_count > 0) {
      await slot.decrement('booked_count', { by: 1, transaction: t });
    }
    appt.status = 'cancelled';
    await appt.save({ transaction: t });
    await t.commit();
    res.json({ success: true, message: 'Cancelled' });
  } catch (error) {
    await t.rollback();
    console.error('cancelMyAppointment', error);
    res.status(500).json({ error: 'Failed to cancel', message: error.message });
  }
};

module.exports = {
  listSlots,
  createSlot,
  bookSlot,
  myAppointments,
  cancelMyAppointment
};
