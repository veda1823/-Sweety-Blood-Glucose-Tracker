const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      // Token expired or invalid
      if (endpoint !== '/auth/login' && endpoint !== '/auth/register') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('auth-logout'));
      }
    }
    const errorMessage = data.error || data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => request('/auth/me', { method: 'GET' }),

  // Readings
  getReadings: (params = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.date) query.append('date', params.date);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.slot) query.append('slot', params.slot);
    const queryString = query.toString();
    return request(`/readings${queryString ? `?${queryString}` : ''}`, { method: 'GET' });
  },
  getReading: (id) => request(`/readings/${id}`, { method: 'GET' }),
  createReading: (data) => request('/readings', { method: 'POST', body: JSON.stringify(data) }),
  updateReading: (id, data) => request(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteReading: (id) => request(`/readings/${id}`, { method: 'DELETE' }),

  // Reports
  getDailyReport: (date) => request(`/reports/daily?date=${encodeURIComponent(date)}`, { method: 'GET' }),
  getMonthToDateReport: (date) => request(`/reports/month-to-date?date=${encodeURIComponent(date)}`, { method: 'GET' }),
  getMonthlyReport: (date) => request(`/reports/monthly?date=${encodeURIComponent(date)}`, { method: 'GET' })
};
