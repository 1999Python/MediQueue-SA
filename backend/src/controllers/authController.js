
const db = require('../database/connection');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Register a new patient account.
async function register(req, res) {
    try {
        const { full_name, email, password } = req.body || {};

        // Validate required fields.
        if (
            typeof full_name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !full_name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'All fields are required.'
            });
        }

        const fullName = full_name.trim();
        const normalisedEmail = email.trim().toLowerCase();

        // Validate name length.
        if (fullName.length < 2 || fullName.length > 100) {
            return res.status(400).json({
                message: 'Please enter a valid full name.'
            });
        }

        // Validate email format.
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !emailPattern.test(normalisedEmail) ||
            normalisedEmail.length > 254
        ) {
            return res.status(400).json({
                message: 'Please enter a valid email address.'
            });
        }

        // Validate password length.
        if (
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters and must not exceed 72 bytes.'
            });
        }

        // Check whether the email is already registered.
        const existingUser = db.prepare(`
            SELECT user_id FROM users WHERE email = ?
        `).get(normalisedEmail);

        if (existingUser) {
            return res.status(409).json({
                message: 'An account with this email already exists.'
            });
        }

        // Hash the password before storing it.
        const passwordHash = await bcrypt.hash(password, 12);

        // Public registration only creates patient accounts.
        const result = db.prepare(`
            INSERT INTO users
            (full_name, email, password_hash, role)
            VALUES (?, ?, ?, 'patient')
            ON CONFLICT(email) DO NOTHING
        `).run(fullName, normalisedEmail, passwordHash);

        if (result.changes === 0) {
            return res.status(409).json({
                message: 'An account with this email already exists.'
            });
        }

        return res.status(201).json({
            message: 'Patient account created successfully.',
            user: {
                user_id: Number(result.lastInsertRowid),
                full_name: fullName,
                email: normalisedEmail,
                role: 'patient'
            }
        });

    } catch (error) {
        console.error('Registration failed:', error.message);

        return res.status(500).json({
            message: 'Registration failed. Please try again.'
        });
    }
}

// Authenticate an existing patient or hospital staff member.
async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        // Validate required credentials.
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Please enter a valid email and password.'
            });
        }

        const normalisedEmail = email.trim().toLowerCase();

        // Retrieve the registered user.
        const user = db.prepare(`
            SELECT user_id, full_name, email, password_hash, role
            FROM users
            WHERE email = ?
        `).get(normalisedEmail);

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Compare the password with the stored hash.
        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Generate an authentication token.
        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRES_IN || '1h'
            }
        );

        return res.status(200).json({
            message: 'Login successful.',
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login failed:', error.message);

        return res.status(500).json({
            message: 'Login failed. Please try again.'
        });
    }
}

module.exports = { register, login };
