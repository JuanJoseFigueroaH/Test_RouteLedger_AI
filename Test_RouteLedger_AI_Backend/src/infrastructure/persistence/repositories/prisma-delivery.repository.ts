import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeliveryRepositoryPort } from '@/application/ports/outbound';
import { Delivery, DeliveryEvent } from '@/domain/entities';
import { DeliveryStatus } from '@/domain/enums';
import { DeliveryStatus as PrismaDeliveryStatus, Prisma } from '@prisma/client';
import { DuplicateEventException } from '@/domain/exceptions';

@Injectable()
export class PrismaDeliveryRepository implements DeliveryRepositoryPort {
  private readonly logger = new Logger(PrismaDeliveryRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Delivery | null> {
    const record = await this.prisma.delivery.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findByTrackingNumber(trackingNumber: string): Promise<Delivery | null> {
    const record = await this.prisma.delivery.findUnique({
      where: { trackingNumber },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByTrackingNumberWithEvents(trackingNumber: string): Promise<Delivery | null> {
    const record = await this.prisma.delivery.findUnique({
      where: { trackingNumber },
      include: {
        events: {
          orderBy: { eventOccurredAt: 'asc' },
        },
      },
    });

    if (!record) return null;

    const events = record.events.map(
      (e) =>
        new DeliveryEvent({
          id: e.id,
          eventId: e.eventId,
          deliveryId: e.deliveryId,
          status: e.status as unknown as DeliveryStatus,
          eventOccurredAt: e.eventOccurredAt,
          receivedAt: e.receivedAt,
          metadata: e.metadata as Record<string, unknown> | null,
          createdAt: e.createdAt,
        }),
    );

    return new Delivery({
      id: record.id,
      trackingNumber: record.trackingNumber,
      merchantId: record.merchantId,
      courierId: record.courierId,
      currentStatus: record.currentStatus as unknown as DeliveryStatus,
      pickupLat: record.pickupLat,
      pickupLng: record.pickupLng,
      deliveryLat: record.deliveryLat,
      deliveryLng: record.deliveryLng,
      totalCost: record.totalCost.toNumber(),
      currency: record.currency,
      metadata: record.metadata as Record<string, unknown> | null,
      events,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  async save(delivery: Delivery): Promise<Delivery> {
    const record = await this.prisma.delivery.upsert({
      where: { trackingNumber: delivery.trackingNumber },
      create: {
        id: delivery.id,
        trackingNumber: delivery.trackingNumber,
        merchantId: delivery.merchantId,
        courierId: delivery.courierId,
        currentStatus: delivery.currentStatus as unknown as PrismaDeliveryStatus,
        pickupLat: delivery.pickupLat,
        pickupLng: delivery.pickupLng,
        deliveryLat: delivery.deliveryLat,
        deliveryLng: delivery.deliveryLng,
        totalCost: delivery.totalCost,
        currency: delivery.currency,
        metadata: (delivery.metadata as Prisma.InputJsonValue) ?? undefined,
      },
      update: {
        currentStatus: delivery.currentStatus as unknown as PrismaDeliveryStatus,
        courierId: delivery.courierId,
        pickupLat: delivery.pickupLat,
        pickupLng: delivery.pickupLng,
        deliveryLat: delivery.deliveryLat,
        deliveryLng: delivery.deliveryLng,
        totalCost: delivery.totalCost,
        metadata: (delivery.metadata as Prisma.InputJsonValue) ?? undefined,
      },
    });

    return this.toDomain(record);
  }

  async saveWithEvent(delivery: Delivery, event: DeliveryEvent): Promise<Delivery> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        const deliveryRecord = await tx.delivery.upsert({
          where: { trackingNumber: delivery.trackingNumber },
          create: {
            id: delivery.id,
            trackingNumber: delivery.trackingNumber,
            merchantId: delivery.merchantId,
            courierId: delivery.courierId,
            currentStatus: delivery.currentStatus as unknown as PrismaDeliveryStatus,
            pickupLat: delivery.pickupLat,
            pickupLng: delivery.pickupLng,
            deliveryLat: delivery.deliveryLat,
            deliveryLng: delivery.deliveryLng,
            totalCost: delivery.totalCost,
            currency: delivery.currency,
            metadata: (delivery.metadata as Prisma.InputJsonValue) ?? undefined,
          },
          update: {
            currentStatus: delivery.currentStatus as unknown as PrismaDeliveryStatus,
            courierId: delivery.courierId,
            pickupLat: delivery.pickupLat,
            pickupLng: delivery.pickupLng,
            deliveryLat: delivery.deliveryLat,
            deliveryLng: delivery.deliveryLng,
            totalCost: delivery.totalCost,
            metadata: (delivery.metadata as Prisma.InputJsonValue) ?? undefined,
          },
        });

        await tx.deliveryEvent.create({
          data: {
            id: event.id,
            eventId: event.eventId,
            deliveryId: deliveryRecord.id,
            status: event.status as unknown as PrismaDeliveryStatus,
            eventOccurredAt: event.eventOccurredAt,
            receivedAt: event.receivedAt,
            metadata: (event.metadata as Prisma.InputJsonValue) ?? undefined,
          },
        });

        return deliveryRecord;
      });

      this.logger.debug(`Saved delivery ${record.trackingNumber} with event ${event.eventId}`);

      return this.toDomain(record);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = (error.meta?.target as string[]) ?? [];
        if (target.includes('eventId')) {
          throw new DuplicateEventException(event.eventId);
        }
      }
      throw error;
    }
  }

  private toDomain(record: {
    id: string;
    trackingNumber: string;
    merchantId: string;
    courierId: string | null;
    currentStatus: PrismaDeliveryStatus;
    pickupLat: number | null;
    pickupLng: number | null;
    deliveryLat: number | null;
    deliveryLng: number | null;
    totalCost: { toNumber(): number } | number;
    currency: string;
    metadata: unknown;
    createdAt: Date;
    updatedAt: Date;
  }): Delivery {
    return new Delivery({
      id: record.id,
      trackingNumber: record.trackingNumber,
      merchantId: record.merchantId,
      courierId: record.courierId,
      currentStatus: record.currentStatus as unknown as DeliveryStatus,
      pickupLat: record.pickupLat,
      pickupLng: record.pickupLng,
      deliveryLat: record.deliveryLat,
      deliveryLng: record.deliveryLng,
      totalCost:
        typeof record.totalCost === 'number'
          ? record.totalCost
          : (record.totalCost as { toNumber(): number }).toNumber(),
      currency: record.currency,
      metadata: record.metadata as Record<string, unknown> | null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
