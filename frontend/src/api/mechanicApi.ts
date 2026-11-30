import { client } from './axiosClient';

export interface IncomingDispatch {
  dispatch_id: string;
  request_id: string;
  distance_km: number | string;
  sent_at: string;
  expires_at: string;
  seconds_left: number;
  vehicle_type: string;
  problem_type: string;
  description?: string | null;
  offered_charge: number | string;
  area_name?: string | null;
  customer_name: string;
}

export interface ActiveJob {
  id: string;
  customer_id: string;
  latitude: number | string;
  longitude: number | string;
  vehicle_type: string;
  problem_type: string;
  description?: string | null;
  offered_charge: number | string;
  agreed_charge: number | string;
  status: string;
  created_at: string;
  accepted_at: string;
  area_name?: string | null;
  customer_name: string;
  customer_phone: string;
}

export const mechanicApi = {
  getIncoming: () => client.get<{ data: IncomingDispatch | null }>('/mechanic/incoming'),
  acceptDispatch: (dispatchId: string) =>
    client.post(`/mechanic/dispatches/${dispatchId}/accept`),
  rejectDispatch: (dispatchId: string) =>
    client.post(`/mechanic/dispatches/${dispatchId}/reject`),
  getActiveJob: () => client.get<{ data: ActiveJob | null }>('/mechanic/active'),
  completeRequest: (requestId: string) =>
    client.post(`/mechanic/requests/${requestId}/complete`),
  cancelRequest: (requestId: string, reason: string) =>
    client.post(`/mechanic/requests/${requestId}/cancel`, { reason }),
  getHistory: (page = 1, limit = 10) =>
    client.get('/mechanic/history', { params: { page, limit } }),
};

export default mechanicApi;
