import { useTranslation } from 'react-i18next';
import LanguageSelector from '../components/LanguageSelector';
import { Mail, Lock, LogIn, UserPlus } from 'lucide-react';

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
  const { t } = useTranslation();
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
            ? t('wrongPatientPortal')
            : t('wrongStaffPortal')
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
          <p>{t('tagline')}</p>
        </header>
        <LanguageSelector />

        <h2>
          {staffPortal ? t('staffLogin') : t('patientLogin')}
        </h2>

        <p>
          {staffPortal
            ? t('staffIntro')
            : t('loginIntro')}
        </p>

        {successMessage && !staffPortal && (
          <div className="success-message" role="status">
            {t('accountCreated')}
          </div>
        )}

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email"><Mail size={18} aria-hidden="true" /> {t('email')}</label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder={t('email')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password"><Lock size={18} aria-hidden="true" /> {t('password')}</label>

            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder={t('password')}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-controls="password"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? t('hidePassword') : t('showPassword')}
            </button>
          </div>

          <button
            type="submit"
            className="primary-button icon-button"
            disabled={loading}
          >
            <LogIn size={20} aria-hidden="true" /> {loading ? t('loading') : t('signIn')}
          </button>
        </form>

        <div className="auth-footer">
          {staffPortal ? (
            <>
              <p className="staff-note">
                {t('staffNotice')}
              </p>

              <Link to="/login">{t('returnLogin')}</Link>
            </>
          ) : (
            <>
              <p>
                {t('newPatient')}{' '}
                <Link to="/register"><UserPlus size={18} aria-hidden="true" /> {t('register')}</Link>
              </p>

              <div className="portal-switch">
                <p>{t('employee')}</p>
                <Link to="/staff/login">{t('staffLogin')}</Link>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
