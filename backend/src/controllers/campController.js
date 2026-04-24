const { CampDrive, User, HospitalNetwork } = require('../models');
const { Op } = require('sequelize');

const listCamps = async (req, res) => {
  try {
    const { active } = req.query;
    const where = {};
    if (active === '1' || active === 'true') {
      const now = new Date();
      where.start_at = { [Op.lte]: now };
      where.end_at = { [Op.gte]: now };
    }
    const camps = await CampDrive.findAll({
      where,
      include: [
        { model: User, as: 'host', attributes: ['name', 'email', 'phone', 'latitude', 'longitude'] },
        { model: HospitalNetwork, as: 'network', attributes: ['network_id', 'name'] }
      ],
      order: [['start_at', 'ASC']]
    });
    res.json({ success: true, camps });
  } catch (error) {
    console.error('listCamps', error);
    res.status(500).json({ error: 'Failed to list camp drives', message: error.message });
  }
};

const createCamp = async (req, res) => {
  try {
    const {
      name,
      address,
      latitude,
      longitude,
      start_at,
      end_at,
      max_donors,
      notes,
      network_id
    } = req.body;

    if (!name || latitude == null || longitude == null || !start_at || !end_at) {
      return res.status(400).json({ error: 'name, latitude, longitude, start_at, and end_at are required' });
    }
    if (new Date(start_at) >= new Date(end_at)) {
      return res.status(400).json({ error: 'end_at must be after start_at' });
    }

    const camp = await CampDrive.create({
      name,
      address,
      latitude,
      longitude,
      start_at,
      end_at,
      max_donors: max_donors ?? null,
      notes: notes ?? null,
      host_hospital_user_id: req.user.user_id,
      network_id: network_id || (await User.findByPk(req.user.user_id))?.network_id || null
    });

    const full = await CampDrive.findByPk(camp.camp_id, {
      include: [
        { model: User, as: 'host', attributes: ['name', 'email', 'phone'] },
        { model: HospitalNetwork, as: 'network', attributes: ['network_id', 'name'] }
      ]
    });

    res.status(201).json({ success: true, camp: full });
  } catch (error) {
    console.error('createCamp', error);
    res.status(500).json({ error: 'Failed to create camp', message: error.message });
  }
};

const deleteCamp = async (req, res) => {
  try {
    const { id } = req.params;
    const camp = await CampDrive.findByPk(id);
    if (!camp) return res.status(404).json({ error: 'Camp not found' });
    if (req.user.role !== 'admin' && camp.host_hospital_user_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    await camp.destroy();
    res.json({ success: true, message: 'Camp removed' });
  } catch (error) {
    console.error('deleteCamp', error);
    res.status(500).json({ error: 'Failed to delete camp', message: error.message });
  }
};

module.exports = { listCamps, createCamp, deleteCamp };
