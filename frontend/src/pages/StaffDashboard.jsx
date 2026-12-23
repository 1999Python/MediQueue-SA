
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
  navigate('/staff/login', { replace: true });
  }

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
        <p>
          Manage appointments and patient queues
          within your assigned department.
        </p>

        <div className="dashboard-grid">
          <article className="dashboard-card">
            <h3>Manage appointments</h3>
            <p>
              Review scheduled departmental appointments.
            </p>
            <button disabled>View appointments</button>
          </article>

          <article className="dashboard-card">
            <h3>Patient check-in</h3>
            <p>
              Confirm patient arrivals and assign
              queue numbers.
            </p>
            <button disabled>Check in patient</button>
          </article>

          <article className="dashboard-card">
            <h3>Manage queue</h3>
            <p>
              Call the next patient and update
              queue statuses.
            </p>
            <button disabled>Manage queue</button>
          </article>

          <article className="dashboard-card">
            <h3>Appointment availability</h3>
            <p>
              Manage available departmental
              appointment slots.
            </p>
            <button disabled>Manage availability</button>
          </article>

          <article className="dashboard-card">
            <h3>Assisted booking</h3>
            <p>
              Assist patients who cannot book
              appointments independently.
            </p>
            <button disabled>Assist patient</button>
          </article>
        </div>
      </section>
    </main>
  );
}
