
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function StaffDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [email, setEmail] = useState('');
  const [slotId, setSlotId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const today = new Date(Date.now() + 7200000)
    .toISOString().slice(0, 10);

  useEffect(() => {
    apiRequest('/staff/departments', { token })
      .then(data => {
        setDepartments(data.departments);

        if (data.departments.length) {
          setDepartmentId(
            String(data.departments[0].department_id)
          );
        }
      })
      .catch(err => setError(err.message));
  }, [token]);

  async function loadDepartment(id) {
    const [appointmentData, slotData] = await Promise.all([
      apiRequest(`/staff/appointments/${id}`, { token }),
      apiRequest(`/staff/slots/${id}`, { token })
    ]);

    setAppointments(appointmentData.appointments);
    setSlots(slotData.slots);
  }

  useEffect(() => {
    if (!departmentId) return;

    setBusy(true);
    setAppointments([]);
    setSlots([]);
    setSlotId('');

    loadDepartment(departmentId)
      .catch(err => setError(err.message))
      .finally(() => setBusy(false));
  }, [departmentId, token]);

  // Perform staff actions and refresh departmental data.
  async function performAction(endpoint, method, body) {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const data = await apiRequest(endpoint, {
        method,
        body,
        token
      });

      setMessage(data.message);
      await loadDepartment(departmentId);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAssistedBooking(event) {
    event.preventDefault();

    const success = await performAction(
      '/staff/assisted-booking',
      'POST',
      {
        email,
        slot_id: Number(slotId)
      }
    );

    if (success) {
      setEmail('');
      setSlotId('');
    }
  }

  function handleLogout() {
    logout();
    navigate('/staff/login', { replace: true });
  }

  const dailyQueue = appointments
    .filter(appointment =>
      appointment.appointment_date === today &&
      appointment.queue_id
    )
    .sort((a, b) => a.queue_number - b.queue_number);

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>MediQueue SA</h1>
          <p>Hospital Staff Portal</p>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Sign out
        </button>
      </header>

      <section className="dashboard-content">
        <h2>Welcome, {user.full_name}</h2>
        <p>Manage departmental appointments and patient queues.</p>

        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}

        <article className="dashboard-card">
          <div className="appointment-form">
            <label htmlFor="staff-department">
              Assigned department
            </label>

            <select
              id="staff-department"
              value={departmentId}
              disabled={busy}
              onChange={e => {
                setDepartmentId(e.target.value);
                setMessage('');
                setError('');
              }}
            >
              <option value="">Select department</option>

              {departments.map(department => (
                <option
                  key={department.department_id}
                  value={department.department_id}
                >
                  {department.hospital_name} - {department.name}
                </option>
              ))}
            </select>
          </div>
        </article>

        <h2>Manage appointments and check-in</h2>

        {!appointments.length && (
          <p>No departmental appointments found.</p>
        )}

        <div className="dashboard-grid">
          {appointments.map(appointment => (
            <article
              className="dashboard-card"
              key={appointment.appointment_id}
            >
              <h3>{appointment.patient_name}</h3>
              <p>Date: {appointment.appointment_date}</p>
              <p>
                Time: {appointment.start_time}
                {' - '}{appointment.end_time}
              </p>
              <p>
                Status: {appointment.status.replaceAll('_', ' ')}
              </p>

              {appointment.status === 'booked' &&
                appointment.appointment_date === today && (
                  <button
                    disabled={busy}
                    onClick={() => performAction(
                      `/staff/check-in/${appointment.appointment_id}`,
                      'POST'
                    )}
                  >
                    Check in patient
                  </button>
              )}
            </article>
          ))}
        </div>

        <h2>Manage today's queue</h2>

        <article className="dashboard-card">
          <button
            disabled={
              busy ||
              !dailyQueue.some(entry =>
                entry.queue_status === 'waiting'
              )
            }
            onClick={() => performAction(
              `/staff/call-next/${departmentId}`,
              'POST'
            )}
          >
            Call next patient
          </button>
        </article>

        {!dailyQueue.length && <p>No patients checked in today.</p>}

        <div className="dashboard-grid">
          {dailyQueue.map(entry => (
            <article
              className="dashboard-card"
              key={entry.queue_id}
            >
              <h3>Queue number {entry.queue_number}</h3>
              <p>{entry.patient_name}</p>
              <p>
                Status: {entry.queue_status.replaceAll('_', ' ')}
              </p>

              {entry.queue_status === 'called' && (
                <button
                  disabled={busy}
                  onClick={() => performAction(
                    `/staff/queue/${entry.queue_id}`,
                    'PATCH',
                    { status: 'in_service' }
                  )}
                >
                  Start service
                </button>
              )}

              {entry.queue_status === 'in_service' && (
                <button
                  disabled={busy}
                  onClick={() => performAction(
                    `/staff/queue/${entry.queue_id}`,
                    'PATCH',
                    { status: 'completed' }
                  )}
                >
                  Complete appointment
                </button>
              )}
            </article>
          ))}
        </div>

        <h2>Assisted booking</h2>

        <article className="dashboard-card">
          <form
            className="appointment-form"
            onSubmit={handleAssistedBooking}
          >
            <label htmlFor="patient-email">
              Registered patient email
            </label>

            <input
              id="patient-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label htmlFor="assisted-slot">
              Available appointment
            </label>

            <select
              id="assisted-slot"
              value={slotId}
              onChange={e => setSlotId(e.target.value)}
              required
              disabled={busy}
            >
              <option value="">Select appointment time</option>

              {slots
                .filter(slot => slot.status === 'available')
                .map(slot => (
                  <option key={slot.slot_id} value={slot.slot_id}>
                    {slot.appointment_date} | {slot.start_time}
                  </option>
                ))}
            </select>

            <button disabled={busy || !slotId || !email}>
              Confirm assisted booking
            </button>
          </form>
        </article>

        <h2>Appointment availability</h2>

        <article className="dashboard-card">
          <div className="availability-list">
            {slots.map(slot => (
              <div
                className="availability-row"
                key={slot.slot_id}
              >
                <span>
                  {slot.appointment_date} | {slot.start_time}
                  {' - '}{slot.end_time}
                </span>

                <span>{slot.status}</span>

                {slot.status !== 'booked' && (
                  <button
                    disabled={busy}
                    onClick={() => performAction(
                      `/staff/slots/${slot.slot_id}`,
                      'PATCH',
                      {
                        status: slot.status === 'available'
                          ? 'unavailable'
                          : 'available'
                      }
                    )}
                  >
                    {slot.status === 'available'
                      ? 'Close slot'
                      : 'Open slot'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
