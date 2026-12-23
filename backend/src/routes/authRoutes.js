const express = require('express');
const { register, login } = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();

// Public authentication routes.
router.post('/register', register);
router.post('/login', login);

// Retrieve the authenticated user's profile.
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        message: 'Authentication successful.',
        user: {
            user_id: req.user.user_id,
            full_name: req.user.full_name,
            email: req.user.email,
            role: req.user.role
        }
    });
});

// Verify patient access.
router.get(
    '/patient-access',
    authenticateToken,
    requireRole('patient'),
    (req, res) => {
        res.status(200).json({
            message: 'Patient access granted.'
        });
    }
);

// Verify hospital staff access.
router.get(
    '/staff-access',
    authenticateToken,
    requireRole('staff'),
    (req, res) => {
        res.status(200).json({
            message: 'Staff access granted.'
        });
    }
);

module.exports = router;