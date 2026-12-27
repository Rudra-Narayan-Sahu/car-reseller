import { apiRequest } from './client.js';

export const adminApi = {
  login: (credentials) =>
    apiRequest('/admin/auth/login', { method: 'POST', body: credentials }),

  logout: (revokeAll = false) =>
    apiRequest('/admin/auth/logout', { method: 'POST', body: { revoke_all: revokeAll }, auth: true, csrf: true }),

  me: () => apiRequest('/admin/auth/me', { auth: true }),

  changePassword: (payload) =>
    apiRequest('/admin/auth/change-password', { method: 'POST', body: payload, auth: true }),

  listAdmins: () => apiRequest('/admin/admins', { auth: true }),
  createAdmin: (payload) => apiRequest('/admin/admins', { method: 'POST', body: payload, auth: true }),
  updateAdminStatus: (adminId, isActive) =>
    apiRequest(`/admin/admins/${adminId}/status`, { method: 'PATCH', body: { is_active: isActive }, auth: true }),

  getDashboard: () => apiRequest('/admin/dashboard', { auth: true }),
  getFiltersMetadata: () => apiRequest('/filters/metadata'),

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
  updateCarDiscount: (carId, payload) =>
    apiRequest(`/admin/cars/${carId}/discount`, { method: 'PATCH', body: payload, auth: true }),
  removeCarDiscount: (carId) =>
    apiRequest(`/admin/cars/${carId}/discount`, { method: 'DELETE', auth: true }),
  archiveCar: (carId) => apiRequest(`/admin/cars/${carId}`, { method: 'DELETE', auth: true }),

  uploadCarImages: async (carId, files, setPrimaryIndex = undefined) => {
    const MAX_PROXY_BATCH_BYTES = 3.5 * 1024 * 1024;
    const fileList = Array.from(files || []);
    const totalBytes = fileList.reduce((sum, f) => sum + (Number(f?.size) || 0), 0);

    if (fileList.length <= 1 || totalBytes <= MAX_PROXY_BATCH_BYTES) {
      const formData = new FormData();
      for (const file of fileList) {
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
    }

    // Group files into <= 3.5 MB chunks so batch uploads pass cleanly under Vercel's 4.5 MB limit
    const uploadedData = [];
    let batch = [];
    let batchBytes = 0;
    let batchStartIdx = 0;

    async function flushBatch(currentBatch, startIdx) {
      if (currentBatch.length === 0) return;
      const formData = new FormData();
      for (const file of currentBatch) {
        formData.append('images', file);
      }
      if (
        setPrimaryIndex !== undefined &&
        setPrimaryIndex !== null &&
        setPrimaryIndex >= startIdx &&
        setPrimaryIndex < startIdx + currentBatch.length
      ) {
        formData.append('set_primary_index', String(setPrimaryIndex - startIdx));
      }
      const res = await apiRequest(`/admin/cars/${carId}/images`, {
        method: 'POST',
        body: formData,
        auth: true,
      });
      if (Array.isArray(res?.data)) {
        uploadedData.push(...res.data);
      }
    }

    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i];
      const fileSize = Number(file?.size) || 0;
      if (batch.length > 0 && batchBytes + fileSize > MAX_PROXY_BATCH_BYTES) {
        await flushBatch(batch, batchStartIdx);
        batch = [];
        batchBytes = 0;
        batchStartIdx = i;
      }
      batch.push(file);
      batchBytes += fileSize;
    }

    await flushBatch(batch, batchStartIdx);
    return { success: true, data: uploadedData };
  },

  setPrimaryImage: (carId, imageId) =>
    apiRequest(`/admin/cars/${carId}/images/${imageId}/primary`, { method: 'PATCH', auth: true }),
  deleteImage: (imageId) => apiRequest(`/admin/images/${imageId}`, { method: 'DELETE', auth: true }),

  listInquiries: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/inquiries${suffix}`, { auth: true });
  },

  listShowroomQueries: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/showroom-queries${suffix}`, { auth: true });
  },

  updateShowroomQueryStatus: (queryId, status) =>
    apiRequest(`/admin/showroom-queries/${queryId}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true,
    }),

  listLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/admin/logs${suffix}`, { auth: true });
  },
};
