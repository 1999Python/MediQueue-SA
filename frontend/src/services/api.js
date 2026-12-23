
// Backend API address.
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Central function for sending requests to the backend.
async function apiRequest(
  endpoint,
  { method = 'GET', body, token } = {}
) {
  const headers = {
    'Content-Type': 'application/json',
  };

  // Include the authentication token for protected requests.
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      options
    );
  } catch {
    throw new Error(
      'Unable to connect to the server. Please try again.'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || 'The request could not be completed.'
    );
  }

  return data;
}

// Register a new patient account.
export function registerPatient(patientData) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: patientData,
  });
}

// Authenticate a patient or hospital staff member.
export function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

// Retrieve the authenticated user's profile.
export function getCurrentUser(token) {
  return apiRequest('/auth/me', {
    token,
  });
}

export { apiRequest };
