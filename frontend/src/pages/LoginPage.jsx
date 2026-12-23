
import { useState } from 'react';
import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage({ staffPortal = false }) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.message;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Authenticate users and verify the selected portal.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login({
        email: email.trim(),
        password,
      });

      const requiredRole = staffPortal ? 'staff' : 'patient';

      if (user.role !== requiredRole) {
        logout();

        setError(
          staffPortal
            ? 'Please use the patient login portal.'
            : 'Please use the hospital staff login portal.'
        );

        return;
      }

      navigate(
        staffPortal
          ? '/staff/dashboard'
          : '/patient/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <header className="auth-header">
          <h1>MediQueue SA</h1>
          <p>Better access. Better care.</p>
        </header>

        <h2>
          {staffPortal ? 'Hospital staff login' : 'Patient login'}
        </h2>

        <p>
          {staffPortal
            ? 'Sign in to manage hospital appointments and patient queues.'
            : 'Sign in to book appointments and view your queue status.'}
        </p>

        {successMessage && !staffPortal && (
          <div className="success-message" role="status">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="Enter your email address"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-controls="password"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Hide password' : 'Show password'}
            </button>
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="auth-footer">
          {staffPortal ? (
            <>
              <p className="staff-note">
                Authorised hospital personnel only.
                Use your assigned staff account.
              </p>

              <Link to="/login">Return to patient login</Link>
            </>
          ) : (
            <>
              <p>
                New patient?{' '}
                <Link to="/register">Create an account</Link>
              </p>

              <div className="portal-switch">
                <p>Hospital employee?</p>
                <Link to="/staff/login">Staff login</Link>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
