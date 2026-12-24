
const db = require('../database/connection');

// Use South African local dates.
function today() {
  return new Date(Date.now() + 2 * 60 * 60 * 1000)
    .toISOString().slice(0, 10);
}

// Restrict staff to their assigned departments.
function hasAccess(userId, departmentId) {
  return Boolean(db.prepare(`
    SELECT assignment_id
    FROM staff_assignments
    WHERE user_id = ? AND department_id = ?
  `).get(userId, departmentId));
}

// Execute related database changes together.
function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function handleError(res, error) {
  return res.status(error.status || 500).json({
    message: error.status
      ? error.message
      : 'Unable to complete the request.'
  });
}

// Retrieve assigned departments.
function getDepartments(req, res) {
  try {
    const departments = db.prepare(`
      SELECT d.department_id, d.name,
             h.name AS hospital_name
      FROM staff_assignments sa
      JOIN departments d
        ON d.department_id = sa.department_id
      JOIN hospitals h
        ON h.hospital_id = d.hospital_id
      WHERE sa.user_id = ?
      ORDER BY h.name, d.name
    `).all(req.user.user_id);

    res.json({ departments });
  } catch (error) {
    handleError(res, error);
  }
}

// Retrieve departmental appointments and queue information.
function getAppointments(req, res) {
  try {
    const departmentId = Number(req.params.departmentId);

    if (!hasAccess(req.user.user_id, departmentId)) {
      fail(403, 'Department access denied.');
    }

    const appointments = db.prepare(`
      SELECT a.appointment_id, a.status,
             u.full_name AS patient_name,
             s.appointment_date, s.start_time, s.end_time,
             q.queue_id, q.queue_number,
             q.status AS queue_status
      FROM appointments a
      JOIN users u ON u.user_id = a.patient_id
      JOIN appointment_slots s ON s.slot_id = a.slot_id
      LEFT JOIN queue_entries q
        ON q.appointment_id = a.appointment_id
      WHERE s.department_id = ?
      ORDER BY s.appointment_date, s.start_time
    `).all(departmentId);

    res.json({ appointments });
  } catch (error) {
    handleError(res, error);
  }
}

// Retrieve future departmental appointment slots.
function getSlots(req, res) {
  try {
    const departmentId = Number(req.params.departmentId);

    if (!hasAccess(req.user.user_id, departmentId)) {
      fail(403, 'Department access denied.');
    }

    const slots = db.prepare(`
      SELECT *
      FROM appointment_slots
      WHERE department_id = ?
        AND datetime(appointment_date || ' ' || start_time)
          > datetime('now', '+2 hours')
      ORDER BY appointment_date, start_time
    `).all(departmentId);

    res.json({ slots });
  } catch (error) {
    handleError(res, error);
  }
}

// Open or close an unbooked appointment slot.
function updateSlot(req, res) {
  try {
    const slotId = Number(req.params.slotId);
    const { status } = req.body;

    if (!['available', 'unavailable'].includes(status)) {
      fail(400, 'Invalid slot status.');
    }

    transaction(() => {
      const slot = db.prepare(`
        SELECT * FROM appointment_slots
        WHERE slot_id = ?
      `).get(slotId);

      if (!slot) fail(404, 'Slot not found.');

      if (!hasAccess(req.user.user_id, slot.department_id)) {
        fail(403, 'Department access denied.');
      }

      if (slot.status === 'booked') {
        fail(409, 'Booked slots cannot be changed.');
      }

      db.prepare(`
        UPDATE appointment_slots
        SET status = ?
        WHERE slot_id = ?
      `).run(status, slotId);
    });

    res.json({ message: 'Availability updated.' });
  } catch (error) {
    handleError(res, error);
  }
}

// Book an appointment on behalf of a registered patient.
function assistedBooking(req, res) {
  try {
    const slotId = Number(req.body.slot_id);
    const email = String(req.body.email || '').trim();

    transaction(() => {
      const patient = db.prepare(`
        SELECT user_id FROM users
        WHERE email = ? AND role = 'patient'
      `).get(email);

      if (!patient) fail(404, 'Patient account not found.');

      const slot = db.prepare(`
        SELECT *,
          datetime(appointment_date || ' ' || start_time)
            > datetime('now', '+2 hours') AS is_future
        FROM appointment_slots
        WHERE slot_id = ?
      `).get(slotId);

      if (!slot) fail(404, 'Slot not found.');

      if (!hasAccess(req.user.user_id, slot.department_id)) {
        fail(403, 'Department access denied.');
      }

      if (slot.status !== 'available' || !slot.is_future) {
        fail(409, 'This slot is not available.');
      }

      db.prepare(`
        UPDATE appointment_slots
        SET status = 'booked'
        WHERE slot_id = ?
      `).run(slotId);

      db.prepare(`
        INSERT INTO appointments (patient_id, slot_id)
        VALUES (?, ?)
      `).run(patient.user_id, slotId);
    });

    res.status(201).json({
      message: 'Assisted booking successful.'
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Check in a patient and allocate a daily queue number.
function checkIn(req, res) {
  try {
    const appointmentId = Number(req.params.appointmentId);

    const queueNumber = transaction(() => {
      const appointment = db.prepare(`
        SELECT a.status, s.department_id,
               s.appointment_date
        FROM appointments a
        JOIN appointment_slots s
          ON s.slot_id = a.slot_id
        WHERE a.appointment_id = ?
      `).get(appointmentId);

      if (!appointment) fail(404, 'Appointment not found.');

      if (!hasAccess(
        req.user.user_id, appointment.department_id
      )) {
        fail(403, 'Department access denied.');
      }

      if (appointment.status !== 'booked') {
        fail(409, 'Appointment cannot be checked in.');
      }

      if (appointment.appointment_date !== today()) {
        fail(409, 'Check-in is only available on the appointment date.');
      }

      const result = db.prepare(`
        SELECT COALESCE(MAX(q.queue_number), 0) + 1
          AS next_number
        FROM queue_entries q
        JOIN appointments a
          ON a.appointment_id = q.appointment_id
        JOIN appointment_slots s
          ON s.slot_id = a.slot_id
        WHERE s.department_id = ?
          AND s.appointment_date = ?
      `).get(appointment.department_id, today());

      db.prepare(`
        INSERT INTO queue_entries
          (appointment_id, queue_number)
        VALUES (?, ?)
      `).run(appointmentId, result.next_number);

      db.prepare(`
        UPDATE appointments
        SET status = 'checked_in'
        WHERE appointment_id = ?
      `).run(appointmentId);

      return result.next_number;
    });

    res.json({
      message: 'Patient checked in successfully.',
      queue_number: queueNumber
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Call the next waiting patient.
function callNext(req, res) {
  try {
    const departmentId = Number(req.params.departmentId);

    if (!hasAccess(req.user.user_id, departmentId)) {
      fail(403, 'Department access denied.');
    }

    const entry = transaction(() => {
      const next = db.prepare(`
        SELECT q.queue_id, q.queue_number
        FROM queue_entries q
        JOIN appointments a
          ON a.appointment_id = q.appointment_id
        JOIN appointment_slots s
          ON s.slot_id = a.slot_id
        WHERE s.department_id = ?
          AND s.appointment_date = ?
          AND q.status = 'waiting'
        ORDER BY q.queue_number
        LIMIT 1
      `).get(departmentId, today());

      if (!next) fail(404, 'No patients waiting.');

      db.prepare(`
        UPDATE queue_entries
        SET status = 'called'
        WHERE queue_id = ?
      `).run(next.queue_id);

      return next;
    });

    res.json({
      message: `Queue number ${entry.queue_number} called.`,
      queue_number: entry.queue_number
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Progress a called patient through service.
function updateQueue(req, res) {
  try {
    const queueId = Number(req.params.queueId);
    const { status } = req.body;

    transaction(() => {
      const entry = db.prepare(`
        SELECT q.*, s.department_id
        FROM queue_entries q
        JOIN appointments a
          ON a.appointment_id = q.appointment_id
        JOIN appointment_slots s
          ON s.slot_id = a.slot_id
        WHERE q.queue_id = ?
      `).get(queueId);

      if (!entry) fail(404, 'Queue entry not found.');

      if (!hasAccess(req.user.user_id, entry.department_id)) {
        fail(403, 'Department access denied.');
      }

      const valid =
        (entry.status === 'called' && status === 'in_service') ||
        (entry.status === 'in_service' && status === 'completed');

      if (!valid) fail(409, 'Invalid queue status change.');

      db.prepare(`
        UPDATE queue_entries
        SET status = ?
        WHERE queue_id = ?
      `).run(status, queueId);

      if (status === 'completed') {
        db.prepare(`
          UPDATE appointments
          SET status = 'completed'
          WHERE appointment_id = ?
        `).run(entry.appointment_id);
      }
    });

    res.json({ message: 'Queue status updated.' });
  } catch (error) {
    handleError(res, error);
  }
}

// Allow patients to view their own queue information.
function getMyQueue(req, res) {
  try {
    const queue = db.prepare(`
      SELECT q.queue_number, q.status,
             d.name AS department_name,
             h.name AS hospital_name,
             s.appointment_date
      FROM queue_entries q
      JOIN appointments a
        ON a.appointment_id = q.appointment_id
      JOIN appointment_slots s
        ON s.slot_id = a.slot_id
      JOIN departments d
        ON d.department_id = s.department_id
      JOIN hospitals h
        ON h.hospital_id = d.hospital_id
      WHERE a.patient_id = ?
        AND s.appointment_date = ?
      ORDER BY q.queue_number
    `).all(req.user.user_id, today());

    res.json({ queue });
  } catch (error) {
    handleError(res, error);
  }
}

module.exports = {
  getDepartments,
  getAppointments,
  getSlots,
  updateSlot,
  assistedBooking,
  checkIn,
  callNext,
  updateQueue,
  getMyQueue
};
