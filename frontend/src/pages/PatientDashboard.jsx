
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function PatientDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [showQueue, setShowQueue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadQueue() {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/staff/my-queue', {
        token
      });

      setQueue(data.queue);
      setShowQueue(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const statusLabels = {
    waiting: 'Waiting to be called',
    called: 'Please proceed to reception',
    in_service: 'In service',
    completed: 'Appointment completed',
    cancelled: 'Cancelled'
  };

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>MediQueue SA</h1>
          <p>Patient Portal</p>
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
        <p>Manage your hospital visits in one place.</p>

        <div className="dashboard-grid">
          <article className="dashboard-card">
            <h3>Book an appointment</h3>
            <p>
              Select a hospital, department and available
              appointment time.
            </p>
            <button
              onClick={() => navigate('/patient/appointments')}
            >
              Book appointment
            </button>
          </article>

          <article className="dashboard-card">
            <h3>My appointments</h3>
            <p>
              View, reschedule or cancel your appointments.
            </p>
            <button
              onClick={() => navigate('/patient/appointments')}
            >
              View appointments
            </button>
          </article>

          <article className="dashboard-card">
            <h3>My queue status</h3>
            <p>
              View your queue number and current status
              after checking in.
            </p>
            <button onClick={loadQueue} disabled={loading}>
              {loading
                ? 'Loading...'
                : showQueue
                  ? 'Refresh queue status'
                  : 'View queue status'}
            </button>
          </article>
        </div>

        {error && <p role="alert">{error}</p>}

        {showQueue && (
          <section aria-live="polite">
            <h2>Today's queue status</h2>

            {!queue.length && (
              <p>You have not checked in for an appointment today.</p>
            )}

            <div className="dashboard-grid">
              {queue.map((entry, index) => (
                <article
                  className="dashboard-card"
                  key={index}
                >
                  <h3>Queue number {entry.queue_number}</h3>
                  <p>{entry.hospital_name}</p>
                  <p>{entry.department_name}</p>
                  <p>Date: {entry.appointment_date}</p>
                  <p>
                    <strong>
                      {statusLabels[entry.status] || entry.status}
                    </strong>
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        <aside className="information-notice">
          <h3>Important information</h3>
          <p>
            MediQueue SA is intended for scheduled,
            non-emergency hospital appointments.
            In a medical emergency, seek immediate
            medical assistance.
          </p>
        </aside>
      </section>
    </main>
  );
}
