import { httpClient } from './http.client';
import type { CourierInfo, CreateDeliveryEventRequest, DeliveryEventResponse } from '../types/api.types';

export const deliveryEventsService = {
  create: (data: CreateDeliveryEventRequest): Promise<DeliveryEventResponse> =>
    httpClient.post<DeliveryEventResponse>('/api/v1/delivery-events', data),

  getCouriers: (): Promise<CourierInfo[]> =>
    httpClient.get<CourierInfo[]>('/api/v1/couriers'),
};
