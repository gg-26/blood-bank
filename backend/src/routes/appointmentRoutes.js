const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const {
  listSlots,
  createSlot,
  bookSlot,
  myAppointments,
  cancelMyAppointment
} = require('../controllers/appointmentController');

router.get('/slots', authenticateToken, listSlots);
router.post('/slots', authenticateToken, authorize('hospital', 'admin'), createSlot);
router.post('/book', authenticateToken, bookSlot);
router.get('/mine', authenticateToken, myAppointments);
router.delete('/mine/:id', authenticateToken, cancelMyAppointment);

module.exports = router;
