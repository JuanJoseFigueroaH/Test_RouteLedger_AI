export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'DomainException';
  }
}

export class InvalidStateTransitionException extends DomainException {
  constructor(currentStatus: string, attemptedStatus: string) {
    super(
      `Invalid state transition from '${currentStatus}' to '${attemptedStatus}'`,
      'INVALID_STATE_TRANSITION',
    );
    this.name = 'InvalidStateTransitionException';
  }
}

export class TerminalStateException extends DomainException {
  constructor(currentStatus: string) {
    super(
      `Delivery is in terminal state '${currentStatus}'. No further transitions allowed`,
      'TERMINAL_STATE',
    );
    this.name = 'TerminalStateException';
  }
}

export class DuplicateEventException extends DomainException {
  constructor(eventId: string) {
    super(`Event with ID '${eventId}' has already been processed`, 'DUPLICATE_EVENT');
    this.name = 'DuplicateEventException';
  }
}

export class OutOfOrderEventException extends DomainException {
  constructor(message: string) {
    super(message, 'OUT_OF_ORDER_EVENT');
    this.name = 'OutOfOrderEventException';
  }
}

export class EntityNotFoundException extends DomainException {
  constructor(entity: string, identifier: string) {
    super(`${entity} with identifier '${identifier}' not found`, 'ENTITY_NOT_FOUND');
    this.name = 'EntityNotFoundException';
  }
}

export class ContradictoryEventException extends DomainException {
  constructor(message: string) {
    super(message, 'CONTRADICTORY_EVENT');
    this.name = 'ContradictoryEventException';
  }
}
