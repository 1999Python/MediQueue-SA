
const express = require('express');
const controller = require('../controllers/staffController');
const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticateToken);

// Patient access to personal queue information.
router.get(
  '/my-queue',
  requireRole('patient'),
  controller.getMyQueue
);

// Remaining endpoints are restricted to staff.
router.use(requireRole('staff'));

router.get('/departments', controller.getDepartments);
router.get('/appointments/:departmentId', controller.getAppointments);
router.get('/slots/:departmentId', controller.getSlots);
router.patch('/slots/:slotId', controller.updateSlot);
router.post('/assisted-booking', controller.assistedBooking);
router.post('/check-in/:appointmentId', controller.checkIn);
router.post('/call-next/:departmentId', controller.callNext);
router.patch('/queue/:queueId', controller.updateQueue);

module.exports = router;
