const jwt = require('jsonwebtoken');
const db = require('../database/connection');

// Verify the authentication token.
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    // Check whether a Bearer token was provided.
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentication required.'
        });
    }

    const token = authHeader.split(' ')[1];

    let decoded;

    try {
        // Verify the token signature and expiry.
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired authentication token.'
        });
    }

    try {
        // Retrieve the current user from the database.
        const user = db.prepare(`
            SELECT user_id, full_name, email, role
            FROM users
            WHERE user_id = ?
        `).get(decoded.user_id);

        if (!user) {
            return res.status(401).json({
                message: 'User account not found.'
            });
        }

        // Make authenticated user details available to routes.
        req.user = user;

        next();

    } catch (error) {
        console.error('Authentication failed:', error.message);

        return res.status(500).json({
            message: 'Authentication could not be completed.'
        });
    }
}

module.exports = authenticateToken;