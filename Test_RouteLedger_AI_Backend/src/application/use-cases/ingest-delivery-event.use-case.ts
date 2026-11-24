import { v4 as uuidv4 } from 'uuid';
import { IngestDeliveryEventCommand } from '../commands';
import { DeliveryEventResultDto } from '../dto';
import {
  DeliveryRepositoryPort,
  DeliveryEventRepositoryPort,
  MerchantRepositoryPort,
  CourierRepositoryPort,
  MerchantRateRepositoryPort,
  CostCalculationRepositoryPort,
  CachePort,
} from '../ports/outbound';
import { ICommandHandler } from '../cqrs';
import { Delivery, DeliveryEvent, CostCalculation } from '@/domain/entities';
import { DeliveryStatus, TERMINAL_STATUSES } from '@/domain/enums';
import { Coordinates } from '@/domain/value-objects';
import { PricingService } from '@/domain/services/pricing.service';
import { DuplicateEventException, EntityNotFoundException } from '@/domain/exceptions';

export class IngestDeliveryEventUseCase
  implements ICommandHandler<IngestDeliveryEventCommand, DeliveryEventResultDto>
{
  private readonly pricingService = new PricingService();

  constructor(
    private readonly deliveryRepository: DeliveryRepositoryPort,
    private readonly deliveryEventRepository: DeliveryEventRepositoryPort,
    private readonly merchantRepository: MerchantRepositoryPort,
    private readonly courierRepository: CourierRepositoryPort,
    private readonly merchantRateRepository: MerchantRateRepositoryPort,
    private readonly costCalculationRepository: CostCalculationRepositoryPort,
    private readonly cache: CachePort,
  ) {}

  async execute(command: IngestDeliveryEventCommand): Promise<DeliveryEventResultDto> {
    const existingEvent = await this.deliveryEventRepository.findByEventId(command.eventId);
    if (existingEvent) {
      throw new DuplicateEventException(command.eventId);
    }

    const merchant = await this.merchantRepository.findById(command.merchantId);
    if (!merchant) {
      throw new EntityNotFoundException('Merchant', command.merchantId);
    }

    if (command.courierId) {
      const courier = await this.courierRepository.findById(command.courierId);
      if (!courier) {
        throw new EntityNotFoundException('Courier', command.courierId);
      }
    }

    let delivery = await this.deliveryRepository.findByTrackingNumberWithEvents(
      command.trackingNumber,
    );

    const isNewDelivery = !delivery;
    let previousStatus: DeliveryStatus | null = null;

    if (!delivery) {
      delivery = new Delivery({
        id: uuidv4(),
        trackingNumber: command.trackingNumber,
        merchantId: command.merchantId,
        courierId: command.courierId,
        currentStatus: DeliveryStatus.CREADA,
        events: [],
      });
    } else {
      previousStatus = delivery.currentStatus;
    }

    const now = new Date();
    const deliveryEvent = new DeliveryEvent({
      id: uuidv4(),
      eventId: command.eventId,
      deliveryId: delivery.id,
      status: command.status,
      eventOccurredAt: command.eventOccurredAt,
      receivedAt: now,
      metadata: command.metadata,
    });

    delivery.validateNewEvent(deliveryEvent);

    delivery.applyEvent(deliveryEvent);

    if (command.courierId && !delivery.courierId) {
      delivery.courierId = command.courierId;
    }

    if (command.metadata) {
      if (command.metadata.pickupLat != null && command.metadata.pickupLng != null) {
        delivery.pickupLat = Number(command.metadata.pickupLat);
        delivery.pickupLng = Number(command.metadata.pickupLng);
      }
      if (command.metadata.deliveryLat != null && command.metadata.deliveryLng != null) {
        delivery.deliveryLat = Number(command.metadata.deliveryLat);
        delivery.deliveryLng = Number(command.metadata.deliveryLng);
      }
    }

    await this.deliveryRepository.saveWithEvent(delivery, deliveryEvent);

    if (TERMINAL_STATUSES.has(delivery.currentStatus) && delivery.hasCoordinates()) {
      await this.calculateAndPersistCost(delivery, command.eventOccurredAt, merchant.timezone);
    }

    await this.invalidateReportCaches(delivery.merchantId, delivery.courierId);

    return new DeliveryEventResultDto(
      command.eventId,
      delivery.id,
      delivery.trackingNumber,
      previousStatus,
      delivery.currentStatus,
      command.eventOccurredAt,
      now,
      isNewDelivery,
    );
  }

  private async invalidateReportCaches(
    merchantId: string,
    courierId: string | null | undefined,
  ): Promise<void> {
    await this.cache.delByPattern(`report:merchant:${merchantId}:*`);
    if (courierId) {
      await this.cache.delByPattern(`report:courier:${courierId}:*`);
    }
  }

  private async calculateAndPersistCost(
    delivery: Delivery,
    terminalEventOccurredAt: Date,
    merchantTimezone: string,
  ): Promise<void> {
    const existingCalc = await this.costCalculationRepository.findByDeliveryId(delivery.id);
    if (existingCalc) return;

    const rate = await this.merchantRateRepository.findByMerchantIdValidAt(
      delivery.merchantId,
      terminalEventOccurredAt,
    );
    if (!rate) {
      return;
    }

    const pickupCoordinates = new Coordinates(delivery.pickupLat!, delivery.pickupLng!);
    const deliveryCoordinates = new Coordinates(delivery.deliveryLat!, delivery.deliveryLng!);

    const result = this.pricingService.calculate({
      terminalStatus: delivery.currentStatus,
      terminalEventOccurredAt,
      merchantTimezone,
      rate,
      pickupCoordinates,
      deliveryCoordinates,
    });

    const costCalculation = new CostCalculation({
      id: uuidv4(),
      deliveryId: delivery.id,
      merchantRateId: rate.id,
      rateVersion: rate.version,
      terminalStatus: delivery.currentStatus,
      terminalEventOccurredAt,
      baseAmount: result.baseAmount.toNumber(),
      distanceKm: result.distanceKm.toNumber(),
      perKmAmount: result.perKmAmount.toNumber(),
      distanceCost: result.distanceCost.toNumber(),
      subtotal: result.subtotal.toNumber(),
      nightSurchargeApplied: result.nightSurchargeApplied,
      nightSurchargePercent: result.nightSurchargePercent.toNumber(),
      nightSurchargeAmount: result.nightSurchargeAmount.toNumber(),
      totalCost: result.total.toNumber(),
      currency: rate.currency,
    });

    await this.costCalculationRepository.save(costCalculation);

    delivery.totalCost = result.total.toNumber();
    delivery.currency = rate.currency;
    await this.deliveryRepository.save(delivery);
  }
}
