// Restrict access according to the user's role.
function requireRole(...allowedRoles) {
    return (req, res, next) => {

        // Ensure the user has been authenticated.
        if (!req.user) {
            return res.status(401).json({
                message: 'Authentication required.'
            });
        }

        // Check whether the user's role is permitted.
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'You do not have permission to access this resource.'
            });
        }

        next();
    };
}

module.exports = requireRole;