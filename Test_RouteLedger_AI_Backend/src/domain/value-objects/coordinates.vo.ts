import Decimal from 'decimal.js';
import { DomainException } from '../exceptions';

export class Coordinates {
  public readonly latitude: number;
  public readonly longitude: number;

  constructor(latitude: number, longitude: number) {
    if (latitude < -90 || latitude > 90) {
      throw new DomainException(
        `Latitude must be between -90 and 90, got ${latitude}`,
        'INVALID_LATITUDE',
      );
    }
    if (longitude < -180 || longitude > 180) {
      throw new DomainException(
        `Longitude must be between -180 and 180, got ${longitude}`,
        'INVALID_LONGITUDE',
      );
    }
    this.latitude = latitude;
    this.longitude = longitude;
  }

  distanceTo(other: Coordinates): Decimal {
    const EARTH_RADIUS_KM = 6371;

    const lat1 = this.toRadians(this.latitude);
    const lat2 = this.toRadians(other.latitude);
    const deltaLat = this.toRadians(other.latitude - this.latitude);
    const deltaLng = this.toRadians(other.longitude - this.longitude);

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const distanceKm = EARTH_RADIUS_KM * c;

    return new Decimal(distanceKm).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
  }

  equals(other: Coordinates): boolean {
    return this.latitude === other.latitude && this.longitude === other.longitude;
  }

  toString(): string {
    return `(${this.latitude}, ${this.longitude})`;
  }

  private toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
}
