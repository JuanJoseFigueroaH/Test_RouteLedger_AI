import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ReportQueryPort,
  MerchantReportData,
  CourierStatusData,
} from '@/application/ports/outbound';

@Injectable()
export class PrismaReportQueryRepository implements ReportQueryPort {
  constructor(private readonly prisma: PrismaService) {}

  async getMerchantReport(merchantId: string, from: Date, to: Date): Promise<MerchantReportData> {
    const [statusCounts, costAggregation] = await Promise.all([
      this.prisma.costCalculation.groupBy({
        by: ['terminalStatus'],
        where: {
          delivery: { merchantId },
          terminalEventOccurredAt: { gte: from, lte: to },
        },
        _count: { id: true },
      }),
      this.prisma.costCalculation.aggregate({
        where: {
          delivery: { merchantId },
          terminalEventOccurredAt: { gte: from, lte: to },
        },
        _sum: {
          totalCost: true,
          baseAmount: true,
          distanceCost: true,
          nightSurchargeAmount: true,
        },
      }),
    ]);

    const completedCount =
      statusCounts.find((s) => s.terminalStatus === 'ENTREGADA')?._count.id ?? 0;
    const failedCount = statusCounts.find((s) => s.terminalStatus === 'FALLIDA')?._count.id ?? 0;

    return {
      completedCount,
      failedCount,
      totalCost: costAggregation._sum.totalCost?.toNumber() ?? 0,
      costBreakdown: {
        totalBaseAmount: costAggregation._sum.baseAmount?.toNumber() ?? 0,
        totalDistanceCost: costAggregation._sum.distanceCost?.toNumber() ?? 0,
        totalNightSurcharge: costAggregation._sum.nightSurchargeAmount?.toNumber() ?? 0,
      },
      currency: 'COP',
    };
  }

  async getCourierStatus(courierId: string, from: Date, to: Date): Promise<CourierStatusData> {
    const statusCounts = await this.prisma.delivery.groupBy({
      by: ['currentStatus'],
      where: {
        courierId,
        updatedAt: { gte: from, lte: to },
      },
      _count: { id: true },
    });

    const counts = statusCounts.map((s) => ({
      status: s.currentStatus,
      count: s._count.id,
    }));

    const totalDeliveries = counts.reduce((sum, c) => sum + c.count, 0);

    return { statusCounts: counts, totalDeliveries };
  }
}
