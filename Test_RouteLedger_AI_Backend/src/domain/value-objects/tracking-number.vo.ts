import { DomainException } from '../exceptions';

export class TrackingNumber {
  private readonly value: string;

  constructor(value: string) {
    if (!value || value.trim().length === 0) {
      throw new DomainException('Tracking number cannot be empty', 'INVALID_TRACKING_NUMBER');
    }
    if (value.length > 50) {
      throw new DomainException(
        'Tracking number cannot exceed 50 characters',
        'INVALID_TRACKING_NUMBER',
      );
    }
    this.value = value.trim().toUpperCase();
  }

  toString(): string {
    return this.value;
  }

  equals(other: TrackingNumber): boolean {
    return this.value === other.value;
  }
}
