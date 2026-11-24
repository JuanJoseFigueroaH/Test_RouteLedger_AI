import { DeliveryEvent } from '@/domain/entities';

export const DELIVERY_EVENT_REPOSITORY = Symbol('DELIVERY_EVENT_REPOSITORY');

export interface DeliveryEventRepositoryPort {
  findByEventId(eventId: string): Promise<DeliveryEvent | null>;
  findByDeliveryId(deliveryId: string): Promise<DeliveryEvent[]>;
  save(event: DeliveryEvent): Promise<DeliveryEvent>;
}
