
const db = require('./connection');
const initialiseDatabase = require('./initialise');
const bcrypt = require('bcryptjs');

initialiseDatabase();

// Demonstration accounts only.
const passwordHash = bcrypt.hashSync('DemoQueue2026!', 12);

db.exec('BEGIN TRANSACTION');

try {
    // Insert demonstration hospitals.
    const hospitals = [
        ['Groote Schuur Hospital', 'Observatory, Cape Town'],
        ['Tygerberg Hospital', 'Parow, Cape Town'],
        ['Victoria Hospital', 'Wynberg, Cape Town']
    ];

    const insertHospital = db.prepare(`
        INSERT INTO hospitals (name, address)
        SELECT ?, ?
        WHERE NOT EXISTS (
            SELECT 1 FROM hospitals WHERE name = ?
        )
    `);

    for (const [name, address] of hospitals) {
        insertHospital.run(name, address, name);
    }

    // Insert representative departments.
    const departments = [
        'General Outpatients',
        'Orthopaedics',
        'Ophthalmology'
    ];

    const hospitalRecords = db.prepare(`
        SELECT hospital_id FROM hospitals
    `).all();

    const insertDepartment = db.prepare(`
        INSERT INTO departments (hospital_id, name)
        VALUES (?, ?)
        ON CONFLICT(hospital_id, name) DO NOTHING
    `);

    for (const hospital of hospitalRecords) {
        for (const department of departments) {
            insertDepartment.run(
                hospital.hospital_id,
                department
            );
        }
    }

    // Create fictional patient and staff accounts.
    const users = [
        ['Amina Daniels', 'patient@example.com', 'patient'],
        ['Thabo Williams', 'patient2@example.com', 'patient'],
        ['Sarah Jacobs', 'staff@example.com', 'staff']
    ];

    const insertUser = db.prepare(`
        INSERT INTO users
        (full_name, email, password_hash, role)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(email) DO NOTHING
    `);

    for (const [name, email, role] of users) {
        insertUser.run(name, email, passwordHash, role);
    }

    // Assign demonstration staff to a department.
    const staff = db.prepare(`
        SELECT user_id FROM users
        WHERE email = 'staff@example.com'
        AND role = 'staff'
    `).get();

    const department = db.prepare(`
        SELECT d.department_id
        FROM departments d
        JOIN hospitals h
        ON d.hospital_id = h.hospital_id
        WHERE h.name = 'Groote Schuur Hospital'
        AND d.name = 'General Outpatients'
    `).get();

    db.prepare(`
        INSERT INTO staff_assignments
        (user_id, department_id)
        VALUES (?, ?)
        ON CONFLICT(user_id, department_id) DO NOTHING
    `).run(staff.user_id, department.department_id);

    // Generate fictional appointment availability.
    const departmentRecords = db.prepare(`
        SELECT department_id FROM departments
    `).all();

    const insertSlot = db.prepare(`
        INSERT INTO appointment_slots
        (department_id, appointment_date,
         start_time, end_time)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(
            department_id,
            appointment_date,
            start_time
        ) DO NOTHING
    `);

    for (let day = 1; day <= 7; day++) {
        const date = new Date();
        date.setDate(date.getDate() + day);

        // Generate weekday appointments only.
        if (date.getDay() === 0 || date.getDay() === 6) {
            continue;
        }

        const appointmentDate =
            date.getFullYear() + '-' +
            String(date.getMonth() + 1).padStart(2, '0') + '-' +
            String(date.getDate()).padStart(2, '0');

        for (const dept of departmentRecords) {
            for (let hour = 8; hour < 12; hour++) {
                const start = String(hour).padStart(2, '0');
                const end = String(hour + 1).padStart(2, '0');

                insertSlot.run(
                    dept.department_id,
                    appointmentDate,
                    `${start}:00`,
                    `${start}:30`
                );

                insertSlot.run(
                    dept.department_id,
                    appointmentDate,
                    `${start}:30`,
                    `${end}:00`
                );
            }
        }
    }

    db.exec('COMMIT');

    console.log('Demonstration data inserted successfully.');

} catch (error) {
    db.exec('ROLLBACK');
    console.error('Database seeding failed:', error.message);
    process.exitCode = 1;
} finally {
    db.close();
}
