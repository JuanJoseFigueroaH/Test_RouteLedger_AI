import { TrackingNumber } from '../tracking-number.vo';
import { DomainException } from '../../exceptions';

describe('TrackingNumber Value Object', () => {
  it('should create a valid tracking number', () => {
    const tn = new TrackingNumber('TRK-001');
    expect(tn.toString()).toBe('TRK-001');
  });

  it('should trim and uppercase the value', () => {
    const tn = new TrackingNumber('  trk-001  ');
    expect(tn.toString()).toBe('TRK-001');
  });

  it('should throw on empty string', () => {
    expect(() => new TrackingNumber('')).toThrow(DomainException);
  });

  it('should throw on whitespace-only string', () => {
    expect(() => new TrackingNumber('   ')).toThrow(DomainException);
  });

  it('should throw on string exceeding 50 characters', () => {
    const longStr = 'A'.repeat(51);
    expect(() => new TrackingNumber(longStr)).toThrow(DomainException);
  });

  it('should compare equality correctly', () => {
    const tn1 = new TrackingNumber('TRK-001');
    const tn2 = new TrackingNumber('trk-001');
    expect(tn1.equals(tn2)).toBe(true);
  });
});
