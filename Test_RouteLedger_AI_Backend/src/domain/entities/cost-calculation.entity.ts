import { DeliveryStatus } from '../enums';

export interface CostCalculationProps {
  id: string;
  deliveryId: string;
  merchantRateId: string;
  rateVersion: number;
  terminalStatus: DeliveryStatus;
  terminalEventOccurredAt: Date;
  baseAmount: number;
  distanceKm: number;
  perKmAmount: number;
  distanceCost: number;
  subtotal: number;
  nightSurchargeApplied: boolean;
  nightSurchargePercent: number;
  nightSurchargeAmount: number;
  totalCost: number;
  currency: string;
  createdAt?: Date;
}

export class CostCalculation {
  public readonly id: string;
  public readonly deliveryId: string;
  public readonly merchantRateId: string;
  public readonly rateVersion: number;
  public readonly terminalStatus: DeliveryStatus;
  public readonly terminalEventOccurredAt: Date;
  public readonly baseAmount: number;
  public readonly distanceKm: number;
  public readonly perKmAmount: number;
  public readonly distanceCost: number;
  public readonly subtotal: number;
  public readonly nightSurchargeApplied: boolean;
  public readonly nightSurchargePercent: number;
  public readonly nightSurchargeAmount: number;
  public readonly totalCost: number;
  public readonly currency: string;
  public readonly createdAt: Date;

  constructor(props: CostCalculationProps) {
    this.id = props.id;
    this.deliveryId = props.deliveryId;
    this.merchantRateId = props.merchantRateId;
    this.rateVersion = props.rateVersion;
    this.terminalStatus = props.terminalStatus;
    this.terminalEventOccurredAt = props.terminalEventOccurredAt;
    this.baseAmount = props.baseAmount;
    this.distanceKm = props.distanceKm;
    this.perKmAmount = props.perKmAmount;
    this.distanceCost = props.distanceCost;
    this.subtotal = props.subtotal;
    this.nightSurchargeApplied = props.nightSurchargeApplied;
    this.nightSurchargePercent = props.nightSurchargePercent;
    this.nightSurchargeAmount = props.nightSurchargeAmount;
    this.totalCost = props.totalCost;
    this.currency = props.currency;
    this.createdAt = props.createdAt ?? new Date();
  }
}
