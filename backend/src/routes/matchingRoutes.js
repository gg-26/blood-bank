const express = require('express');
const router = express.Router();
const { findNearbyDonors, getMatchingSuggestions } = require('../controllers/matchingController');
const { authenticateToken } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');

router.post('/donors/nearby', authenticateToken, authorize('hospital', 'admin'), findNearbyDonors);
router.get('/suggestions/:requestId', authenticateToken, authorize('hospital', 'admin'), getMatchingSuggestions);

module.exports = router;

