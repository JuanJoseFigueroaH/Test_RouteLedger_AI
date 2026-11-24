import Decimal from 'decimal.js';
import { Coordinates } from '../coordinates.vo';
import { DomainException } from '../../exceptions';

describe('Coordinates Value Object', () => {
  describe('validation', () => {
    it('should create valid coordinates', () => {
      const coords = new Coordinates(4.711, -74.0721);
      expect(coords.latitude).toBe(4.711);
      expect(coords.longitude).toBe(-74.0721);
    });

    it('should accept boundary values', () => {
      expect(() => new Coordinates(90, 180)).not.toThrow();
      expect(() => new Coordinates(-90, -180)).not.toThrow();
      expect(() => new Coordinates(0, 0)).not.toThrow();
    });

    it('should reject latitude > 90', () => {
      expect(() => new Coordinates(90.1, 0)).toThrow(DomainException);
    });

    it('should reject latitude < -90', () => {
      expect(() => new Coordinates(-90.1, 0)).toThrow(DomainException);
    });

    it('should reject longitude > 180', () => {
      expect(() => new Coordinates(0, 180.1)).toThrow(DomainException);
    });

    it('should reject longitude < -180', () => {
      expect(() => new Coordinates(0, -180.1)).toThrow(DomainException);
    });
  });

  describe('Haversine distance', () => {
    it('should return zero for same coordinates', () => {
      const a = new Coordinates(4.711, -74.0721);
      const b = new Coordinates(4.711, -74.0721);
      expect(a.distanceTo(b).toNumber()).toBe(0);
    });

    it('should be symmetric (a→b == b→a)', () => {
      const bogota = new Coordinates(4.711, -74.0721);
      const medellin = new Coordinates(6.2442, -75.5812);
      expect(bogota.distanceTo(medellin).toNumber()).toBe(medellin.distanceTo(bogota).toNumber());
    });

    it('should compute approximate Bogotá–Medellín distance (~256 km geodesic)', () => {
      const bogota = new Coordinates(4.711, -74.0721);
      const medellin = new Coordinates(6.2442, -75.5812);
      const distance = bogota.distanceTo(medellin).toNumber();
      expect(distance).toBeGreaterThan(200);
      expect(distance).toBeLessThan(300);
    });

    it('should return Decimal type', () => {
      const a = new Coordinates(0, 0);
      const b = new Coordinates(1, 1);
      expect(a.distanceTo(b)).toBeInstanceOf(Decimal);
    });

    it('should round to 3 decimal places', () => {
      const a = new Coordinates(0, 0);
      const b = new Coordinates(1, 1);
      const distance = a.distanceTo(b);
      const str = distance.toFixed(3);
      expect(distance.toNumber()).toBe(parseFloat(str));
    });

    it('should compute antipodal distance (~20015 km half earth circumference)', () => {
      const north = new Coordinates(0, 0);
      const south = new Coordinates(0, 180);
      const distance = north.distanceTo(south).toNumber();
      expect(distance).toBeGreaterThan(20000);
      expect(distance).toBeLessThan(20100);
    });
  });
});
