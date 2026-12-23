
const db = require('../database/connection');

// Retrieve available future appointment slots.
function getAvailableSlots(req, res) {
    try {
        const departmentId = Number(req.params.departmentId);

        if (!Number.isSafeInteger(departmentId) || departmentId <= 0) {
            return res.status(400).json({
                message: 'Invalid department ID.'
            });
        }

        const department = db.prepare(`
            SELECT department_id, hospital_id, name
            FROM departments
            WHERE department_id = ?
        `).get(departmentId);

        if (!department) {
            return res.status(404).json({
                message: 'Department not found.'
            });
        }

        const slots = db.prepare(`
            SELECT
                slot_id,
                department_id,
                appointment_date,
                start_time,
                end_time,
                status
            FROM appointment_slots
            WHERE department_id = ?
            AND status = 'available'
            AND datetime(appointment_date || ' ' || start_time)
                > datetime('now', '+2 hours')
            AND NOT EXISTS (
                SELECT 1
                FROM appointments
                WHERE appointments.slot_id = appointment_slots.slot_id
                AND appointments.status IN ('booked', 'checked_in')
            )
            ORDER BY appointment_date ASC, start_time ASC
        `).all(departmentId);

        return res.status(200).json({
            department,
            slots
        });

    } catch (error) {
        console.error('Appointment availability retrieval failed:', error.message);

        return res.status(500).json({
            message: 'Unable to retrieve appointment availability.'
        });
    }
}

// Create an appointment for the authenticated patient.
function bookAppointment(req, res) {
    const patientId = req.user.user_id;
    const slotId = req.body?.slot_id;

    if (!Number.isSafeInteger(slotId) || slotId <= 0) {
        return res.status(400).json({
            message: 'Invalid appointment slot ID.'
        });
    }

    let transactionStarted = false;

    try {
        // Prevent conflicting booking transactions.
        db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        const slot = db.prepare(`
            SELECT
                slot_id,
                department_id,
                appointment_date,
                start_time,
                end_time,
                status,
                datetime(appointment_date || ' ' || start_time)
                    > datetime('now', '+2 hours') AS is_future
            FROM appointment_slots
            WHERE slot_id = ?
        `).get(slotId);

        if (!slot) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Appointment slot not found.'
            });
        }

        if (slot.status !== 'available' || !slot.is_future) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'This appointment slot is no longer available.'
            });
        }

        // Check whether an active booking already exists.
        const existingBooking = db.prepare(`
            SELECT appointment_id
            FROM appointments
            WHERE slot_id = ?
            AND status IN ('booked', 'checked_in')
        `).get(slotId);

        if (existingBooking) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'This appointment slot has already been booked.'
            });
        }

        // Reserve the selected appointment slot.
        db.prepare(`
            UPDATE appointment_slots
            SET status = 'booked'
            WHERE slot_id = ?
        `).run(slotId);

        // Create the patient's appointment record.
        const result = db.prepare(`
            INSERT INTO appointments (
                patient_id,
                slot_id,
                status
            )
            VALUES (?, ?, 'booked')
        `).run(patientId, slotId);

        db.exec('COMMIT');
        transactionStarted = false;

        return res.status(201).json({
            message: 'Appointment booked successfully.',
            appointment: {
                appointment_id: Number(result.lastInsertRowid),
                patient_id: patientId,
                slot_id: slotId,
                department_id: slot.department_id,
                appointment_date: slot.appointment_date,
                start_time: slot.start_time,
                end_time: slot.end_time,
                status: 'booked'
            }
        });

    } catch (error) {
        if (transactionStarted) {
            db.exec('ROLLBACK');
        }

        console.error('Appointment booking failed:', error.message);

        return res.status(500).json({
            message: 'Unable to complete the appointment booking.'
        });
    }
}


// Retrieve appointments belonging to the authenticated patient.
function getMyAppointments(req, res) {
    try {
        const patientId = req.user.user_id;

        const appointments = db.prepare(`
            SELECT
                a.appointment_id,
                a.status,
                a.created_at,
                s.slot_id,
                s.appointment_date,
                s.start_time,
                s.end_time,
                d.department_id,
                d.name AS department_name,
                h.hospital_id,
                h.name AS hospital_name,
                h.address AS hospital_address
            FROM appointments a
            INNER JOIN appointment_slots s
                ON a.slot_id = s.slot_id
            INNER JOIN departments d
                ON s.department_id = d.department_id
            INNER JOIN hospitals h
                ON d.hospital_id = h.hospital_id
            WHERE a.patient_id = ?
            ORDER BY
                s.appointment_date DESC,
                s.start_time DESC
        `).all(patientId);

        return res.status(200).json({
            appointments
        });

    } catch (error) {
        console.error('Patient appointment retrieval failed:', error.message);

        return res.status(500).json({
            message: 'Unable to retrieve your appointments.'
        });
    }
}


// Cancel an appointment belonging to the authenticated patient.
function cancelAppointment(req, res) {
    const patientId = req.user.user_id;
    const appointmentId = Number(req.params.appointmentId);

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
        return res.status(400).json({
            message: 'Invalid appointment ID.'
        });
    }

    let transactionStarted = false;

    try {
        db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        const appointment = db.prepare(`
            SELECT
                a.appointment_id,
                a.slot_id,
                a.status,
                datetime(s.appointment_date || ' ' || s.start_time)
                    > datetime('now', '+2 hours') AS is_future
            FROM appointments a
            INNER JOIN appointment_slots s
                ON a.slot_id = s.slot_id
            WHERE a.appointment_id = ?
            AND a.patient_id = ?
        `).get(appointmentId, patientId);

        if (!appointment) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        if (appointment.status !== 'booked' || !appointment.is_future) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'This appointment cannot be cancelled.'
            });
        }

        // Retain the appointment record for patient history.
        db.prepare(`
            UPDATE appointments
            SET status = 'cancelled'
            WHERE appointment_id = ?
        `).run(appointmentId);

        // Release the appointment slot.
        db.prepare(`
            UPDATE appointment_slots
            SET status = 'available'
            WHERE slot_id = ?
        `).run(appointment.slot_id);

        db.exec('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Appointment cancelled successfully.',
            appointment_id: appointmentId,
            status: 'cancelled'
        });

    } catch (error) {
        if (transactionStarted) {
            db.exec('ROLLBACK');
        }

        console.error('Appointment cancellation failed:', error.message);

        return res.status(500).json({
            message: 'Unable to cancel the appointment.'
        });
    }
}


// Reschedule an existing patient appointment.
function rescheduleAppointment(req, res) {
    const patientId = req.user.user_id;
    const appointmentId = Number(req.params.appointmentId);
    const newSlotId = req.body?.slot_id;

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
        return res.status(400).json({
            message: 'Invalid appointment ID.'
        });
    }

    if (!Number.isSafeInteger(newSlotId) || newSlotId <= 0) {
        return res.status(400).json({
            message: 'Invalid appointment slot ID.'
        });
    }

    let transactionStarted = false;

    try {
        db.exec('BEGIN IMMEDIATE');
        transactionStarted = true;

        // Retrieve the patient's existing appointment.
        const appointment = db.prepare(`
            SELECT
                a.appointment_id,
                a.slot_id,
                a.status,
                s.department_id,
                datetime(s.appointment_date || ' ' || s.start_time)
                    > datetime('now', '+2 hours') AS is_future
            FROM appointments a
            INNER JOIN appointment_slots s
                ON a.slot_id = s.slot_id
            WHERE a.appointment_id = ?
            AND a.patient_id = ?
        `).get(appointmentId, patientId);

        if (!appointment) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        if (appointment.status !== 'booked' || !appointment.is_future) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'This appointment cannot be rescheduled.'
            });
        }

        if (appointment.slot_id === newSlotId) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'Please select a different appointment slot.'
            });
        }

        // Retrieve the requested replacement slot.
        const newSlot = db.prepare(`
            SELECT
                slot_id,
                department_id,
                appointment_date,
                start_time,
                end_time,
                status,
                datetime(appointment_date || ' ' || start_time)
                    > datetime('now', '+2 hours') AS is_future
            FROM appointment_slots
            WHERE slot_id = ?
        `).get(newSlotId);

        if (!newSlot) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Appointment slot not found.'
            });
        }

        if (newSlot.department_id !== appointment.department_id) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'Please select a slot within the same department.'
            });
        }

        if (newSlot.status !== 'available' || !newSlot.is_future) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'The selected appointment slot is unavailable.'
            });
        }

        const existingBooking = db.prepare(`
            SELECT appointment_id
            FROM appointments
            WHERE slot_id = ?
            AND status IN ('booked', 'checked_in')
        `).get(newSlotId);

        if (existingBooking) {
            db.exec('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'The selected slot has already been booked.'
            });
        }

        // Reserve the replacement slot.
        db.prepare(`
            UPDATE appointment_slots
            SET status = 'booked'
            WHERE slot_id = ?
        `).run(newSlotId);

        // Update the existing appointment.
        db.prepare(`
            UPDATE appointments
            SET slot_id = ?
            WHERE appointment_id = ?
        `).run(newSlotId, appointmentId);

        // Release the original slot.
        db.prepare(`
            UPDATE appointment_slots
            SET status = 'available'
            WHERE slot_id = ?
        `).run(appointment.slot_id);

        db.exec('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Appointment rescheduled successfully.',
            appointment: {
                appointment_id: appointmentId,
                slot_id: newSlotId,
                department_id: newSlot.department_id,
                appointment_date: newSlot.appointment_date,
                start_time: newSlot.start_time,
                end_time: newSlot.end_time,
                status: 'booked'
            }
        });

    } catch (error) {
        if (transactionStarted) {
            db.exec('ROLLBACK');
        }

        console.error('Appointment rescheduling failed:', error.message);

        return res.status(500).json({
            message: 'Unable to reschedule the appointment.'
        });
    }
}

module.exports = {
    getAvailableSlots,
    bookAppointment,
    getMyAppointments,
    cancelAppointment,
    rescheduleAppointment
};



