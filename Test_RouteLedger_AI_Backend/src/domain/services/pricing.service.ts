import Decimal from 'decimal.js';
import { Money } from '../value-objects/money.vo';
import { Coordinates } from '../value-objects/coordinates.vo';
import { MerchantRate } from '../entities/merchant-rate.entity';
import { DeliveryStatus } from '../enums';
import { DomainException } from '../exceptions';

export interface PricingInput {
  terminalStatus: DeliveryStatus;
  terminalEventOccurredAt: Date;
  merchantTimezone: string;
  rate: MerchantRate;
  pickupCoordinates: Coordinates;
  deliveryCoordinates: Coordinates;
}

export interface PricingResult {
  baseAmount: Money;
  distanceKm: Decimal;
  perKmAmount: Money;
  distanceCost: Money;
  subtotal: Money;
  nightSurchargeApplied: boolean;
  nightSurchargePercent: Decimal;
  nightSurchargeAmount: Money;
  total: Money;
}

const NOCTURNAL_SURCHARGE_PERCENT = new Decimal('0.15');

const FAILED_DELIVERY_BASE_PERCENT = new Decimal('0.40');

export class PricingService {
  calculate(input: PricingInput): PricingResult {
    const { terminalStatus, rate } = input;

    if (terminalStatus === DeliveryStatus.FALLIDA) {
      return this.calculateFailed(rate);
    }

    if (terminalStatus === DeliveryStatus.ENTREGADA) {
      return this.calculateCompleted(input);
    }

    throw new DomainException(
      `Cannot calculate cost for non-terminal status '${terminalStatus}'`,
      'NON_TERMINAL_STATUS',
    );
  }

  private calculateCompleted(input: PricingInput): PricingResult {
    const {
      rate,
      pickupCoordinates,
      deliveryCoordinates,
      terminalEventOccurredAt,
      merchantTimezone,
    } = input;
    const currency = rate.currency;

    const baseAmount = new Money(rate.baseAmount, currency);
    const perKmAmount = new Money(rate.perKmAmount, currency);
    const distanceKm = pickupCoordinates.distanceTo(deliveryCoordinates);
    const distanceCost = perKmAmount.multiply(distanceKm);
    const subtotal = baseAmount.add(distanceCost);

    const isNight = this.isNocturnalHour(terminalEventOccurredAt, merchantTimezone);
    const nightSurchargeAmount = isNight
      ? subtotal.multiply(NOCTURNAL_SURCHARGE_PERCENT)
      : Money.zero(currency);

    const total = subtotal.add(nightSurchargeAmount);

    return {
      baseAmount,
      distanceKm,
      perKmAmount,
      distanceCost,
      subtotal,
      nightSurchargeApplied: isNight,
      nightSurchargePercent: isNight ? NOCTURNAL_SURCHARGE_PERCENT : new Decimal(0),
      nightSurchargeAmount,
      total,
    };
  }

  private calculateFailed(rate: MerchantRate): PricingResult {
    const currency = rate.currency;
    const baseAmount = new Money(rate.baseAmount, currency);
    const failedAmount = baseAmount.multiply(FAILED_DELIVERY_BASE_PERCENT);

    return {
      baseAmount: failedAmount,
      distanceKm: new Decimal(0),
      perKmAmount: Money.zero(currency),
      distanceCost: Money.zero(currency),
      subtotal: failedAmount,
      nightSurchargeApplied: false,
      nightSurchargePercent: new Decimal(0),
      nightSurchargeAmount: Money.zero(currency),
      total: failedAmount,
    };
  }

  isNocturnalHour(utcDate: Date, timezone: string): boolean {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hour12: false,
    });

    const localHour = parseInt(formatter.format(utcDate), 10);
    return localHour >= 20 || localHour < 6;
  }
}
