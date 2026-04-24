const { User, Hospital, HospitalNetwork } = require('../models');
const { Op } = require('sequelize');

/**
 * Get network by id with member hospitals (users) and storage sites
 */
const getNetworkById = async (req, res) => {
  try {
    const { id } = req.params;
    const network = await HospitalNetwork.findByPk(id);
    if (!network) {
      return res.status(404).json({ error: 'Network not found' });
    }

    const [members, storageSites] = await Promise.all([
      User.findAll({
        where: { network_id: id, role: 'hospital' },
        attributes: ['user_id', 'name', 'email', 'phone', 'latitude', 'longitude', 'network_id']
      }),
      Hospital.findAll({
        where: { network_id: id },
        attributes: [
          'hospital_id',
          'hospital_name',
          'address',
          'latitude',
          'longitude',
          'capacity',
          'network_id'
        ]
      })
    ]);

    res.json({
      success: true,
      network,
      members,
      storage_sites: storageSites
    });
  } catch (error) {
    console.error('getNetworkById', error);
    res.status(500).json({ error: 'Failed to load network', message: error.message });
  }
};

/**
 * List networks (admin/hospital) or for donor: limited list
 */
const listNetworks = async (req, res) => {
  try {
    const rows = await HospitalNetwork.findAll({ order: [['name', 'ASC']] });
    res.json({ success: true, networks: rows });
  } catch (error) {
    console.error('listNetworks', error);
    res.status(500).json({ error: 'Failed to list networks', message: error.message });
  }
};

/**
 * List all hospitals with network details (admin)
 */
const listHospitals = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'hospital') {
      const me = await User.findByPk(req.user.user_id, {
        attributes: ['user_id', 'name', 'network_id']
      });
      if (me?.network_id) {
        where.network_id = me.network_id;
      } else if (me?.name) {
        where.hospital_name = me.name;
      } else {
        return res.json({ success: true, hospitals: [] });
      }
    }

    const hospitals = await Hospital.findAll({
      where,
      include: [{ model: HospitalNetwork, as: 'network', attributes: ['network_id', 'name'], required: false }],
      attributes: [
        'hospital_id',
        'hospital_name',
        'address',
        'latitude',
        'longitude',
        'capacity',
        'network_id'
      ],
      order: [['hospital_name', 'ASC']]
    });
    res.json({ success: true, hospitals });
  } catch (error) {
    console.error('listHospitals', error);
    res.status(500).json({ error: 'Failed to list hospitals', message: error.message });
  }
};

/**
 * Update hospital network and/or address (admin)
 */
const updateHospital = async (req, res) => {
  try {
    const { id } = req.params;
    const { address, network_id, latitude, longitude } = req.body;

    const hospital = await Hospital.findByPk(id);
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    if (req.user.role === 'hospital') {
      const me = await User.findByPk(req.user.user_id, {
        attributes: ['user_id', 'name', 'network_id']
      });

      let canManage = false;
      if (me?.network_id && hospital.network_id && String(me.network_id) === String(hospital.network_id)) {
        canManage = true;
      }
      if (!canManage && me?.name && hospital.hospital_name === me.name) {
        canManage = true;
      }
      if (!canManage) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
    }

    if (address !== undefined) {
      hospital.address = address === '' ? null : String(address).trim();
    }

    if (network_id !== undefined) {
      if (network_id === null || network_id === '') {
        hospital.network_id = null;
      } else {
        const network = await HospitalNetwork.findByPk(network_id);
        if (!network) {
          return res.status(400).json({ error: 'Invalid network_id' });
        }
        hospital.network_id = network.network_id;
      }
    }

    if (latitude !== undefined) {
      if (latitude === null || latitude === '') {
        return res.status(400).json({ error: 'latitude cannot be empty' });
      }
      const latNum = Number.parseFloat(latitude);
      if (!Number.isFinite(latNum)) {
        return res.status(400).json({ error: 'Invalid latitude' });
      }
      hospital.latitude = latNum;
    }

    if (longitude !== undefined) {
      if (longitude === null || longitude === '') {
        return res.status(400).json({ error: 'longitude cannot be empty' });
      }
      const lonNum = Number.parseFloat(longitude);
      if (!Number.isFinite(lonNum)) {
        return res.status(400).json({ error: 'Invalid longitude' });
      }
      hospital.longitude = lonNum;
    }

    await hospital.save();

    const updated = await Hospital.findByPk(id, {
      include: [{ model: HospitalNetwork, as: 'network', attributes: ['network_id', 'name'], required: false }]
    });
    res.json({ success: true, message: 'Hospital updated', hospital: updated });
  } catch (error) {
    console.error('updateHospital', error);
    res.status(500).json({ error: 'Failed to update hospital', message: error.message });
  }
};

/**
 * For logged-in hospital: peers in same network
 */
const getMyNetwork = async (req, res) => {
  try {
    if (req.user.role !== 'hospital' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hospital or admin only' });
    }
    const user = await User.findByPk(req.user.user_id);
    if (!user?.network_id) {
      return res.json({
        success: true,
        network: null,
        message: 'Your account is not linked to a hospital network. Ask an admin to assign network_id.'
      });
    }
    const network = await HospitalNetwork.findByPk(user.network_id);
    const members = await User.findAll({
      where: {
        network_id: user.network_id,
        role: 'hospital',
        user_id: { [Op.ne]: user.user_id }
      },
      attributes: ['user_id', 'name', 'email', 'phone', 'latitude', 'longitude']
    });
    const storageSites = await Hospital.findAll({
      where: { network_id: user.network_id },
      attributes: [
        'hospital_id',
        'hospital_name',
        'address',
        'latitude',
        'longitude',
        'capacity',
        'network_id'
      ]
    });

    res.json({ success: true, network, me: user, members, storage_sites: storageSites });
  } catch (error) {
    console.error('getMyNetwork', error);
    res.status(500).json({ error: 'Failed to load your network', message: error.message });
  }
};

module.exports = { getNetworkById, listNetworks, listHospitals, updateHospital, getMyNetwork };
