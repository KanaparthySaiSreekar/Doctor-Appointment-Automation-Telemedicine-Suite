import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Appointments API
export const appointmentsAPI = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  getToday: () => api.get('/appointments/today'),
  getSlots: (date) => api.get('/appointments/slots', { params: { date } }),
  create: (data) => api.post('/appointments', data),
  cancel: (id, reason) => api.post(`/appointments/${id}/cancel`, { reason }),
  complete: (id) => api.post(`/appointments/${id}/complete`),
  markNoShow: (id) => api.post(`/appointments/${id}/no-show`),
};

// Prescriptions API
export const prescriptionsAPI = {
  create: (data) => api.post('/prescriptions', data),
  getById: (id) => api.get(`/prescriptions/${id}`),
  getByPatient: (patientId) => api.get(`/prescriptions/patient/${patientId}`),
  resend: (id) => api.post(`/prescriptions/${id}/resend`),
  download: (id) => api.get(`/prescriptions/${id}/download`, { responseType: 'blob' }),
};

export default api;
