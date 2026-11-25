import { IngestDeliveryEventUseCase } from '../ingest-delivery-event.use-case';
import { IngestDeliveryEventCommand } from '../../commands';
import { DeliveryRepositoryPort } from '../../ports/outbound/delivery.repository.port';
import { DeliveryEventRepositoryPort } from '../../ports/outbound/delivery-event.repository.port';
import { MerchantRepositoryPort } from '../../ports/outbound/merchant.repository.port';
import { CourierRepositoryPort } from '../../ports/outbound/courier.repository.port';
import { MerchantRateRepositoryPort } from '../../ports/outbound/merchant-rate.repository.port';
import { CostCalculationRepositoryPort } from '../../ports/outbound/cost-calculation.repository.port';
import { CachePort } from '../../ports/outbound/cache.port';
import { Delivery, DeliveryEvent, Merchant, Courier } from '@/domain/entities';
import { DeliveryStatus } from '@/domain/enums';
import {
  DuplicateEventException,
  EntityNotFoundException,
  InvalidStateTransitionException,
} from '@/domain/exceptions';

describe('IngestDeliveryEventUseCase', () => {
  let useCase: IngestDeliveryEventUseCase;
  let deliveryRepo: jest.Mocked<DeliveryRepositoryPort>;
  let eventRepo: jest.Mocked<DeliveryEventRepositoryPort>;
  let merchantRepo: jest.Mocked<MerchantRepositoryPort>;
  let courierRepo: jest.Mocked<CourierRepositoryPort>;
  let rateRepo: jest.Mocked<MerchantRateRepositoryPort>;
  let costCalcRepo: jest.Mocked<CostCalculationRepositoryPort>;
  let cache: jest.Mocked<CachePort>;

  const merchantId = 'merchant-001';
  const courierId = 'courier-001';
  const trackingNumber = 'TRK-2024-0001';

  const fakeMerchant = new Merchant({
    id: merchantId,
    name: 'Test Merchant',
    email: 'merchant@test.com',
  });

  const fakeCourier = new Courier({
    id: courierId,
    name: 'Test Courier',
    email: 'courier@test.com',
  });

  beforeEach(() => {
    deliveryRepo = {
      findById: jest.fn(),
      findByTrackingNumber: jest.fn(),
      findByTrackingNumberWithEvents: jest.fn(),
      save: jest.fn(),
      saveWithEvent: jest.fn(),
    };

    eventRepo = {
      findByEventId: jest.fn(),
      findByDeliveryId: jest.fn(),
      save: jest.fn(),
    };

    merchantRepo = {
      findById: jest.fn(),
      findAll: jest.fn(),
    };

    courierRepo = {
      findById: jest.fn(),
      findAll: jest.fn(),
    };

    rateRepo = {
      findByMerchantIdValidAt: jest.fn(),
      findById: jest.fn(),
    };

    costCalcRepo = {
      findByDeliveryId: jest.fn(),
      save: jest.fn(),
    };

    cache = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      delByPattern: jest.fn(),
      exists: jest.fn(),
    };

    useCase = new IngestDeliveryEventUseCase(
      deliveryRepo,
      eventRepo,
      merchantRepo,
      courierRepo,
      rateRepo,
      costCalcRepo,
      cache,
    );
  });

  function makeCommand(
    overrides: Partial<IngestDeliveryEventCommand> = {},
  ): IngestDeliveryEventCommand {
    return new IngestDeliveryEventCommand(
      overrides.eventId ?? 'evt-001',
      overrides.trackingNumber ?? trackingNumber,
      overrides.status ?? DeliveryStatus.CREADA,
      overrides.merchantId ?? merchantId,
      overrides.courierId ?? null,
      overrides.eventOccurredAt ?? new Date('2024-01-15T10:00:00Z'),
      overrides.metadata ?? null,
    );
  }

  describe('successful ingestion', () => {
    it('should create a new delivery for first CREADA event', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand();
      const result = await useCase.execute(command);

      expect(result.eventId).toBe('evt-001');
      expect(result.trackingNumber).toBe(trackingNumber);
      expect(result.isNewDelivery).toBe(true);
      expect(result.previousStatus).toBeNull();
      expect(result.currentStatus).toBe(DeliveryStatus.CREADA);
      expect(deliveryRepo.saveWithEvent).toHaveBeenCalledTimes(1);
    });

    it('should add ASIGNADA event to existing delivery with CREADA status', async () => {
      const existingCreada = new DeliveryEvent({
        id: 'de-001',
        eventId: 'evt-prev',
        deliveryId: 'del-001',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: new Date('2024-01-15T09:00:00Z'),
        receivedAt: new Date('2024-01-15T09:00:01Z'),
      });

      const existingDelivery = new Delivery({
        id: 'del-001',
        trackingNumber,
        merchantId,
        currentStatus: DeliveryStatus.CREADA,
        events: [existingCreada],
      });

      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      courierRepo.findById.mockResolvedValue(fakeCourier);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(existingDelivery);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand({
        eventId: 'evt-002',
        status: DeliveryStatus.ASIGNADA,
        courierId,
        eventOccurredAt: new Date('2024-01-15T10:30:00Z'),
      });

      const result = await useCase.execute(command);

      expect(result.isNewDelivery).toBe(false);
      expect(result.previousStatus).toBe(DeliveryStatus.CREADA);
      expect(result.currentStatus).toBe(DeliveryStatus.ASIGNADA);
    });

    it('should include metadata in the event', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d, e) => {
        expect(e.metadata).toEqual({ reason: 'Test metadata' });
        return d;
      });

      const command = makeCommand({
        metadata: { reason: 'Test metadata' },
      });

      await useCase.execute(command);
      expect(deliveryRepo.saveWithEvent).toHaveBeenCalledTimes(1);
    });
  });

  describe('idempotency', () => {
    it('should throw DuplicateEventException for existing eventId', async () => {
      const existingEvent = new DeliveryEvent({
        id: 'de-dup',
        eventId: 'evt-001',
        deliveryId: 'del-001',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: new Date(),
        receivedAt: new Date(),
      });

      eventRepo.findByEventId.mockResolvedValue(existingEvent);

      const command = makeCommand();
      await expect(useCase.execute(command)).rejects.toThrow(DuplicateEventException);

      expect(merchantRepo.findById).not.toHaveBeenCalled();
    });
  });

  describe('entity validation', () => {
    it('should throw EntityNotFoundException when merchant does not exist', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(null);

      const command = makeCommand();
      await expect(useCase.execute(command)).rejects.toThrow(EntityNotFoundException);
      expect(deliveryRepo.findByTrackingNumberWithEvents).not.toHaveBeenCalled();
    });

    it('should throw EntityNotFoundException when courier does not exist', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      courierRepo.findById.mockResolvedValue(null);

      const command = makeCommand({ courierId: 'nonexistent-courier' });
      await expect(useCase.execute(command)).rejects.toThrow(EntityNotFoundException);
      expect(deliveryRepo.findByTrackingNumberWithEvents).not.toHaveBeenCalled();
    });

    it('should not validate courier when courierId is null', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand({ courierId: null });
      await useCase.execute(command);

      expect(courierRepo.findById).not.toHaveBeenCalled();
    });
  });

  describe('transition validation', () => {
    it('should reject invalid transition CREADA -> EN_RUTA', async () => {
      const existingCreada = new DeliveryEvent({
        id: 'de-001',
        eventId: 'evt-prev',
        deliveryId: 'del-001',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: new Date('2024-01-15T09:00:00Z'),
        receivedAt: new Date('2024-01-15T09:00:01Z'),
      });

      const existingDelivery = new Delivery({
        id: 'del-001',
        trackingNumber,
        merchantId,
        currentStatus: DeliveryStatus.CREADA,
        events: [existingCreada],
      });

      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(existingDelivery);

      const command = makeCommand({
        eventId: 'evt-bad',
        status: DeliveryStatus.EN_RUTA,
        eventOccurredAt: new Date('2024-01-15T10:30:00Z'),
      });

      await expect(useCase.execute(command)).rejects.toThrow(InvalidStateTransitionException);
      expect(deliveryRepo.saveWithEvent).not.toHaveBeenCalled();
    });

    it('should reject events after terminal state ENTREGADA', async () => {
      const events = [
        new DeliveryEvent({
          id: 'de-001',
          eventId: 'evt-1',
          deliveryId: 'del-001',
          status: DeliveryStatus.CREADA,
          eventOccurredAt: new Date('2024-01-15T09:00:00Z'),
          receivedAt: new Date(),
        }),
        new DeliveryEvent({
          id: 'de-002',
          eventId: 'evt-2',
          deliveryId: 'del-001',
          status: DeliveryStatus.ASIGNADA,
          eventOccurredAt: new Date('2024-01-15T09:30:00Z'),
          receivedAt: new Date(),
        }),
        new DeliveryEvent({
          id: 'de-003',
          eventId: 'evt-3',
          deliveryId: 'del-001',
          status: DeliveryStatus.RECOGIDA,
          eventOccurredAt: new Date('2024-01-15T10:00:00Z'),
          receivedAt: new Date(),
        }),
        new DeliveryEvent({
          id: 'de-004',
          eventId: 'evt-4',
          deliveryId: 'del-001',
          status: DeliveryStatus.EN_RUTA,
          eventOccurredAt: new Date('2024-01-15T10:30:00Z'),
          receivedAt: new Date(),
        }),
        new DeliveryEvent({
          id: 'de-005',
          eventId: 'evt-5',
          deliveryId: 'del-001',
          status: DeliveryStatus.ENTREGADA,
          eventOccurredAt: new Date('2024-01-15T11:00:00Z'),
          receivedAt: new Date(),
        }),
      ];

      const existingDelivery = new Delivery({
        id: 'del-001',
        trackingNumber,
        merchantId,
        currentStatus: DeliveryStatus.ENTREGADA,
        events,
      });

      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(existingDelivery);

      const command = makeCommand({
        eventId: 'evt-after-terminal',
        status: DeliveryStatus.FALLIDA,
        eventOccurredAt: new Date('2024-01-15T12:00:00Z'),
      });

      await expect(useCase.execute(command)).rejects.toThrow();
      expect(deliveryRepo.saveWithEvent).not.toHaveBeenCalled();
    });

    it('should allow FALLIDA from CREADA (any non-terminal → FALLIDA)', async () => {
      const existingCreada = new DeliveryEvent({
        id: 'de-001',
        eventId: 'evt-prev',
        deliveryId: 'del-001',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: new Date('2024-01-15T09:00:00Z'),
        receivedAt: new Date(),
      });

      const existingDelivery = new Delivery({
        id: 'del-001',
        trackingNumber,
        merchantId,
        currentStatus: DeliveryStatus.CREADA,
        events: [existingCreada],
      });

      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(existingDelivery);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand({
        eventId: 'evt-fail',
        status: DeliveryStatus.FALLIDA,
        eventOccurredAt: new Date('2024-01-15T10:30:00Z'),
      });

      const result = await useCase.execute(command);
      expect(result.currentStatus).toBe(DeliveryStatus.FALLIDA);
    });
  });

  describe('persistence', () => {
    it('should call saveWithEvent with the delivery and event', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand();
      await useCase.execute(command);

      expect(deliveryRepo.saveWithEvent).toHaveBeenCalledTimes(1);
      const [savedDelivery, savedEvent] = deliveryRepo.saveWithEvent.mock.calls[0];
      expect(savedDelivery.trackingNumber).toBe(trackingNumber);
      expect(savedDelivery.merchantId).toBe(merchantId);
      expect(savedEvent.eventId).toBe('evt-001');
      expect(savedEvent.status).toBe(DeliveryStatus.CREADA);
    });

    it('should assign courierId on delivery when provided and not yet assigned', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      courierRepo.findById.mockResolvedValue(fakeCourier);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand({
        status: DeliveryStatus.CREADA,
        courierId,
      });

      await useCase.execute(command);

      const [savedDelivery] = deliveryRepo.saveWithEvent.mock.calls[0];
      expect(savedDelivery.courierId).toBe(courierId);
    });
  });

  describe('result DTO', () => {
    it('should return correct result DTO for new delivery', async () => {
      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(null);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand();
      const result = await useCase.execute(command);

      expect(result.eventId).toBe('evt-001');
      expect(result.trackingNumber).toBe(trackingNumber);
      expect(result.previousStatus).toBeNull();
      expect(result.currentStatus).toBe(DeliveryStatus.CREADA);
      expect(result.isNewDelivery).toBe(true);
      expect(result.eventOccurredAt).toEqual(new Date('2024-01-15T10:00:00Z'));
      expect(result.receivedAt).toBeInstanceOf(Date);
    });

    it('should return correct result DTO for existing delivery', async () => {
      const existingCreada = new DeliveryEvent({
        id: 'de-001',
        eventId: 'evt-prev',
        deliveryId: 'del-001',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: new Date('2024-01-15T09:00:00Z'),
        receivedAt: new Date(),
      });

      const existingDelivery = new Delivery({
        id: 'del-001',
        trackingNumber,
        merchantId,
        currentStatus: DeliveryStatus.CREADA,
        events: [existingCreada],
      });

      eventRepo.findByEventId.mockResolvedValue(null);
      merchantRepo.findById.mockResolvedValue(fakeMerchant);
      courierRepo.findById.mockResolvedValue(fakeCourier);
      deliveryRepo.findByTrackingNumberWithEvents.mockResolvedValue(existingDelivery);
      deliveryRepo.saveWithEvent.mockImplementation(async (d) => d);

      const command = makeCommand({
        eventId: 'evt-002',
        status: DeliveryStatus.ASIGNADA,
        courierId,
        eventOccurredAt: new Date('2024-01-15T10:30:00Z'),
      });

      const result = await useCase.execute(command);

      expect(result.deliveryId).toBe('del-001');
      expect(result.previousStatus).toBe(DeliveryStatus.CREADA);
      expect(result.currentStatus).toBe(DeliveryStatus.ASIGNADA);
      expect(result.isNewDelivery).toBe(false);
    });
  });
});
