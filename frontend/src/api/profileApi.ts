import { client } from './axiosClient';

export interface UpdateProfilePayload {
  full_name?: string;
  address_line?: string;
  area_id?: number;
  latitude?: number;
  longitude?: number;
}

export interface UpdateMechanicProfilePayload {
  garage_name: string;
  vehicle_types: string[];
  experience_years: number;
}

export const profileApi = {
  getMe: () => client.get('/me'),
  updateMe: (data: UpdateProfilePayload) => client.put('/me', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    client.put('/me/password', data),
};

export const mechanicApi = {
  updateProfile: (data: UpdateMechanicProfilePayload) =>
    client.put('/mechanic/profile', data),
  setAvailability: (is_available: boolean) =>
    client.patch('/mechanic/availability', { is_available }),
  getNidStatus: () => client.get('/mechanic/nid'),
  submitNid: (formData: FormData) =>
    client.post('/mechanic/nid', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const adminApi = {
  listNidSubmissions: (params?: { status?: string; page?: number; limit?: number }) =>
    client.get('/admin/nid', { params }),
  getNidDetail: (id: string) => client.get(`/admin/nid/${id}`),
  getNidImageBlob: (id: string, side: 'front' | 'back') =>
    client.get(`/admin/nid/${id}/image/${side}`, {
      responseType: 'blob',
    }),
  reviewNid: (id: string, data: { decision: 'approved' | 'rejected'; reject_reason?: string }) =>
    client.patch(`/admin/nid/${id}`, data),
};
