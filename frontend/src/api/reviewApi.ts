import { client } from './axiosClient';

export interface ReviewItem {
  id: string;
  request_id: string;
  customer_id?: string;
  mechanic_id?: string;
  rating: number;
  comment?: string | null;
  created_at: string;
  customer_name?: string;
  vehicle_type?: string;
  problem_type?: string;
}

export interface CreateReviewPayload {
  request_id: string;
  rating: number;
  comment?: string;
}

export interface MechanicReviewsResponse {
  mechanic_id: string;
  mechanic_name?: string;
  garage_name?: string | null;
  average_rating: number;
  total_reviews: number;
  reviews: ReviewItem[];
}

export interface NearbyMechanic {
  id: string;
  full_name: string;
  garage_name: string;
  vehicle_types: string[];
  experience_years: number;
  is_available: boolean;
  area_name?: string | null;
  thana_name?: string | null;
  distance_km: number;
  average_rating: number;
  total_reviews: number;
}

export const reviewApi = {
  create: (payload: CreateReviewPayload) =>
    client.post<{ data: ReviewItem }>('/reviews', payload),
  getMechanicReviews: (mechanicId: string) =>
    client.get<{ data: MechanicReviewsResponse }>(`/mechanics/${mechanicId}/reviews`),
  getNearbyMechanics: (params: {
    latitude: number;
    longitude: number;
    vehicle_type?: string;
    radius_km?: number;
  }) => client.get<{ data: { mechanics: NearbyMechanic[] } }>('/mechanics/nearby', { params }),
};

export default reviewApi;
