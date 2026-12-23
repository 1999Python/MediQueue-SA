
const express = require('express');

const {
    getAvailableSlots,
    bookAppointment,
    getMyAppointments,
    cancelAppointment,
    rescheduleAppointment
} = require('../controllers/appointmentController');

const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();

// Restrict access to authenticated patients and staff.
router.use(authenticateToken);
router.use(requireRole('patient', 'staff'));

// Retrieve available appointment slots.
router.get('/availability/:departmentId', getAvailableSlots);

// Allow patients to book their own appointments.
router.post('/book', requireRole('patient'), bookAppointment);

// Retrieve the authenticated patient's appointments.
router.get('/my-appointments', requireRole('patient'), getMyAppointments);

// Cancel an existing appointment.
router.patch('/:appointmentId/cancel', requireRole('patient'), cancelAppointment);

// Reschedule an existing appointment.
router.patch('/:appointmentId/reschedule', requireRole('patient'), rescheduleAppointment);

module.exports = router;
