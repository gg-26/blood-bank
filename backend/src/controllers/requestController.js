const { Request, User, Hospital, BloodInventory } = require('../models');
const { Op } = require('sequelize');
const { getStorageLocationIdsForHospitalUser } = require('./inventoryController');

const URGENCY_WEIGHT = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
};

const computePriorityScore = (request) => {
  const urgencyScore = URGENCY_WEIGHT[request.urgency_level] || 1;
  const now = Date.now();
  const createdAtValue = request.createdAt || request.created_at;
  const createdAt = createdAtValue ? new Date(createdAtValue).getTime() : now;
  const hoursOld = Math.max(0, (now - createdAt) / (1000 * 60 * 60));

  const requester = request.requester || {};
  const donationCount = requester.donation_count || 0;
  const donationBoost = Math.min(donationCount, 5) * 0.25;

  const lastDonationValue = requester.last_donation_date || requester.lastDonationDate;
  const lastDonation = lastDonationValue ? new Date(lastDonationValue).getTime() : null;
  const recencyBoost = lastDonation
    ? 0.4 * Math.max(0, (90 - (now - lastDonation) / (1000 * 60 * 60 * 24))) / 90
    : 0;

  const freshnessBoost = Math.max(0, (72 - hoursOld)) / 72;

  return Number((urgencyScore + donationBoost + recencyBoost + freshnessBoost).toFixed(3));
};

const createRequest = async (req, res) => {
  try {
    const { blood_type_needed, units_required, urgency_level } = req.body;

    const hospitalId = req.user.role === 'hospital'
      ? req.user.user_id
      : req.body.hospital_id || req.user.user_id;

    const request = await Request.create({
      hospital_id: hospitalId,
      blood_type_needed,
      units_required,
      units_fulfilled: 0,
      urgency_level: urgency_level || 'medium',
      status: 'pending',
      requester_id: req.user.role === 'donor' ? req.user.user_id : (req.body.requester_id || null)
    });

    const requestWithDetails = await Request.findByPk(request.request_id, {
      include: [
        { model: User, as: 'hospital', attributes: ['name', 'email', 'phone'] },
        {
          model: User,
          as: 'requester',
          attributes: ['name', 'email', 'donation_count', 'last_donation_date', 'blood_group']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Blood request created successfully',
      request: requestWithDetails
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ error: 'Failed to create request', message: error.message });
  }
};

const getRequests = async (req, res) => {
  try {
    const { status, urgency_level, blood_type_needed, open, mine, all } = req.query;
    const where = {};

    if (req.user.role === 'donor') {
      if (mine === '1' || mine === 'true') {
        where.requester_id = req.user.user_id;
      } else {
        if (!status) {
          where.status = { [Op.in]: ['pending', 'partial'] };
        }
      }
    } else if (req.user.role === 'hospital') {
      if (all !== '1' && all !== 'true') {
        where.hospital_id = req.user.user_id;
      }
    }

    if (status) {
      const parts = String(status)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      where.status = parts.length > 1 ? { [Op.in]: parts } : status;
    }

    if (urgency_level) where.urgency_level = urgency_level;
    if (blood_type_needed) where.blood_type_needed = blood_type_needed;

    const requests = await Request.findAll({
      where,
      include: [
        { model: User, as: 'hospital', attributes: ['name', 'email', 'phone', 'latitude', 'longitude'] },
        {
          model: User,
          as: 'requester',
          attributes: ['name', 'email', 'blood_group', 'donation_count', 'last_donation_date']
        },
        { model: User, as: 'fulfilled_by', attributes: ['name', 'user_id', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    const requestsWithPriority = requests
      .map((reqItem) => {
        const j = reqItem.toJSON();
        j.units_remaining = Math.max(0, (j.units_required || 0) - (j.units_fulfilled || 0));
        return { ...j, priority_score: computePriorityScore(reqItem) };
      })
      .sort((a, b) => b.priority_score - a.priority_score);

    res.json({
      success: true,
      count: requestsWithPriority.length,
      requests: requestsWithPriority
    });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ error: 'Failed to fetch requests', message: error.message });
  }
};

const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await Request.findByPk(id, {
      include: [
        { model: User, as: 'hospital', attributes: ['name', 'email', 'phone', 'latitude', 'longitude'] },
        {
          model: User,
          as: 'requester',
          attributes: ['name', 'email', 'blood_group', 'donation_count', 'last_donation_date']
        },
        { model: User, as: 'fulfilled_by', attributes: ['name', 'user_id', 'email'] }
      ]
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'hospital' && request.hospital_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'donor') {
      const open = ['pending', 'partial'].includes(request.status);
      const own = request.requester_id === req.user.user_id;
      if (!open && !own) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const j = request.toJSON();
    j.units_remaining = Math.max(0, (j.units_required || 0) - (j.units_fulfilled || 0));
    res.json({
      success: true,
      request: {
        ...j,
        priority_score: computePriorityScore(request)
      }
    });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({ error: 'Failed to fetch request', message: error.message });
  }
};

const updateRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const request = await Request.findByPk(id);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'hospital' && request.hospital_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'donor') {
      if (request.requester_id !== req.user.user_id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      const donorAllowed = ['cancelled'];
      if (!donorAllowed.includes(status)) {
        return res
          .status(403)
          .json({ error: 'Donors can only cancel their own requests; only the hospital can mark them fulfilled' });
      }
    }

    if (status === 'fulfilled' && req.user.role !== 'hospital' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the hospital or admin can mark a request as fulfilled' });
    }

    request.status = status;
    if (status === 'fulfilled') {
      request.fulfilled_at = new Date();
      if (request.units_fulfilled < request.units_required) {
        request.units_fulfilled = request.units_required;
      }
      if (!request.fulfilled_by_user_id) {
        request.fulfilled_by_user_id = req.user.user_id;
      }
    }
    await request.save();

    res.json({
      success: true,
      message: 'Request updated successfully',
      request
    });
  } catch (error) {
    console.error('Update request error:', error);
    res.status(500).json({ error: 'Failed to update request', message: error.message });
  }
};

const fulfillRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { unit_ids } = req.body;

    if (req.user.role !== 'hospital' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const request = await Request.findByPk(id);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }
    if (req.user.role === 'hospital' && request.hospital_id !== req.user.user_id) {
      return res.status(403).json({ error: 'Only the listed hospital can fulfill this request' });
    }

    const remaining = (request.units_required || 0) - (request.units_fulfilled || 0);
    if (request.status === 'fulfilled' || remaining <= 0) {
      return res.status(400).json({ error: 'Request already complete' });
    }
    if (!['pending', 'partial'].includes(request.status)) {
      return res.status(400).json({ error: 'Request is not open for fulfillment' });
    }

    const ids = Array.isArray(unit_ids) ? unit_ids : [];

    if (ids.length === 0) {
      request.units_fulfilled = request.units_required;
      request.status = 'fulfilled';
      request.fulfilled_at = new Date();
      request.fulfilled_by_user_id = req.user.user_id;
      await request.save();
      return res.json({
        success: true,
        message: 'Request marked fulfilled (no inventory units were deducted)',
        request
      });
    }

    const units = await BloodInventory.findAll({
      where: {
        unit_id: { [Op.in]: ids },
        status: 'available',
        blood_type: request.blood_type_needed
      }
    });

    if (units.length !== ids.length) {
      return res.status(400).json({ error: 'One or more units are missing, wrong type, or not available' });
    }

    const allowedStorages = await getStorageLocationIdsForHospitalUser(req.user.user_id);
    const canUse = (loc) => allowedStorages.some((a) => String(a) === String(loc));
    if (units.some((u) => !canUse(u.storage_location_id))) {
      return res.status(403).json({
        error: 'All units must come from a storage site in your hospital network (or the demo pool)'
      });
    }

    if (units.length > remaining) {
      return res
        .status(400)
        .json({ error: `This request only needs ${remaining} more unit(s). You provided ${units.length}.` });
    }

    await BloodInventory.update(
      { status: 'used' },
      { where: { unit_id: { [Op.in]: ids } } }
    );

    const newDone = (request.units_fulfilled || 0) + units.length;
    request.units_fulfilled = newDone;
    if (newDone >= request.units_required) {
      request.status = 'fulfilled';
      request.fulfilled_at = new Date();
    } else {
      request.status = 'partial';
    }
    request.fulfilled_by_user_id = req.user.user_id;
    await request.save();

    res.json({
      success: true,
      message: newDone >= request.units_required
        ? 'Request fully fulfilled'
        : 'Partially fulfilled: request remains open for remaining units',
      request
    });
  } catch (error) {
    console.error('Fulfill request error:', error);
    res.status(500).json({ error: 'Failed to fulfill request', message: error.message });
  }
};

module.exports = {
  createRequest,
  getRequests,
  getRequestById,
  updateRequest,
  fulfillRequest,
  computePriorityScore
};
