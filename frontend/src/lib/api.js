const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export async function api(path, options = {}) {
  let session = null;
  try {
    const sessionText = localStorage.getItem('internops-session');
    session = sessionText ? JSON.parse(sessionText) : null;
  } catch {
    // Recover cleanly from a malformed session value rather than blocking login.
    localStorage.removeItem('internops-session');
  }
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers, body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body });
  } catch {
    throw new Error('Cannot reach the API. Make sure the backend is running and the API URL is correct.');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return payload.data;
}

export { API_URL };
