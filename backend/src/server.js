
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const initialiseDatabase = require('./database/initialise');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialise the database.
initialiseDatabase();

// Configure middleware.
app.use(cors());
app.use(express.json());

// System health endpoint.
app.get('/api/health', (req, res) => {
    res.json({
        application: 'MediQueue SA',
        status: 'operational',
        message: 'Backend is running successfully'
    });
});

// Authentication routes.
app.use('/api/auth', authRoutes);

// Start the backend server.
app.listen(PORT, () => {
    console.log(`MediQueue SA backend running on port ${PORT}`);
});
