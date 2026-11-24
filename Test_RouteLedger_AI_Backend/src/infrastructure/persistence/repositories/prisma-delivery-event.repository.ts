import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeliveryEventRepositoryPort } from '@/application/ports/outbound';
import { DeliveryEvent } from '@/domain/entities';
import { DeliveryStatus } from '@/domain/enums';
import { DeliveryStatus as PrismaDeliveryStatus, Prisma } from '@prisma/client';

@Injectable()
export class PrismaDeliveryEventRepository implements DeliveryEventRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByEventId(eventId: string): Promise<DeliveryEvent | null> {
    const record = await this.prisma.deliveryEvent.findUnique({
      where: { eventId },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByDeliveryId(deliveryId: string): Promise<DeliveryEvent[]> {
    const records = await this.prisma.deliveryEvent.findMany({
      where: { deliveryId },
      orderBy: { eventOccurredAt: 'asc' },
    });
    return records.map((r) => this.toDomain(r));
  }

  async save(event: DeliveryEvent): Promise<DeliveryEvent> {
    const record = await this.prisma.deliveryEvent.create({
      data: {
        id: event.id,
        eventId: event.eventId,
        deliveryId: event.deliveryId,
        status: event.status as unknown as PrismaDeliveryStatus,
        eventOccurredAt: event.eventOccurredAt,
        receivedAt: event.receivedAt,
        metadata: (event.metadata as Prisma.InputJsonValue) ?? undefined,
      },
    });
    return this.toDomain(record);
  }

  private toDomain(record: {
    id: string;
    eventId: string;
    deliveryId: string;
    status: PrismaDeliveryStatus;
    eventOccurredAt: Date;
    receivedAt: Date;
    metadata: unknown;
    createdAt: Date;
  }): DeliveryEvent {
    return new DeliveryEvent({
      id: record.id,
      eventId: record.eventId,
      deliveryId: record.deliveryId,
      status: record.status as unknown as DeliveryStatus,
      eventOccurredAt: record.eventOccurredAt,
      receivedAt: record.receivedAt,
      metadata: record.metadata as Record<string, unknown> | null,
      createdAt: record.createdAt,
    });
  }
}
