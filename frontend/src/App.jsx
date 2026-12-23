
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PatientDashboard from './pages/PatientDashboard';
import PatientAppointments from './pages/PatientAppointments';
import StaffDashboard from './pages/StaffDashboard';
import UnauthorisedPage from './pages/UnauthorisedPage';

import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="/login"
            element={<LoginPage key="patient" />}
          />

          <Route
            path="/staff/login"
            element={<LoginPage key="staff" staffPortal />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />

          {/* Protected patient routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['patient']} />
            }
          >
            <Route
              path="/patient/dashboard"
              element={<PatientDashboard />}
            />

            <Route
              path="/patient/appointments"
              element={<PatientAppointments />}
            />
          </Route>

          {/* Protected hospital staff routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['staff']} />
            }
          >
            <Route
              path="/staff/dashboard"
              element={<StaffDashboard />}
            />
          </Route>

          {/* Unauthorised access */}
          <Route element={<ProtectedRoute />}>
            <Route
              path="/unauthorised"
              element={<UnauthorisedPage />}
            />
          </Route>

          {/* Redirect unknown routes */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
