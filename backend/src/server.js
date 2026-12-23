const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

// Health endpoint to verify backend availability
app.get('/api/health', (req, res) => {
    res.status(200).json({
        application: 'MediQueue SA',
        status: 'operational',
        message: 'Backend is running successfully'
    });
});

app.listen(PORT, () => {
    console.log(`MediQueue SA backend running on port ${PORT}`);
});
