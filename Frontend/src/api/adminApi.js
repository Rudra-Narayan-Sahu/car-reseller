import { apiRequest } from './client.js';

export const adminApi = {
  // Auth
  login: (credentials) =>
    apiRequest('/admin/auth/login', { method: 'POST', body: credentials }),

  logout: (revokeAll = false) =>
    apiRequest('/admin/auth/logout', { method: 'POST', body: { revoke_all: revokeAll }, auth: true, csrf: true }),

  me: () => apiRequest('/admin/auth/me', { auth: true }),

  changePassword: (payload) =>
    apiRequest('/admin/auth/change-password', { method: 'POST', body: payload, auth: true }),

  // Dashboard & Metadata
  getDashboard: () => apiRequest('/admin/dashboard', { auth: true }),
  getFiltersMetadata: () => apiRequest('/filters/metadata'),

  // Cars CRUD
  listCars: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/cars${suffix}`, { auth: true });
  },

  getCarById: (carId) => apiRequest(`/admin/cars/${carId}`, { auth: true }),

  createCar: (payload) => apiRequest('/admin/cars', { method: 'POST', body: payload, auth: true }),

  updateCar: (carId, payload) => apiRequest(`/admin/cars/${carId}`, { method: 'PUT', body: payload, auth: true }),

  updateCarStatus: (carId, payload) =>
    apiRequest(`/admin/cars/${carId}/status`, { method: 'PATCH', body: payload, auth: true }),

  archiveCar: (carId) => apiRequest(`/admin/cars/${carId}`, { method: 'DELETE', auth: true }),

  // Media
  uploadCarImages: (carId, files, setPrimaryIndex = undefined) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    if (setPrimaryIndex !== undefined && setPrimaryIndex !== null) {
      formData.append('set_primary_index', String(setPrimaryIndex));
    }
    return apiRequest(`/admin/cars/${carId}/images`, {
      method: 'POST',
      body: formData,
      auth: true,
    });
  },

  setPrimaryImage: (carId, imageId) =>
    apiRequest(`/admin/cars/${carId}/images/${imageId}/primary`, { method: 'PATCH', auth: true }),

  deleteImage: (imageId) => apiRequest(`/admin/images/${imageId}`, { method: 'DELETE', auth: true }),

  // Inquiries
  listInquiries: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/inquiries${suffix}`, { auth: true });
  },

  // Public preview
  listPublicCars: () => apiRequest('/cars?limit=6'),
};
