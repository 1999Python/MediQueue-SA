import { useTranslation } from 'react-i18next';
import LanguageSelector from '../components/LanguageSelector';
import { User, Mail, Lock, UserPlus } from 'lucide-react';

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Validate registration details and create a patient account.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError(t('nameRequired'));
      return;
    }

    if (password.length < 8) {
      setError(t('passwordHint'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }

    setLoading(true);

    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });

      navigate('/login', {
        replace: true,
        state: {
          message: t('accountCreated'),
        },
      });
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

        <h2>{t('registerTitle')}</h2>

        <p>
          {t('registerIntro')}
        </p>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="fullName"><User size={18} aria-hidden="true" /> {t('fullName')}</label>

            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              autoComplete="name"
              placeholder={t('fullName')}
              required
            />
          </div>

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
              autoComplete="new-password"
              aria-describedby="password-hint"
              minLength={8}
              required
            />

            <small id="password-hint">
              {t('passwordHint')}
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">
              Confirm password
            </label>

            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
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
            <UserPlus size={20} aria-hidden="true" /> {loading ? t('loading') : t('register')}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            {t('existingAccount')}{' '}
            <Link to="/login">{t('signIn')}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
