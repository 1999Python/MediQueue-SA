
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function UnauthorisedPage() {
  const { user } = useAuth();

  const dashboardPath =
    user?.role === 'staff'
      ? '/staff/dashboard'
      : '/patient/dashboard';

  return (
    <main className="message-page">
      <h1>Access denied</h1>

      <p>
        You do not have permission to access this page.
      </p>

      <Link to={dashboardPath}>
        Return to dashboard
      </Link>
    </main>
  );
}
