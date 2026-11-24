import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeliverySearchPort, DeliverySearchResult } from '@/application/ports/outbound';

@Injectable()
export class PrismaDeliverySearchRepository implements DeliverySearchPort {
  constructor(private readonly prisma: PrismaService) {}

  async search(searchTerm: string, skip: number, limit: number): Promise<DeliverySearchResult> {
    const where = {
      OR: [
        { trackingNumber: { contains: searchTerm, mode: 'insensitive' as const } },
        { merchant: { name: { contains: searchTerm, mode: 'insensitive' as const } } },
        { courier: { name: { contains: searchTerm, mode: 'insensitive' as const } } },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        include: {
          merchant: { select: { name: true } },
          courier: { select: { name: true } },
        },
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.delivery.count({ where }),
    ]);

    return {
      items: items.map((d) => ({
        id: d.id,
        trackingNumber: d.trackingNumber,
        currentStatus: d.currentStatus,
        merchantId: d.merchantId,
        merchantName: d.merchant.name,
        courierName: d.courier?.name ?? null,
        totalCost: typeof d.totalCost === 'number' ? d.totalCost : d.totalCost.toNumber(),
        currency: d.currency,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      })),
      total,
      page: Math.floor(skip / limit) + 1,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
