import { Delivery } from '@/domain/entities';
import { DeliveryEvent } from '@/domain/entities';

export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');

export interface DeliveryRepositoryPort {
  findById(id: string): Promise<Delivery | null>;
  findByTrackingNumber(trackingNumber: string): Promise<Delivery | null>;
  findByTrackingNumberWithEvents(trackingNumber: string): Promise<Delivery | null>;
  save(delivery: Delivery): Promise<Delivery>;
  saveWithEvent(delivery: Delivery, event: DeliveryEvent): Promise<Delivery>;
}
