import { DeliveryStatus, TERMINAL_STATUSES, VALID_TRANSITIONS, STATUS_ORDER } from '../enums';
import {
  InvalidStateTransitionException,
  TerminalStateException,
  ContradictoryEventException,
} from '../exceptions';
import { DeliveryEvent } from './delivery-event.entity';

export interface DeliveryProps {
  id: string;
  trackingNumber: string;
  merchantId: string;
  courierId?: string | null;
  currentStatus: DeliveryStatus;
  pickupLat?: number | null;
  pickupLng?: number | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  totalCost?: number;
  currency?: string;
  metadata?: Record<string, unknown> | null;
  events?: DeliveryEvent[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class Delivery {
  public readonly id: string;
  public readonly trackingNumber: string;
  public readonly merchantId: string;
  public courierId: string | null;
  public currentStatus: DeliveryStatus;
  public pickupLat: number | null;
  public pickupLng: number | null;
  public deliveryLat: number | null;
  public deliveryLng: number | null;
  public totalCost: number;
  public currency: string;
  public metadata: Record<string, unknown> | null;
  public events: DeliveryEvent[];
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: DeliveryProps) {
    this.id = props.id;
    this.trackingNumber = props.trackingNumber;
    this.merchantId = props.merchantId;
    this.courierId = props.courierId ?? null;
    this.currentStatus = props.currentStatus;
    this.pickupLat = props.pickupLat ?? null;
    this.pickupLng = props.pickupLng ?? null;
    this.deliveryLat = props.deliveryLat ?? null;
    this.deliveryLng = props.deliveryLng ?? null;
    this.totalCost = props.totalCost ?? 0;
    this.currency = props.currency ?? 'COP';
    this.metadata = props.metadata ?? null;
    this.events = props.events ?? [];
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }

  hasCoordinates(): boolean {
    return (
      this.pickupLat !== null &&
      this.pickupLng !== null &&
      this.deliveryLat !== null &&
      this.deliveryLng !== null
    );
  }

  validateNewEvent(newEvent: DeliveryEvent): void {
    const sortedEvents = this.getSortedEventsWithNew(newEvent);
    const newEventIndex = sortedEvents.findIndex((e) => e.eventId === newEvent.eventId);

    for (let i = 0; i < sortedEvents.length; i++) {
      const current = sortedEvents[i];

      if (i === 0) {
        if (current.status !== DeliveryStatus.CREADA) {
          if (current.eventId === newEvent.eventId) {
            throw new InvalidStateTransitionException('(initial)', current.status);
          }
        }
        continue;
      }

      const previousStatus = sortedEvents[i - 1].status;

      if (TERMINAL_STATUSES.has(previousStatus)) {
        if (newEventIndex >= i) {
          throw new TerminalStateException(previousStatus);
        }
      }

      if (current.eventId !== newEvent.eventId) {
        continue;
      }

      if (TERMINAL_STATUSES.has(previousStatus)) {
        throw new TerminalStateException(previousStatus);
      }

      const allowedTransitions = VALID_TRANSITIONS.get(previousStatus);
      if (!allowedTransitions || !allowedTransitions.has(current.status)) {
        const prevEvent = sortedEvents[i - 1];
        if (prevEvent.eventOccurredAt.getTime() === current.eventOccurredAt.getTime()) {
          throw new ContradictoryEventException(
            `Contradictory event: cannot transition from '${previousStatus}' to '${current.status}' ` +
              `at the same timestamp ${current.eventOccurredAt.toISOString()}`,
          );
        }
        throw new InvalidStateTransitionException(previousStatus, current.status);
      }
    }
  }

  applyEvent(event: DeliveryEvent): void {
    this.events.push(event);
    this.recomputeCurrentStatus();
    this.updatedAt = new Date();
  }

  recomputeCurrentStatus(): void {
    if (this.events.length === 0) {
      this.currentStatus = DeliveryStatus.CREADA;
      return;
    }

    const sorted = [...this.events].sort((a, b) => {
      const timeDiff = a.eventOccurredAt.getTime() - b.eventOccurredAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      const orderA = STATUS_ORDER.get(a.status) ?? 999;
      const orderB = STATUS_ORDER.get(b.status) ?? 999;
      return orderA - orderB;
    });

    this.currentStatus = sorted[sorted.length - 1].status;
  }

  isTerminal(): boolean {
    return TERMINAL_STATUSES.has(this.currentStatus);
  }

  private getSortedEventsWithNew(newEvent: DeliveryEvent): DeliveryEvent[] {
    const allEvents = [...this.events, newEvent];
    return allEvents.sort((a, b) => {
      const timeDiff = a.eventOccurredAt.getTime() - b.eventOccurredAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      const orderA = STATUS_ORDER.get(a.status) ?? 999;
      const orderB = STATUS_ORDER.get(b.status) ?? 999;
      return orderA - orderB;
    });
  }
}
