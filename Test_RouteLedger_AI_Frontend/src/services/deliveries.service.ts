import { httpClient } from './http.client';
import type { SearchDeliveriesResponse } from '../types/api.types';

export const deliveriesService = {
  search: (q: string, page = 1, limit = 20): Promise<SearchDeliveriesResponse> =>
    httpClient.get<SearchDeliveriesResponse>(
      `/api/v1/deliveries/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`,
    ),
};
