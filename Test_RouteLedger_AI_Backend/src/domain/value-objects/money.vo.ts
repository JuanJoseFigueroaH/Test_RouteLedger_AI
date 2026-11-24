import Decimal from 'decimal.js';
import { DomainException } from '../exceptions';

export class Money {
  public readonly amount: Decimal;
  public readonly currency: string;

  constructor(amount: Decimal | number | string, currency: string = 'COP') {
    this.amount = new Decimal(amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    if (this.amount.isNegative()) {
      throw new DomainException('Amount cannot be negative', 'INVALID_AMOUNT');
    }
    if (!currency || currency.length !== 3) {
      throw new DomainException('Currency must be a 3-letter ISO code', 'INVALID_CURRENCY');
    }
    this.currency = currency;
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount.plus(other.amount), this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount.minus(other.amount), this.currency);
  }

  multiply(factor: Decimal | number | string): Money {
    return new Money(this.amount.times(new Decimal(factor)), this.currency);
  }

  toNumber(): number {
    return this.amount.toNumber();
  }

  toString(): string {
    return `${this.amount.toFixed(2)} ${this.currency}`;
  }

  equals(other: Money): boolean {
    return this.amount.equals(other.amount) && this.currency === other.currency;
  }

  isZero(): boolean {
    return this.amount.isZero();
  }

  static zero(currency: string = 'COP'): Money {
    return new Money(0, currency);
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new DomainException(
        'Cannot operate on amounts with different currencies',
        'CURRENCY_MISMATCH',
      );
    }
  }
}
