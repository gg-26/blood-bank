const { User } = require('../models');
const { computeEligibility } = require('../utils/eligibility');

/**
 * Get donor stats (for prioritization)
 */
const getDonorStats = async (req, res) => {
  try {
    const donors = await User.findAll({
      where: { role: 'donor' },
      attributes: [
        'user_id',
        'name',
        'email',
        'phone',
        'blood_group',
        'donation_count',
        'last_donation_date'
      ],
      order: [
        ['donation_count', 'DESC'],
        ['last_donation_date', 'DESC NULLS LAST']
      ]
    });

    res.json({
      success: true,
      count: donors.length,
      donors
    });
  } catch (error) {
    console.error('Get donor stats error:', error);
    res.status(500).json({ error: 'Failed to fetch donor stats', message: error.message });
  }
};

/**
 * Get current user profile
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId, {
      attributes: { exclude: ['password_hash'] }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile', message: error.message });
  }
};

/**
 * Update user profile
 */
const updateProfile = async (req, res) => {
  try {
    const { name, phone, blood_group, latitude, longitude, last_donation_date, date_of_birth, weight_kg } = req.body;
    
    const user = await User.findByPk(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update allowed fields
    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (blood_group) user.blood_group = blood_group;
    const latVal = latitude === '' ? null : latitude;
    const lonVal = longitude === '' ? null : longitude;

    if (latVal !== undefined) {
      user.latitude = latVal === null ? null : parseFloat(latVal);
    }
    if (lonVal !== undefined) {
      user.longitude = lonVal === null ? null : parseFloat(lonVal);
    }
    if (last_donation_date !== undefined) {
      user.last_donation_date = last_donation_date || null;
    }
    if (date_of_birth !== undefined) {
      user.date_of_birth = date_of_birth === '' || date_of_birth == null ? null : date_of_birth;
    }
    if (weight_kg !== undefined) {
      if (weight_kg === '' || weight_kg == null) {
        user.weight_kg = null;
      } else {
        const w = parseFloat(weight_kg, 10);
        user.weight_kg = Number.isNaN(w) ? null : w;
      }
    }

    await user.save();

    const updatedUser = await User.findByPk(req.userId, {
      attributes: { exclude: ['password_hash'] }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile', message: error.message });
  }
};

/**
 * Get user by ID (admin/hospital only)
 */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password_hash'] }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user', message: error.message });
  }
};

/**
 * Get all users (admin only)
 */
const getAllUsers = async (req, res) => {
  try {
    const { role, account_status } = req.query;
    
    const where = {};
    if (role) where.role = role;
    if (account_status) where.account_status = account_status;

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password_hash'] },
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Failed to fetch users', message: error.message });
  }
};

/**
 * Admin: change a user's account status (active/inactive/suspended)
 */
const setUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { account_status } = req.body;
    const allowed = ['active', 'inactive', 'suspended'];
    if (!allowed.includes(account_status)) {
      return res.status(400).json({ error: `account_status must be one of ${allowed.join(', ')}` });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.user_id === req.user.user_id) {
      return res.status(400).json({ error: 'Admins cannot change their own account status' });
    }

    user.account_status = account_status;
    await user.save();

    const updated = await User.findByPk(id, { attributes: { exclude: ['password_hash'] } });
    res.json({ success: true, message: 'User status updated', user: updated });
  } catch (error) {
    console.error('Set user status error:', error);
    res.status(500).json({ error: 'Failed to update user status', message: error.message });
  }
};

const getMyEligibility = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId, {
      attributes: { exclude: ['password_hash'] }
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const relaxed = computeEligibility(user, { strict: false });
    const strict = computeEligibility(user, { strict: true });
    res.json({ success: true, eligibility: { relaxed, strict } });
  } catch (error) {
    console.error('getMyEligibility', error);
    res.status(500).json({ error: 'Failed to compute eligibility', message: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getUserById,
  getAllUsers,
  getDonorStats,
  getMyEligibility,
  setUserStatus
};

