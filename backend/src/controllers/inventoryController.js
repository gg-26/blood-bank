const { BloodInventory, Hospital, User } = require('../models');
const { Op } = require('sequelize');

/**
 * Get blood inventory (filtered by hospital for hospital users)
 */
const getInventory = async (req, res) => {
  try {
    const { hospital_id, blood_type, status, donor_id, mine_only } = req.query;
    const where = {};

    // Donor: only their own donations
    if (req.user?.role === 'donor') {
      where.donor_id = req.user.user_id;
    } else if (donor_id) {
      where.donor_id = donor_id;
    }

    // Hospital users: default to their own storage sites unless they pass hospital_id explicitly
    if (req.user?.role === 'hospital' && !hospital_id) {
      const mineIds = await getStorageLocationIdsForHospitalUser(req.user.user_id, { fallbackAll: false });
      if (mineIds.length === 0) {
        return res.json({ success: true, count: 0, inventory: [] });
      }
      where.storage_location_id = { [Op.in]: mineIds };
    } else if (hospital_id) {
      if (req.user?.role === 'hospital' && String(hospital_id) !== String(req.user.user_id)) {
        const mineIds = await getStorageLocationIdsForHospitalUser(req.user.user_id, { fallbackAll: false });
        if (!mineIds.map(String).includes(String(hospital_id))) {
          return res.status(403).json({ error: 'Access denied to this storage site' });
        }
      }
      where.storage_location_id = hospital_id;
    }

    if (blood_type) where.blood_type = blood_type;
    if (status) where.status = status;

    const inventory = await BloodInventory.findAll({
      where,
      include: [
        { model: Hospital, as: 'hospital', attributes: ['hospital_name', 'address'] },
        { model: User, as: 'donor', attributes: ['name', 'blood_group', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({ success: true, count: inventory.length, inventory });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: 'Failed to fetch inventory', message: error.message });
  }
};

/**
 * Resolve the list of hospitals (blood-storage sites) a hospital user can manage.
 * If the user has network_id, returns all sites in the network.
 * Otherwise tries to find a site with the same name as the user; returns [] if not found
 * unless { fallbackAll: true } is passed (used only where previously permissive).
 */
async function getStorageLocationIdsForHospitalUser(hospitalUserId, opts = {}) {
  const { fallbackAll = false } = opts;
  const u = await User.findByPk(hospitalUserId, { attributes: ['network_id', 'name', 'user_id'] });
  if (!u) return [];
  if (u.network_id) {
    const sites = await Hospital.findAll({ where: { network_id: u.network_id }, attributes: ['hospital_id'] });
    if (sites.length > 0) return sites.map((s) => s.hospital_id);
  }
  if (u.name) {
    const site = await Hospital.findOne({ where: { hospital_name: u.name }, attributes: ['hospital_id'] });
    if (site) return [site.hospital_id];
  }
  if (fallbackAll) {
    const all = await Hospital.findAll({ attributes: ['hospital_id'] });
    return all.map((s) => s.hospital_id);
  }
  return [];
}

/**
 * Add blood unit to inventory
 */
const addBloodUnit = async (req, res) => {
  try {
    const { blood_type, collection_date, expiration_date, storage_location_id, donor_id, donor_email, units = 1 } =
      req.body;

    let resolvedDonorId = null;
    const emailVal = (donor_email || (typeof donor_id === 'string' && donor_id.includes('@') ? donor_id : '') || '')
      .trim()
      .toLowerCase();
    if (emailVal) {
      const donor = await User.findOne({ where: { email: emailVal, role: 'donor' } });
      if (!donor) {
        return res.status(400).json({ error: 'No active donor found with that email' });
      }
      resolvedDonorId = donor.user_id;
    } else if (donor_id) {
      resolvedDonorId = donor_id;
    }

    // Resolve storage location.
    // For the classroom demo, if no storage_location_id is provided,
    // automatically map the current hospital user to a Hospital record.
    let storageLocationId = storage_location_id;

    if (!storageLocationId) {
      try {
        // Try to find a hospital with a name matching the user's name.
        let hospital = await Hospital.findOne({
          where: { hospital_name: req.user?.name }
        });

        // If none exists, create a simple hospital entry for this user.
        if (!hospital) {
          hospital = await Hospital.create({
            hospital_name: req.user?.name || 'Demo Hospital',
            address: 'Demo address',
            latitude: req.user?.latitude || 28.6139,   // default: Delhi
            longitude: req.user?.longitude || 77.2090,
            contact_person: req.user?.name || 'Hospital Admin',
            phone_number: req.user?.phone || '0000000000',
            capacity: 500
          });
        }

        storageLocationId = hospital.hospital_id;
      } catch (e) {
        console.error('Failed to resolve hospital for inventory unit:', e);
        return res.status(500).json({ error: 'Failed to resolve storage location' });
      }
    }

    const collectionDateValue = collection_date ? new Date(collection_date) : new Date();
    const expirationDateValue = expiration_date
      ? new Date(expiration_date)
      : new Date(collectionDateValue.getTime() + 42 * 24 * 60 * 60 * 1000); // default 42 days

    const createdUnits = [];
    for (let i = 0; i < Math.max(1, units); i++) {
      const bloodUnit = await BloodInventory.create({
        blood_type,
        collection_date: collectionDateValue,
        expiration_date: expirationDateValue,
        storage_location_id: storageLocationId,
        donor_id: resolvedDonorId,
        status: 'available'
      });

      const unitWithDetails = await BloodInventory.findByPk(bloodUnit.unit_id, {
        include: [
          {
            model: Hospital,
            as: 'hospital',
            attributes: ['hospital_name']
          }
        ]
      });
      createdUnits.push(unitWithDetails);
    }

    res.status(201).json({
      success: true,
      message: 'Blood unit(s) added successfully',
      count: createdUnits.length,
      units: createdUnits
    });
  } catch (error) {
    console.error('Add blood unit error:', error);
    res.status(500).json({ error: 'Failed to add blood unit', message: error.message });
  }
};

/**
 * Update blood unit status
 */
const updateBloodUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const unit = await BloodInventory.findByPk(id);
    if (!unit) {
      return res.status(404).json({ error: 'Blood unit not found' });
    }

    if (req.user?.role === 'hospital') {
      const mineIds = (await getStorageLocationIdsForHospitalUser(req.user.user_id, { fallbackAll: false })).map(String);
      if (!mineIds.includes(String(unit.storage_location_id))) {
        return res.status(403).json({ error: 'You can only modify units stored at your site(s)' });
      }
    }

    unit.status = status;
    await unit.save();

    res.json({
      success: true,
      message: 'Blood unit updated successfully',
      unit
    });
  } catch (error) {
    console.error('Update blood unit error:', error);
    res.status(500).json({ error: 'Failed to update blood unit', message: error.message });
  }
};

/**
 * Get expiring blood units (within 7 days)
 */
const getExpiringUnits = async (req, res) => {
  try {
    const today = new Date();
    const expirationThreshold = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const expiringUnits = await BloodInventory.findAll({
      where: {
        expiration_date: {
          [Op.between]: [today, expirationThreshold]
        },
        status: 'available'
      },
      include: [
        {
          model: Hospital,
          as: 'hospital',
          attributes: ['hospital_name', 'address']
        }
      ],
      order: [['expiration_date', 'ASC']]
    });

    res.json({
      success: true,
      count: expiringUnits.length,
      units: expiringUnits
    });
  } catch (error) {
    console.error('Get expiring units error:', error);
    res.status(500).json({ error: 'Failed to fetch expiring units', message: error.message });
  }
};

/**
 * Get low stock alerts
 */
const getLowStock = async (req, res) => {
  try {
    const { threshold = 10 } = req.query; // Default threshold: 10 units
    const where = { status: 'available' };

    if (req.user?.role === 'hospital') {
      const mineIds = await getStorageLocationIdsForHospitalUser(req.user.user_id, { fallbackAll: false });
      if (mineIds.length === 0) {
        return res.json({ success: true, count: 0, low_stock: [] });
      }
      where.storage_location_id = { [Op.in]: mineIds };
    }

    // Group by blood type and hospital
    const inventory = await BloodInventory.findAll({
      where,
      include: [
        {
          model: Hospital,
          as: 'hospital',
          attributes: ['hospital_id', 'hospital_name']
        }
      ]
    });

    // Count units by blood type and hospital
    const stockCounts = {};
    inventory.forEach(unit => {
      const key = `${unit.blood_type}_${unit.storage_location_id}`;
      stockCounts[key] = (stockCounts[key] || 0) + 1;
    });

    // Find low stock items
    const lowStock = [];
    for (const [key, count] of Object.entries(stockCounts)) {
      if (count < threshold) {
        const [blood_type, hospital_id] = key.split('_');
        const hospital = inventory.find(u => 
          u.storage_location_id === hospital_id && u.blood_type === blood_type
        )?.hospital;
        
        lowStock.push({
          blood_type,
          hospital_id,
          hospital_name: hospital?.hospital_name,
          current_stock: count,
          threshold
        });
      }
    }

    res.json({
      success: true,
      count: lowStock.length,
      low_stock: lowStock
    });
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({ error: 'Failed to fetch low stock', message: error.message });
  }
};

module.exports = {
  getInventory,
  addBloodUnit,
  updateBloodUnit,
  getExpiringUnits,
  getLowStock,
  getStorageLocationIdsForHospitalUser
};

