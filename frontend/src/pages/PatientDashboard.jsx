
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarPlus,
  CalendarDays,
  Users,
  Clock,
  BellRing,
  HeartPulse,
  CheckCircle,
  XCircle,
  LogOut,
  RefreshCw,
  Hospital,
  Info
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import LanguageSelector from '../components/LanguageSelector';

export default function PatientDashboard() {
  const { user, token, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [showQueue, setShowQueue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const descriptions = {
    en: {
      intro: 'Manage your hospital visits in one place.',
      booking: 'Choose a hospital and appointment time.',
      appointments: 'View or change your appointments.',
      queue: 'View your queue number and status.',
      today: "Today's queue status",
      empty: 'You have not checked in today.',
      important: 'Important information',
      notice: 'For scheduled, non-emergency appointments only. In an emergency, seek immediate medical assistance.',
      error: 'Unable to load queue information. Please try again.'
    },
    af: {
      intro: 'Bestuur jou hospitaalbesoeke op een plek.',
      booking: 'Kies ’n hospitaal en afspraaktyd.',
      appointments: 'Bekyk of verander jou afsprake.',
      queue: 'Bekyk jou tounommer en status.',
      today: 'Vandag se toustatus',
      empty: 'Jy het nog nie vandag aangemeld nie.',
      important: 'Belangrike inligting',
      notice: 'Slegs vir geskeduleerde, nie-noodafsprake. Kry onmiddellik mediese hulp in ’n noodgeval.',
      error: 'Kon nie tou-inligting laai nie. Probeer asseblief weer.'
    },
    xh: {
      intro: 'Lawula utyelelo lwakho esibhedlele kwindawo enye.',
      booking: 'Khetha isibhedlele nexesha ledinga.',
      appointments: 'Jonga okanye utshintshe amadinga akho.',
      queue: 'Jonga inombolo yakho yomgca nemeko yakho.',
      today: 'Imeko yomgca namhlanje',
      empty: 'Awukaqinisekisi ukufika kwakho namhlanje.',
      important: 'Ulwazi olubalulekileyo',
      notice: 'Yenzelwe amadinga acwangcisiweyo angezongxamiseko. Kwimeko yongxamiseko, funa uncedo lwezonyango ngokukhawuleza.',
      error: 'Ulwazi lomgca alufumaneki. Nceda uzame kwakhona.'
    }
  };

  const copy = descriptions[i18n.language] || descriptions.en;

  const statusIcons = {
    waiting: Clock,
    called: BellRing,
    in_service: HeartPulse,
    completed: CheckCircle,
    cancelled: XCircle
  };

  async function loadQueue() {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/staff/my-queue', {
        token
      });

      setQueue(data.queue);
      setShowQueue(true);
    } catch {
      setError('queue');
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>MediQueue SA</h1>
          <p>{t('patientPortal')}</p>
        </div>

        <button
          className="logout-button icon-button"
          onClick={handleLogout}
        >
          <LogOut size={20} aria-hidden="true" />
          {t('signOut')}
        </button>
      </header>

      <section className="dashboard-content">

        <LanguageSelector />

        <h2>{t('welcome')}, {user.full_name}</h2>
        <p>{copy.intro}</p>

        <div className="dashboard-grid">

          <article className="dashboard-card">
            <div className="visual-icon">
              <CalendarPlus size={42} aria-hidden="true" />
            </div>

            <h3>{t('bookAppointment')}</h3>
            <p>{copy.booking}</p>

            <button
              className="icon-button"
              onClick={() => navigate('/patient/appointments')}
            >
              <CalendarPlus size={20} aria-hidden="true" />
              {t('bookAppointment')}
            </button>
          </article>

          <article className="dashboard-card">
            <div className="visual-icon">
              <CalendarDays size={42} aria-hidden="true" />
            </div>

            <h3>{t('myAppointments')}</h3>
            <p>{copy.appointments}</p>

            <button
              className="icon-button"
              onClick={() => navigate('/patient/appointments')}
            >
              <CalendarDays size={20} aria-hidden="true" />
              {t('myAppointments')}
            </button>
          </article>

          <article className="dashboard-card">
            <div className="visual-icon">
              <Users size={42} aria-hidden="true" />
            </div>

            <h3>{t('myQueue')}</h3>
            <p>{copy.queue}</p>

            <button
              className="icon-button"
              onClick={loadQueue}
              disabled={loading}
            >
              <RefreshCw size={20} aria-hidden="true" />

              {loading
                ? t('loading')
                : showQueue
                  ? t('refreshQueue')
                  : t('viewQueue')}
            </button>
          </article>

        </div>

        {error && <p role="alert">{copy.error}</p>}

        {showQueue && (
          <section aria-live="polite">
            <h2>{copy.today}</h2>

            {!queue.length && <p>{copy.empty}</p>}

            <div className="dashboard-grid">
              {queue.map((entry, index) => {
                const StatusIcon =
                  statusIcons[entry.status] || Info;

                return (
                  <article
                    className="dashboard-card"
                    key={index}
                  >
                    <h3>{t('queueNumber')}</h3>

                    <div className="queue-number">
                      {String(entry.queue_number).padStart(2, '0')}
                    </div>

                    <p>
                      <Hospital size={18} aria-hidden="true" />
                      {' '}{entry.hospital_name}
                    </p>

                    <p>{entry.department_name}</p>

                    <p>
                      {t('date')}: {entry.appointment_date}
                    </p>

                    <div className={`queue-status ${entry.status}`}>
                      <StatusIcon size={28} aria-hidden="true" />
                      {t(entry.status)}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <aside className="information-notice">
          <h3>
            <Info size={20} aria-hidden="true" />
            {' '}{copy.important}
          </h3>

          <p>{copy.notice}</p>
        </aside>

      </section>
    </main>
  );
}
