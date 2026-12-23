
const express = require('express');

const {
    getHospitals,
    getDepartments
} = require('../controllers/hospitalController');

const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();

// Allow authenticated patients and staff to access hospital information.
router.use(authenticateToken);
router.use(requireRole('patient', 'staff'));

// Retrieve registered hospitals.
router.get('/', getHospitals);

// Retrieve departments within a selected hospital.
router.get('/:hospitalId/departments', getDepartments);

module.exports = router;
