import Decimal from 'decimal.js';
import { PricingService, PricingInput } from '../pricing.service';
import { Money } from '../../value-objects/money.vo';
import { Coordinates } from '../../value-objects/coordinates.vo';
import { MerchantRate } from '../../entities/merchant-rate.entity';
import { DeliveryStatus } from '../../enums';

describe('PricingService', () => {
  let service: PricingService;

  const bogota = new Coordinates(4.711, -74.0721);
  const nearby = new Coordinates(4.721, -74.0621);

  const baseRate = new MerchantRate({
    id: 'rate-001',
    merchantId: 'merchant-001',
    baseAmount: 5000,
    perKmAmount: 1200,
    currency: 'COP',
    version: 1,
    validFrom: new Date('2024-01-01T00:00:00Z'),
  });

  beforeEach(() => {
    service = new PricingService();
  });

  function makeInput(overrides: Partial<PricingInput> = {}): PricingInput {
    return {
      terminalStatus: overrides.terminalStatus ?? DeliveryStatus.ENTREGADA,
      terminalEventOccurredAt:
        overrides.terminalEventOccurredAt ?? new Date('2024-06-15T14:00:00Z'),
      merchantTimezone: overrides.merchantTimezone ?? 'America/Bogota',
      rate: overrides.rate ?? baseRate,
      pickupCoordinates: overrides.pickupCoordinates ?? bogota,
      deliveryCoordinates: overrides.deliveryCoordinates ?? nearby,
    };
  }

  describe('completed delivery (ENTREGADA)', () => {
    it('should calculate base + distance cost', () => {
      const result = service.calculate(makeInput());

      expect(result.baseAmount.toNumber()).toBe(5000);
      expect(result.distanceKm.greaterThan(0)).toBe(true);
      expect(result.distanceCost.toNumber()).toBeGreaterThan(0);
      expect(result.subtotal.toNumber()).toBeGreaterThan(5000);
      expect(result.nightSurchargeApplied).toBe(false);
      expect(result.nightSurchargeAmount.toNumber()).toBe(0);
      expect(result.total.equals(result.subtotal)).toBe(true);
    });

    it('should use Decimal.js for all monetary calculations (no floating point drift)', () => {
      const rate = new MerchantRate({
        id: 'rate-precise',
        merchantId: 'merchant-001',
        baseAmount: 0.1,
        perKmAmount: 0.2,
        currency: 'COP',
        version: 1,
        validFrom: new Date('2024-01-01T00:00:00Z'),
      });

      const result = service.calculate(makeInput({ rate }));

      expect(result.baseAmount.amount).toBeInstanceOf(Decimal);
      expect(result.total.amount).toBeInstanceOf(Decimal);
    });

    it('should compute zero distance cost for same coordinates', () => {
      const result = service.calculate(
        makeInput({
          pickupCoordinates: bogota,
          deliveryCoordinates: bogota,
        }),
      );

      expect(result.distanceKm.toNumber()).toBe(0);
      expect(result.distanceCost.toNumber()).toBe(0);
      expect(result.total.toNumber()).toBe(5000);
    });
  });

  describe('nocturnal surcharge', () => {
    it.each([
      ['20:00 local (01:00 UTC) = night', '2024-06-15T01:00:00Z', true],
      ['23:59 local (04:59 UTC) = night', '2024-06-15T04:59:00Z', true],
      ['00:00 local (05:00 UTC) = night', '2024-06-15T05:00:00Z', true],
      ['05:59 local (10:59 UTC) = night', '2024-06-15T10:59:00Z', true],
      ['06:00 local (11:00 UTC) = day', '2024-06-15T11:00:00Z', false],
      ['12:00 local (17:00 UTC) = day', '2024-06-15T17:00:00Z', false],
      ['19:59 local (00:59 UTC) = day', '2024-06-16T00:59:00Z', false],
    ])('%s', (_desc, utcTime, expectedNight) => {
      const result = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date(utcTime),
        }),
      );

      expect(result.nightSurchargeApplied).toBe(expectedNight);
    });

    it('should apply 15% surcharge on subtotal during night hours', () => {
      const result = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date('2024-06-15T03:00:00Z'),
        }),
      );

      expect(result.nightSurchargeApplied).toBe(true);
      expect(result.nightSurchargePercent.toNumber()).toBe(0.15);

      const expectedSurcharge = result.subtotal.multiply(0.15);
      expect(result.nightSurchargeAmount.toNumber()).toBe(expectedSurcharge.toNumber());
      expect(result.total.toNumber()).toBe(result.subtotal.add(expectedSurcharge).toNumber());
    });

    it('should NOT apply surcharge at exactly 06:00 local (boundary)', () => {
      const result = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date('2024-06-15T11:00:00Z'),
        }),
      );
      expect(result.nightSurchargeApplied).toBe(false);
    });

    it('should apply surcharge at exactly 20:00 local (boundary)', () => {
      const result = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date('2024-06-16T01:00:00Z'),
        }),
      );
      expect(result.nightSurchargeApplied).toBe(true);
    });

    it('should use merchant timezone (not UTC) for surcharge calculation', () => {
      const resultBogota = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date('2024-06-15T20:00:00Z'),
          merchantTimezone: 'America/Bogota',
        }),
      );
      expect(resultBogota.nightSurchargeApplied).toBe(false);

      const resultMadrid = service.calculate(
        makeInput({
          terminalEventOccurredAt: new Date('2024-06-15T20:00:00Z'),
          merchantTimezone: 'Europe/Madrid',
        }),
      );
      expect(resultMadrid.nightSurchargeApplied).toBe(true);
    });
  });

  describe('failed delivery (FALLIDA)', () => {
    it('should charge 40% of base amount only', () => {
      const result = service.calculate(
        makeInput({
          terminalStatus: DeliveryStatus.FALLIDA,
        }),
      );

      const expectedAmount = new Money(5000, 'COP').multiply(0.4);
      expect(result.total.toNumber()).toBe(expectedAmount.toNumber());
      expect(result.total.toNumber()).toBe(2000);
    });

    it('should NOT apply distance cost for failed delivery', () => {
      const result = service.calculate(
        makeInput({
          terminalStatus: DeliveryStatus.FALLIDA,
        }),
      );

      expect(result.distanceKm.toNumber()).toBe(0);
      expect(result.distanceCost.toNumber()).toBe(0);
    });

    it('should NOT apply nocturnal surcharge for failed delivery', () => {
      const result = service.calculate(
        makeInput({
          terminalStatus: DeliveryStatus.FALLIDA,
          terminalEventOccurredAt: new Date('2024-06-15T03:00:00Z'), // 22:00 Bogota
        }),
      );

      expect(result.nightSurchargeApplied).toBe(false);
      expect(result.nightSurchargeAmount.toNumber()).toBe(0);
    });
  });

  describe('non-terminal states', () => {
    it.each([
      DeliveryStatus.CREADA,
      DeliveryStatus.ASIGNADA,
      DeliveryStatus.RECOGIDA,
      DeliveryStatus.EN_RUTA,
    ])('should throw for non-terminal status %s', (status) => {
      expect(() => service.calculate(makeInput({ terminalStatus: status }))).toThrow(
        'Cannot calculate cost for non-terminal status',
      );
    });
  });

  describe('idempotency and ordering', () => {
    it('should produce identical results for the same input regardless of call count', () => {
      const input = makeInput();
      const result1 = service.calculate(input);
      const result2 = service.calculate(input);

      expect(result1.total.toNumber()).toBe(result2.total.toNumber());
      expect(result1.distanceKm.toNumber()).toBe(result2.distanceKm.toNumber());
      expect(result1.nightSurchargeApplied).toBe(result2.nightSurchargeApplied);
    });

    it('should produce same cost regardless of event order (cost depends on terminal event + rate)', () => {
      const input1 = makeInput({
        pickupCoordinates: bogota,
        deliveryCoordinates: nearby,
      });
      const input2 = makeInput({
        pickupCoordinates: nearby,
        deliveryCoordinates: bogota,
      });

      const result1 = service.calculate(input1);
      const result2 = service.calculate(input2);

      expect(result1.total.toNumber()).toBe(result2.total.toNumber());
      expect(result1.distanceKm.toNumber()).toBe(result2.distanceKm.toNumber());
    });
  });

  describe('isNocturnalHour', () => {
    it.each([
      ['America/Bogota', '2024-06-15T01:00:00Z', true], // 20:00 local
      ['America/Bogota', '2024-06-15T11:00:00Z', false], // 06:00 local
      ['America/Bogota', '2024-06-15T17:00:00Z', false], // 12:00 local
      ['UTC', '2024-06-15T20:00:00Z', true], // 20:00 UTC
      ['UTC', '2024-06-15T05:59:00Z', true], // 05:59 UTC
      ['UTC', '2024-06-15T06:00:00Z', false], // 06:00 UTC
      ['Asia/Tokyo', '2024-06-15T11:00:00Z', true], // 20:00 JST (UTC+9)
      ['Asia/Tokyo', '2024-06-14T21:00:00Z', false], // 06:00 JST → hour=6, NOT night
    ])('timezone=%s, utc=%s → night=%s', (tz, utc, expected) => {
      const result = service.isNocturnalHour(new Date(utc), tz);
      expect(result).toBe(expected);
    });
  });
});
