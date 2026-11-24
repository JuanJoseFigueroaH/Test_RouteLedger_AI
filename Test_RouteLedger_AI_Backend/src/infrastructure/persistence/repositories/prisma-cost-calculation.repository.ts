import { Injectable } from '@nestjs/common';
import { DeliveryStatus as PrismaDeliveryStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CostCalculationRepositoryPort } from '@/application/ports/outbound';
import { CostCalculation } from '@/domain/entities';
import { DeliveryStatus } from '@/domain/enums';

@Injectable()
export class PrismaCostCalculationRepository implements CostCalculationRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByDeliveryId(deliveryId: string): Promise<CostCalculation | null> {
    const record = await this.prisma.costCalculation.findUnique({
      where: { deliveryId },
    });
    return record ? this.toDomain(record) : null;
  }

  async save(calc: CostCalculation): Promise<CostCalculation> {
    const record = await this.prisma.costCalculation.upsert({
      where: { deliveryId: calc.deliveryId },
      create: {
        id: calc.id,
        deliveryId: calc.deliveryId,
        merchantRateId: calc.merchantRateId,
        rateVersion: calc.rateVersion,
        terminalStatus: calc.terminalStatus as unknown as PrismaDeliveryStatus,
        terminalEventOccurredAt: calc.terminalEventOccurredAt,
        baseAmount: calc.baseAmount,
        distanceKm: calc.distanceKm,
        perKmAmount: calc.perKmAmount,
        distanceCost: calc.distanceCost,
        subtotal: calc.subtotal,
        nightSurchargeApplied: calc.nightSurchargeApplied,
        nightSurchargePercent: calc.nightSurchargePercent,
        nightSurchargeAmount: calc.nightSurchargeAmount,
        totalCost: calc.totalCost,
        currency: calc.currency,
      },
      update: {
        merchantRateId: calc.merchantRateId,
        rateVersion: calc.rateVersion,
        terminalStatus: calc.terminalStatus as unknown as PrismaDeliveryStatus,
        terminalEventOccurredAt: calc.terminalEventOccurredAt,
        baseAmount: calc.baseAmount,
        distanceKm: calc.distanceKm,
        perKmAmount: calc.perKmAmount,
        distanceCost: calc.distanceCost,
        subtotal: calc.subtotal,
        nightSurchargeApplied: calc.nightSurchargeApplied,
        nightSurchargePercent: calc.nightSurchargePercent,
        nightSurchargeAmount: calc.nightSurchargeAmount,
        totalCost: calc.totalCost,
        currency: calc.currency,
      },
    });
    return this.toDomain(record);
  }

  private toDomain(record: {
    id: string;
    deliveryId: string;
    merchantRateId: string;
    rateVersion: number;
    terminalStatus: string;
    terminalEventOccurredAt: Date;
    baseAmount: { toNumber(): number } | number;
    distanceKm: { toNumber(): number } | number;
    perKmAmount: { toNumber(): number } | number;
    distanceCost: { toNumber(): number } | number;
    subtotal: { toNumber(): number } | number;
    nightSurchargeApplied: boolean;
    nightSurchargePercent: { toNumber(): number } | number;
    nightSurchargeAmount: { toNumber(): number } | number;
    totalCost: { toNumber(): number } | number;
    currency: string;
    createdAt: Date;
  }): CostCalculation {
    const toNum = (v: { toNumber(): number } | number): number =>
      typeof v === 'number' ? v : v.toNumber();

    return new CostCalculation({
      id: record.id,
      deliveryId: record.deliveryId,
      merchantRateId: record.merchantRateId,
      rateVersion: record.rateVersion,
      terminalStatus: record.terminalStatus as DeliveryStatus,
      terminalEventOccurredAt: record.terminalEventOccurredAt,
      baseAmount: toNum(record.baseAmount),
      distanceKm: toNum(record.distanceKm),
      perKmAmount: toNum(record.perKmAmount),
      distanceCost: toNum(record.distanceCost),
      subtotal: toNum(record.subtotal),
      nightSurchargeApplied: record.nightSurchargeApplied,
      nightSurchargePercent: toNum(record.nightSurchargePercent),
      nightSurchargeAmount: toNum(record.nightSurchargeAmount),
      totalCost: toNum(record.totalCost),
      currency: record.currency,
      createdAt: record.createdAt,
    });
  }
}
