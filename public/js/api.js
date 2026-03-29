// public/js/api.js
// Saare API calls yahan se hote hain

const API_BASE = 'http://localhost:3001/api';

const api = {

  async request(url, options = {}) {
    try {
      const res = await fetch(API_BASE + url, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    } catch (err) {
      if (err.name === 'TypeError') {
        throw new Error('Server se connection nahi ho saka. Node.js server chalu karein: npm start');
      }
      throw err;
    }
  },

  get:    (url)         => api.request(url),
  post:   (url, body)   => api.request(url, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (url, body)   => api.request(url, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (url)         => api.request(url, { method: 'DELETE' }),

  pdfUrl: (saleId) => `${API_BASE}/sales/${saleId}/pdf`,

  // Shorthand methods
  medicines:  { getAll: (q='') => api.get(`/medicines?${q}`), getById: (id) => api.get(`/medicines/${id}`), getByBarcode: (code) => api.get(`/medicines/barcode/${code}`), create: (d) => api.post('/medicines', d), update: (id, d) => api.put(`/medicines/${id}`, d), delete: (id) => api.delete(`/medicines/${id}`), categories: () => api.get('/medicines/categories') },
  sales:      { getAll: (q='') => api.get(`/sales?${q}`), getById: (id) => api.get(`/sales/${id}`), create: (d) => api.post('/sales', d) },
  customers:  { getAll: (s='') => api.get(`/customers?search=${encodeURIComponent(s)}`), getById: (id) => api.get(`/customers/${id}`), create: (d) => api.post('/customers', d), update: (id, d) => api.put(`/customers/${id}`, d), payment: (id, d) => api.post(`/customers/${id}/payment`, d) },
  suppliers:  { getAll: () => api.get('/suppliers'), getById: (id) => api.get(`/suppliers/${id}`), create: (d) => api.post('/suppliers', d), update: (id, d) => api.put(`/suppliers/${id}`, d), purchase: (id, d) => api.post(`/suppliers/${id}/purchase`, d), payment: (id, d) => api.post(`/suppliers/${id}/payment`, d) },
  reports:    { dashboard: () => api.get('/reports/dashboard'), daily: (date) => api.get(`/reports/daily?date=${date}`), monthly: (month) => api.get(`/reports/monthly?month=${month}`), stock: () => api.get('/reports/stock'), expired: () => api.get('/reports/expired') },
};
