import { DeliveryStatus } from '@/domain/enums';

export class DeliveryEventResultDto {
  constructor(
    public readonly eventId: string,
    public readonly deliveryId: string,
    public readonly trackingNumber: string,
    public readonly previousStatus: DeliveryStatus | null,
    public readonly currentStatus: DeliveryStatus,
    public readonly eventOccurredAt: Date,
    public readonly receivedAt: Date,
    public readonly isNewDelivery: boolean,
  ) {}
}
