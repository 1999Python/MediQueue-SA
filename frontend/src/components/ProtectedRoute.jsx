
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Restrict access according to authentication and user role.
export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth();

  // Redirect users to the appropriate login portal.
  if (!isAuthenticated) {
    const loginPath = allowedRoles?.includes('staff')
      ? '/staff/login'
      : '/login';

    return <Navigate to={loginPath} replace />;
  }

  // Prevent access to pages outside the user's assigned role.
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorised" replace />;
  }

  return <Outlet />;
}
