import { DeliveryStatus } from '@/domain/enums';
import { ICommand } from '../cqrs';

export class IngestDeliveryEventCommand implements ICommand {
  constructor(
    public readonly eventId: string,
    public readonly trackingNumber: string,
    public readonly status: DeliveryStatus,
    public readonly merchantId: string,
    public readonly courierId: string | null,
    public readonly eventOccurredAt: Date,
    public readonly metadata?: Record<string, unknown> | null,
  ) {}
}
