import { Delivery } from '../delivery.entity';
import { DeliveryEvent } from '../delivery-event.entity';
import { DeliveryStatus } from '../../enums';
import { InvalidStateTransitionException, TerminalStateException } from '../../exceptions';

describe('Delivery Entity', () => {
  const baseDate = new Date('2024-01-15T10:00:00.000Z');

  function createDelivery(
    overrides?: Partial<ConstructorParameters<typeof Delivery>[0]>,
  ): Delivery {
    return new Delivery({
      id: 'delivery-1',
      trackingNumber: 'TRK-001',
      merchantId: 'merchant-1',
      currentStatus: DeliveryStatus.CREADA,
      events: [],
      ...overrides,
    });
  }

  function createEvent(
    overrides: Partial<ConstructorParameters<typeof DeliveryEvent>[0]> & {
      eventId: string;
      status: DeliveryStatus;
      eventOccurredAt: Date;
    },
  ): DeliveryEvent {
    return new DeliveryEvent({
      id: `id-${overrides.eventId}`,
      deliveryId: 'delivery-1',
      receivedAt: new Date(),
      ...overrides,
    });
  }

  describe('validateNewEvent', () => {
    it('should accept a valid CREADA event as first event', () => {
      const delivery = createDelivery({ events: [] });
      const event = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });

      expect(() => delivery.validateNewEvent(event)).not.toThrow();
    });

    it('should accept a valid ASIGNADA event after CREADA', () => {
      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      const delivery = createDelivery({ events: [creadaEvent] });

      const asignadaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.ASIGNADA,
        eventOccurredAt: new Date(baseDate.getTime() + 60000),
      });

      expect(() => delivery.validateNewEvent(asignadaEvent)).not.toThrow();
    });

    it('should accept full lifecycle: CREADA -> ASIGNADA -> RECOGIDA -> EN_RUTA -> ENTREGADA', () => {
      const events = [
        createEvent({
          eventId: 'evt-1',
          status: DeliveryStatus.CREADA,
          eventOccurredAt: new Date(baseDate.getTime()),
        }),
        createEvent({
          eventId: 'evt-2',
          status: DeliveryStatus.ASIGNADA,
          eventOccurredAt: new Date(baseDate.getTime() + 60000),
        }),
        createEvent({
          eventId: 'evt-3',
          status: DeliveryStatus.RECOGIDA,
          eventOccurredAt: new Date(baseDate.getTime() + 120000),
        }),
        createEvent({
          eventId: 'evt-4',
          status: DeliveryStatus.EN_RUTA,
          eventOccurredAt: new Date(baseDate.getTime() + 180000),
        }),
      ];

      const delivery = createDelivery({ events });

      const entregadaEvent = createEvent({
        eventId: 'evt-5',
        status: DeliveryStatus.ENTREGADA,
        eventOccurredAt: new Date(baseDate.getTime() + 240000),
      });

      expect(() => delivery.validateNewEvent(entregadaEvent)).not.toThrow();
    });

    it('should reject transition from CREADA to EN_RUTA (skipping required states)', () => {
      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      const delivery = createDelivery({ events: [creadaEvent] });

      const enRutaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.EN_RUTA,
        eventOccurredAt: new Date(baseDate.getTime() + 60000),
      });

      expect(() => delivery.validateNewEvent(enRutaEvent)).toThrow(InvalidStateTransitionException);
    });

    it('should reject events after terminal state ENTREGADA', () => {
      const events = [
        createEvent({
          eventId: 'evt-1',
          status: DeliveryStatus.CREADA,
          eventOccurredAt: new Date(baseDate.getTime()),
        }),
        createEvent({
          eventId: 'evt-2',
          status: DeliveryStatus.ASIGNADA,
          eventOccurredAt: new Date(baseDate.getTime() + 60000),
        }),
        createEvent({
          eventId: 'evt-3',
          status: DeliveryStatus.RECOGIDA,
          eventOccurredAt: new Date(baseDate.getTime() + 120000),
        }),
        createEvent({
          eventId: 'evt-4',
          status: DeliveryStatus.EN_RUTA,
          eventOccurredAt: new Date(baseDate.getTime() + 180000),
        }),
        createEvent({
          eventId: 'evt-5',
          status: DeliveryStatus.ENTREGADA,
          eventOccurredAt: new Date(baseDate.getTime() + 240000),
        }),
      ];

      const delivery = createDelivery({
        currentStatus: DeliveryStatus.ENTREGADA,
        events,
      });

      const lateEvent = createEvent({
        eventId: 'evt-6',
        status: DeliveryStatus.FALLIDA,
        eventOccurredAt: new Date(baseDate.getTime() + 300000),
      });

      expect(() => delivery.validateNewEvent(lateEvent)).toThrow(TerminalStateException);
    });

    it('should reject events after terminal state FALLIDA', () => {
      const events = [
        createEvent({
          eventId: 'evt-1',
          status: DeliveryStatus.CREADA,
          eventOccurredAt: baseDate,
        }),
        createEvent({
          eventId: 'evt-2',
          status: DeliveryStatus.FALLIDA,
          eventOccurredAt: new Date(baseDate.getTime() + 60000),
        }),
      ];

      const delivery = createDelivery({
        currentStatus: DeliveryStatus.FALLIDA,
        events,
      });

      const lateEvent = createEvent({
        eventId: 'evt-3',
        status: DeliveryStatus.ASIGNADA,
        eventOccurredAt: new Date(baseDate.getTime() + 120000),
      });

      expect(() => delivery.validateNewEvent(lateEvent)).toThrow(TerminalStateException);
    });

    it('should allow FALLIDA from any non-terminal state', () => {
      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      const delivery = createDelivery({ events: [creadaEvent] });

      const fallidaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.FALLIDA,
        eventOccurredAt: new Date(baseDate.getTime() + 60000),
      });

      expect(() => delivery.validateNewEvent(fallidaEvent)).not.toThrow();
    });

    it('should handle out-of-order events correctly by sorting on eventOccurredAt', () => {
      const asignadaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.ASIGNADA,
        eventOccurredAt: new Date(baseDate.getTime() + 120000),
      });

      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });

      const delivery = createDelivery({ events: [creadaEvent, asignadaEvent] });

      const recogidaEvent = createEvent({
        eventId: 'evt-3',
        status: DeliveryStatus.RECOGIDA,
        eventOccurredAt: new Date(baseDate.getTime() + 180000),
      });

      expect(() => delivery.validateNewEvent(recogidaEvent)).not.toThrow();
    });

    it('should reject contradictory events at the same timestamp', () => {
      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      const delivery = createDelivery({ events: [creadaEvent] });

      const contradictoryEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.RECOGIDA,
        eventOccurredAt: new Date(baseDate.getTime() + 60000),
      });

      expect(() => delivery.validateNewEvent(contradictoryEvent)).toThrow(
        InvalidStateTransitionException,
      );
    });
  });

  describe('applyEvent', () => {
    it('should update currentStatus after applying event', () => {
      const delivery = createDelivery({ events: [] });
      const event = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });

      delivery.applyEvent(event);

      expect(delivery.currentStatus).toBe(DeliveryStatus.CREADA);
      expect(delivery.events).toHaveLength(1);
    });

    it('should recompute status based on latest event by business time', () => {
      const delivery = createDelivery({ events: [] });

      const asignadaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.ASIGNADA,
        eventOccurredAt: new Date(baseDate.getTime() + 60000),
      });
      delivery.applyEvent(asignadaEvent);

      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      delivery.applyEvent(creadaEvent);

      expect(delivery.currentStatus).toBe(DeliveryStatus.ASIGNADA);
    });
  });

  describe('isTerminal', () => {
    it('should return true for ENTREGADA', () => {
      const delivery = createDelivery({ currentStatus: DeliveryStatus.ENTREGADA });
      expect(delivery.isTerminal()).toBe(true);
    });

    it('should return true for FALLIDA', () => {
      const delivery = createDelivery({ currentStatus: DeliveryStatus.FALLIDA });
      expect(delivery.isTerminal()).toBe(true);
    });

    it('should return false for non-terminal states', () => {
      const delivery = createDelivery({ currentStatus: DeliveryStatus.EN_RUTA });
      expect(delivery.isTerminal()).toBe(false);
    });
  });

  describe('timestamp tiebreaker', () => {
    it('should use STATUS_ORDER as tiebreaker when timestamps are equal', () => {
      const delivery = createDelivery({ events: [] });

      const creadaEvent = createEvent({
        eventId: 'evt-1',
        status: DeliveryStatus.CREADA,
        eventOccurredAt: baseDate,
      });
      const asignadaEvent = createEvent({
        eventId: 'evt-2',
        status: DeliveryStatus.ASIGNADA,
        eventOccurredAt: baseDate, // same timestamp
      });

      delivery.applyEvent(creadaEvent);
      delivery.applyEvent(asignadaEvent);

      expect(delivery.currentStatus).toBe(DeliveryStatus.ASIGNADA);
    });
  });
});
