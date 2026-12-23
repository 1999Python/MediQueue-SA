
-- MediQueue SA database schema

-- 1. Hospitals
CREATE TABLE IF NOT EXISTS hospitals (
    hospital_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('patient', 'staff'))
);

-- 3. Departments
CREATE TABLE IF NOT EXISTS departments (
    department_id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id),
    UNIQUE (hospital_id, name)
);

-- 4. Staff assignments
CREATE TABLE IF NOT EXISTS staff_assignments (
    assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    department_id INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (department_id) REFERENCES departments(department_id),
    UNIQUE (user_id, department_id)
);

-- 5. Appointment slots
CREATE TABLE IF NOT EXISTS appointment_slots (
    slot_id INTEGER PRIMARY KEY AUTOINCREMENT,
    department_id INTEGER NOT NULL,
    appointment_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'booked', 'unavailable')),
    FOREIGN KEY (department_id) REFERENCES departments(department_id),
    CHECK (end_time > start_time),
    UNIQUE (department_id, appointment_date, start_time)
);

-- 6. Appointments
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL,
    slot_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked'
        CHECK (status IN (
            'booked',
            'cancelled',
            'checked_in',
            'completed',
            'no_show'
        )),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(user_id),
    FOREIGN KEY (slot_id) REFERENCES appointment_slots(slot_id)
);

-- Prevent duplicate active bookings
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_booking
ON appointments(slot_id)
WHERE status IN ('booked', 'checked_in');

-- 7. Queue entries
CREATE TABLE IF NOT EXISTS queue_entries (
    queue_id INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER NOT NULL UNIQUE,
    queue_number INTEGER NOT NULL CHECK (queue_number > 0),
    check_in_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL DEFAULT 'waiting'
        CHECK (status IN (
            'waiting',
            'called',
            'in_service',
            'completed',
            'cancelled'
        )),
    FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
);
