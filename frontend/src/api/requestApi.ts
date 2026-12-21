import { client } from './axiosClient';
import { ReviewItem } from './reviewApi';

export interface CreateRequestPayload {
  vehicle_type: 'bike' | 'car' | 'cng' | 'microbus' | 'truck' | 'other';
  problem_type: 'engine' | 'battery' | 'tyre' | 'fuel' | 'brake' | 'electrical' | 'towing' | 'other';
  description?: string;
  offered_charge: number;
  latitude?: number;
  longitude?: number;
  area_id?: number;
  preferred_mechanic_id?: string;
}

export interface ServiceRequest {
  id: string;
  customer_id: string;
  mechanic_id?: string | null;
  area_id?: number | null;
  latitude: number | string;
  longitude: number | string;
  vehicle_type: string;
  problem_type: string;
  description?: string | null;
  offered_charge: number | string;
  agreed_charge?: number | string | null;
  status: 'searching' | 'accepted' | 'completed' | 'cancelled' | 'expired';
  expires_at: string;
  created_at: string;
  accepted_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  cancel_reason?: string | null;
  mechanic_name?: string | null;
  mechanic_phone?: string | null;
  garage_name?: string | null;
  mechanic_average_rating?: number;
  mechanic_total_reviews?: number;
  review?: ReviewItem | null;
}

export const requestApi = {
  create: (data: CreateRequestPayload) => client.post('/requests', data),
  getActive: () => client.get<{ data: ServiceRequest | null }>('/requests/active'),
  cancel: (id: string, cancel_reason?: string) =>
    client.patch(`/requests/${id}/cancel`, { cancel_reason }),
  getMyHistory: (page = 1, limit = 10) =>
    client.get('/requests/my', { params: { page, limit } }),
};

export default requestApi;
