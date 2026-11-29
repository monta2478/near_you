import { client } from './axiosClient';

export interface District {
  id: number;
  name: string;
}

export interface Thana {
  id: number;
  district_id: number;
  name: string;
}

export interface Area {
  id: number;
  thana_id: number;
  name: string;
  latitude: number | string;
  longitude: number | string;
}

export const locationApi = {
  getDistricts: () => client.get<{ data: District[] }>('/locations/districts'),
  getThanas: (districtId: number) =>
    client.get<{ data: Thana[] }>(`/locations/districts/${districtId}/thanas`),
  getAreas: (thanaId: number) =>
    client.get<{ data: Area[] }>(`/locations/thanas/${thanaId}/areas`),
};

export default locationApi;
