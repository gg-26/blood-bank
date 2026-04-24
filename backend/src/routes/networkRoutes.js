const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { getNetworkById, listNetworks, listHospitals, updateHospital, getMyNetwork } = require('../controllers/networkController');

router.get('/mine', authenticateToken, getMyNetwork);
router.get('/list', authenticateToken, listNetworks);
router.get('/hospitals', authenticateToken, authorize('admin', 'hospital'), listHospitals);
router.put('/hospitals/:id', authenticateToken, authorize('admin', 'hospital'), updateHospital);
router.get('/:id', authenticateToken, getNetworkById);

module.exports = router;
