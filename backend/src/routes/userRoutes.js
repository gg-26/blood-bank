const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, getUserById, getAllUsers, getDonorStats, getMyEligibility, setUserStatus } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');

router.get('/profile', authenticateToken, getProfile);
router.get('/eligibility', authenticateToken, getMyEligibility);
router.put('/profile', authenticateToken, updateProfile);
router.get('/donors/stats', authenticateToken, authorize('admin', 'hospital'), getDonorStats);
router.put('/:id/status', authenticateToken, authorize('admin'), setUserStatus);
router.get('/:id', authenticateToken, authorize('admin', 'hospital'), getUserById);
router.get('/', authenticateToken, authorize('admin'), getAllUsers);

module.exports = router;

