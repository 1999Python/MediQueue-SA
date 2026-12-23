
const db = require('../database/connection');

// Retrieve all registered hospitals.
function getHospitals(req, res) {
    try {
        const hospitals = db.prepare(`
            SELECT hospital_id, name, address
            FROM hospitals
            ORDER BY name ASC
        `).all();

        return res.status(200).json({ hospitals });

    } catch (error) {
        console.error('Hospital retrieval failed:', error.message);

        return res.status(500).json({
            message: 'Unable to retrieve hospitals.'
        });
    }
}

// Retrieve departments belonging to a selected hospital.
function getDepartments(req, res) {
    try {
        const hospitalId = Number(req.params.hospitalId);

        if (!Number.isSafeInteger(hospitalId) || hospitalId <= 0) {
            return res.status(400).json({
                message: 'Invalid hospital ID.'
            });
        }

        const hospital = db.prepare(`
            SELECT hospital_id, name
            FROM hospitals
            WHERE hospital_id = ?
        `).get(hospitalId);

        if (!hospital) {
            return res.status(404).json({
                message: 'Hospital not found.'
            });
        }

        const departments = db.prepare(`
            SELECT department_id, hospital_id, name
            FROM departments
            WHERE hospital_id = ?
            ORDER BY name ASC
        `).all(hospitalId);

        return res.status(200).json({
            hospital,
            departments
        });

    } catch (error) {
        console.error('Department retrieval failed:', error.message);

        return res.status(500).json({
            message: 'Unable to retrieve departments.'
        });
    }
}

module.exports = {
    getHospitals,
    getDepartments
};
