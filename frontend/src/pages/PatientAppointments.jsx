
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function PatientAppointments() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const [hospitalId, setHospitalId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [slotId, setSlotId] = useState('');
  const [rescheduling, setRescheduling] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Load hospitals and existing patient appointments.
  useEffect(() => {
    Promise.all([
      apiRequest('/hospitals', { token }),
      apiRequest('/appointments/my-appointments', { token })
    ])
      .then(([hospitalData, appointmentData]) => {
        setHospitals(hospitalData.hospitals);
        setAppointments(appointmentData.appointments);
      })
      .catch(err => setError(err.message));
  }, [token]);

  async function refreshAppointments() {
    const data = await apiRequest(
      '/appointments/my-appointments', { token }
    );
    setAppointments(data.appointments);
  }

  // Retrieve departments for the selected hospital.
  async function selectHospital(id) {
    setHospitalId(id);
    setDepartmentId('');
    setSlotId('');
    setDepartments([]);
    setSlots([]);
    setError('');

    if (!id) return;

    setBusy(true);

    try {
      const data = await apiRequest(
        `/hospitals/${id}/departments`, { token }
      );
      setDepartments(data.departments);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Retrieve available slots for the selected department.
  async function selectDepartment(id) {
    setDepartmentId(id);
    setSlotId('');
    setSlots([]);
    setError('');

    if (!id) return;

    setBusy(true);

    try {
      const data = await apiRequest(
        `/appointments/availability/${id}`, { token }
      );
      setSlots(data.slots);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Book a new appointment or reschedule an existing one.
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const endpoint = rescheduling
        ? `/appointments/${rescheduling}/reschedule`
        : '/appointments/book';

      const data = await apiRequest(endpoint, {
        method: rescheduling ? 'PATCH' : 'POST',
        body: { slot_id: Number(slotId) },
        token
      });

      setMessage(data.message);
      setRescheduling(null);
      setSlotId('');

      await refreshAppointments();

      const availability = await apiRequest(
        `/appointments/availability/${departmentId}`,
        { token }
      );

      setSlots(availability.slots);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Cancel an existing appointment.
  async function handleCancel(id) {
    if (!window.confirm('Cancel this appointment?')) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const data = await apiRequest(
        `/appointments/${id}/cancel`,
        { method: 'PATCH', token }
      );

      setMessage(data.message);

      if (rescheduling === id) {
        setRescheduling(null);
        setSlotId('');
      }

      await refreshAppointments();

      if (departmentId) {
        const availability = await apiRequest(
          `/appointments/availability/${departmentId}`,
          { token }
        );
        setSlots(availability.slots);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Prepare the booking form for rescheduling.
  async function startRescheduling(appointment) {
    setBusy(true);
    setError('');
    setMessage('');
    setRescheduling(null);
    setSlotId('');
    setSlots([]);

    try {
      const [departmentData, slotData] = await Promise.all([
        apiRequest(
          `/hospitals/${appointment.hospital_id}/departments`,
          { token }
        ),
        apiRequest(
          `/appointments/availability/${appointment.department_id}`,
          { token }
        )
      ]);

      setHospitalId(String(appointment.hospital_id));
      setDepartmentId(String(appointment.department_id));
      setDepartments(departmentData.departments);
      setSlots(slotData.slots);
      setRescheduling(appointment.appointment_id);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>MediQueue SA</h1>
          <p>Patient Appointments</p>
        </div>

        <button
          className="logout-button"
          onClick={() => navigate('/patient/dashboard')}
        >
          Dashboard
        </button>
      </header>

      <section className="dashboard-content">
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}

        <article className="dashboard-card">
          <h2>
            {rescheduling
              ? 'Reschedule appointment'
              : 'Book an appointment'}
          </h2>

          <form className="appointment-form"
                onSubmit={handleSubmit}>

            <label htmlFor="hospital">Hospital</label>
            <select
              id="hospital"
              value={hospitalId}
              onChange={e => selectHospital(e.target.value)}
              disabled={busy || Boolean(rescheduling)}
              required
            >
              <option value="">Select a hospital</option>
              {hospitals.map(hospital => (
                <option
                  key={hospital.hospital_id}
                  value={hospital.hospital_id}
                >
                  {hospital.name}
                </option>
              ))}
            </select>

            <label htmlFor="department">Department</label>
            <select
              id="department"
              value={departmentId}
              onChange={e => selectDepartment(e.target.value)}
              disabled={!hospitalId || busy || Boolean(rescheduling)}
              required
            >
              <option value="">Select a department</option>
              {departments.map(department => (
                <option
                  key={department.department_id}
                  value={department.department_id}
                >
                  {department.name}
                </option>
              ))}
            </select>

            <label htmlFor="slot">Appointment date and time</label>
            <select
              id="slot"
              value={slotId}
              onChange={e => setSlotId(e.target.value)}
              disabled={!departmentId || busy}
              required
            >
              <option value="">Select an available time</option>
              {slots.map(slot => (
                <option key={slot.slot_id} value={slot.slot_id}>
                  {slot.appointment_date} | {slot.start_time}
                  {' - '}{slot.end_time}
                </option>
              ))}
            </select>

            {departmentId && !slots.length && !busy && (
              <p>No available appointment slots.</p>
            )}

            <button type="submit" disabled={!slotId || busy}>
              {busy
                ? 'Please wait...'
                : rescheduling
                  ? 'Confirm rescheduling'
                  : 'Confirm booking'}
            </button>

            {rescheduling && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRescheduling(null);
                  setSlotId('');
                }}
              >
                Back to booking
              </button>
            )}
          </form>
        </article>

        <h2 id="my-appointments">My appointments</h2>

        {!appointments.length && (
          <p>No appointments found.</p>
        )}

        <div className="dashboard-grid">
          {appointments.map(appointment => {
            const upcoming =
              appointment.status === 'booked' &&
              new Date(
                `${appointment.appointment_date}T${appointment.start_time}:00+02:00`
              ).getTime() > Date.now();

            return (
              <article
                className="dashboard-card"
                key={appointment.appointment_id}
              >
                <h3>{appointment.hospital_name}</h3>
                <p>{appointment.department_name}</p>
                <p>Date: {appointment.appointment_date}</p>
                <p>
                  Time: {appointment.start_time}
                  {' - '}{appointment.end_time}
                </p>
                <p>Status: {appointment.status.replaceAll('_', ' ')}</p>

                {upcoming && (
                  <div className="appointment-actions">
                    <button
                      disabled={busy}
                      onClick={() => startRescheduling(appointment)}
                    >
                      Reschedule
                    </button>

                    <button
                      disabled={busy}
                      onClick={() =>
                        handleCancel(appointment.appointment_id)
                      }
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
