import { DeliveryStatus } from '../enums';

export interface DeliveryEventProps {
  id: string;
  eventId: string;
  deliveryId: string;
  status: DeliveryStatus;
  eventOccurredAt: Date;
  receivedAt: Date;
  metadata?: Record<string, unknown> | null;
  createdAt?: Date;
}

export class DeliveryEvent {
  public readonly id: string;
  public readonly eventId: string;
  public readonly deliveryId: string;
  public readonly status: DeliveryStatus;
  public readonly eventOccurredAt: Date;
  public readonly receivedAt: Date;
  public readonly metadata: Record<string, unknown> | null;
  public readonly createdAt: Date;

  constructor(props: DeliveryEventProps) {
    this.id = props.id;
    this.eventId = props.eventId;
    this.deliveryId = props.deliveryId;
    this.status = props.status;
    this.eventOccurredAt = props.eventOccurredAt;
    this.receivedAt = props.receivedAt;
    this.metadata = props.metadata ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }
}
