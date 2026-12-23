
import { createContext, useContext, useState } from 'react';
import { loginUser, registerPatient } from '../services/api';

// Shared authentication context.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // Authenticate a patient or hospital staff member.
  async function login(credentials) {
    const data = await loginUser(credentials);

    setUser(data.user);
    setToken(data.token);

    return data.user;
  }

  // Register a new patient account.
  async function register(patientData) {
    return await registerPatient(patientData);
  }

  // Clear the current authentication session.
  function logout() {
    setUser(null);
    setToken(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user && token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Allow components to access authentication functionality.
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider.'
    );
  }

  return context;
}
