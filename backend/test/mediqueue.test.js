
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'mediqueue-local-test-secret';
process.env.JWT_EXPIRES_IN = '1h';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');

const app = require('../src/server');
const db = require('../src/database/connection');

// Prepare fictional data in the temporary test database.
const today = new Date(Date.now() + 7200000)
  .toISOString().slice(0, 10);

db.prepare(`
  INSERT INTO hospitals (hospital_id, name, address)
  VALUES (1, 'Test Hospital', 'Cape Town')
`).run();

db.prepare(`
  INSERT INTO departments (department_id, hospital_id, name)
  VALUES (1, 1, 'General Outpatients')
`).run();

db.prepare(`
  INSERT INTO users
    (user_id, full_name, email, password_hash, role)
  VALUES (1, 'Test Staff', 'staff@test.example', ?, 'staff')
`).run(bcrypt.hashSync('TestStaff123!', 12));

db.prepare(`
  INSERT INTO staff_assignments (user_id, department_id)
  VALUES (1, 1)
`).run();

// Create a future appointment slot.
const tomorrow = new Date(Date.now() + 93600000)
  .toISOString().slice(0, 10);

db.prepare(`
  INSERT INTO appointment_slots
    (slot_id, department_id, appointment_date,
     start_time, end_time)
  VALUES (1, 1, ?, '08:00', '08:30')
`).run(tomorrow);

after(() => db.close());

test('MediQueue SA core integration workflow', async t => {
  let patientToken;
  let staffToken;
  let appointmentId;
  let queueId;

  await t.test('1. Patient registration', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        full_name: 'Test Patient',
        email: 'patient@test.example',
        password: 'TestPatient123!'
      });

    assert.equal(response.status, 201);
  });

  await t.test('2. Patient authentication', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'patient@test.example',
        password: 'TestPatient123!'
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.user.role, 'patient');
    assert.ok(response.body.token);

    patientToken = response.body.token;
  });

  await t.test('3. Incorrect password rejected', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'patient@test.example',
        password: 'IncorrectPassword'
      });

    assert.equal(response.status, 401);
  });

  await t.test('4. Unauthenticated access rejected', async () => {
    const response = await request(app)
      .get('/api/hospitals');

    assert.equal(response.status, 401);
  });

  await t.test('5. Patient appointment booking', async () => {
    const response = await request(app)
      .post('/api/appointments/book')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ slot_id: 1 });

    assert.equal(response.status, 201);
    assert.equal(response.body.appointment.status, 'booked');

    appointmentId = response.body.appointment.appointment_id;
  });

  await t.test('6. Duplicate booking prevented', async () => {
    const response = await request(app)
      .post('/api/appointments/book')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ slot_id: 1 });

    assert.equal(response.status, 409);
  });

  await t.test('7. Patient denied staff access', async () => {
    const response = await request(app)
      .get('/api/staff/departments')
      .set('Authorization', `Bearer ${patientToken}`);

    assert.equal(response.status, 403);
  });

  await t.test('8. Staff authentication', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'staff@test.example',
        password: 'TestStaff123!'
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.user.role, 'staff');

    staffToken = response.body.token;
  });

  await t.test('9. Patient check-in and queue allocation', async () => {
    // Simulate arrival on the scheduled appointment date.
    db.prepare(`
      UPDATE appointment_slots
      SET appointment_date = ?
      WHERE slot_id = 1
    `).run(today);

    const response = await request(app)
      .post(`/api/staff/check-in/${appointmentId}`)
      .set('Authorization', `Bearer ${staffToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.queue_number, 1);

    const entry = db.prepare(`
      SELECT queue_id FROM queue_entries
      WHERE appointment_id = ?
    `).get(appointmentId);

    queueId = entry.queue_id;
  });

  await t.test('10. Patient retrieves queue status', async () => {
    const response = await request(app)
      .get('/api/staff/my-queue')
      .set('Authorization', `Bearer ${patientToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.queue[0].queue_number, 1);
    assert.equal(response.body.queue[0].status, 'waiting');
  });

  await t.test('11. Staff calls the next patient', async () => {
    const response = await request(app)
      .post('/api/staff/call-next/1')
      .set('Authorization', `Bearer ${staffToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.queue_number, 1);
  });

  await t.test('12. Staff completes the appointment', async () => {
    const start = await request(app)
      .patch(`/api/staff/queue/${queueId}`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'in_service' });

    assert.equal(start.status, 200);

    const complete = await request(app)
      .patch(`/api/staff/queue/${queueId}`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'completed' });

    assert.equal(complete.status, 200);

    const appointment = db.prepare(`
      SELECT status FROM appointments
      WHERE appointment_id = ?
    `).get(appointmentId);

    assert.equal(appointment.status, 'completed');
  });
});
