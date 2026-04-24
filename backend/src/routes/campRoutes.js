const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { listCamps, createCamp, deleteCamp } = require('../controllers/campController');

router.get('/', authenticateToken, listCamps);
router.post('/', authenticateToken, authorize('hospital', 'admin'), createCamp);
router.delete('/:id', authenticateToken, deleteCamp);

module.exports = router;
