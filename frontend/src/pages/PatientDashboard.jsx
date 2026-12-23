
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PatientDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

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
            <button disabled>View queue status</button>
          </article>
        </div>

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
