import Decimal from 'decimal.js';
import { Money } from '../money.vo';
import { DomainException } from '../../exceptions';

describe('Money Value Object', () => {
  it('should create a valid Money instance with Decimal amount', () => {
    const money = new Money(1000, 'COP');
    expect(money.amount).toBeInstanceOf(Decimal);
    expect(money.toNumber()).toBe(1000);
    expect(money.currency).toBe('COP');
  });

  it('should default currency to COP', () => {
    const money = new Money(500);
    expect(money.currency).toBe('COP');
  });

  it('should round to 2 decimal places with ROUND_HALF_UP', () => {
    const money = new Money(10.005, 'COP');
    expect(money.toNumber()).toBe(10.01);

    const money2 = new Money(10.004, 'COP');
    expect(money2.toNumber()).toBe(10);
  });

  it('should accept Decimal, number, and string inputs', () => {
    const fromNumber = new Money(100, 'COP');
    const fromString = new Money('100', 'COP');
    const fromDecimal = new Money(new Decimal(100), 'COP');
    expect(fromNumber.equals(fromString)).toBe(true);
    expect(fromNumber.equals(fromDecimal)).toBe(true);
  });

  it('should throw on negative amount', () => {
    expect(() => new Money(-1, 'COP')).toThrow(DomainException);
  });

  it('should throw on invalid currency code', () => {
    expect(() => new Money(100, 'ABCD')).toThrow(DomainException);
  });

  it('should add two Money values with same currency', () => {
    const a = new Money(1000, 'COP');
    const b = new Money(2000, 'COP');
    const result = a.add(b);
    expect(result.toNumber()).toBe(3000);
  });

  it('should subtract two Money values', () => {
    const a = new Money(3000, 'COP');
    const b = new Money(1000, 'COP');
    const result = a.subtract(b);
    expect(result.toNumber()).toBe(2000);
  });

  it('should multiply by a factor', () => {
    const money = new Money(1000, 'COP');
    const result = money.multiply(0.15);
    expect(result.toNumber()).toBe(150);
  });

  it('should throw when adding different currencies', () => {
    const a = new Money(1000, 'COP');
    const b = new Money(2000, 'USD');
    expect(() => a.add(b)).toThrow(DomainException);
  });

  it('should correctly identify zero', () => {
    expect(Money.zero().isZero()).toBe(true);
    expect(new Money(0).isZero()).toBe(true);
    expect(new Money(1).isZero()).toBe(false);
  });

  it('should format toString correctly', () => {
    const money = new Money(1234.5, 'USD');
    expect(money.toString()).toBe('1234.50 USD');
  });
});
