export interface MerchantRateProps {
  id: string;
  merchantId: string;
  baseAmount: number;
  perKmAmount: number;
  currency?: string;
  version?: number;
  validFrom: Date;
  validTo?: Date | null;
  createdAt?: Date;
}

export class MerchantRate {
  public readonly id: string;
  public readonly merchantId: string;
  public readonly baseAmount: number;
  public readonly perKmAmount: number;
  public readonly currency: string;
  public readonly version: number;
  public readonly validFrom: Date;
  public readonly validTo: Date | null;
  public readonly createdAt: Date;

  constructor(props: MerchantRateProps) {
    this.id = props.id;
    this.merchantId = props.merchantId;
    this.baseAmount = props.baseAmount;
    this.perKmAmount = props.perKmAmount;
    this.currency = props.currency ?? 'COP';
    this.version = props.version ?? 1;
    this.validFrom = props.validFrom;
    this.validTo = props.validTo ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  isValidAt(moment: Date): boolean {
    if (moment < this.validFrom) return false;
    if (this.validTo !== null && moment >= this.validTo) return false;
    return true;
  }
}
