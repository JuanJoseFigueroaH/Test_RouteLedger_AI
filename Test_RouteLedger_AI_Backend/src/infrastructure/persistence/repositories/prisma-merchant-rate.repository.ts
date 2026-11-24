import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MerchantRateRepositoryPort } from '@/application/ports/outbound';
import { MerchantRate } from '@/domain/entities';

@Injectable()
export class PrismaMerchantRateRepository implements MerchantRateRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByMerchantIdValidAt(merchantId: string, moment: Date): Promise<MerchantRate | null> {
    const record = await this.prisma.merchantRate.findFirst({
      where: {
        merchantId,
        validFrom: { lte: moment },
        OR: [{ validTo: null }, { validTo: { gt: moment } }],
      },
      orderBy: { version: 'desc' },
    });

    return record ? this.toDomain(record) : null;
  }

  async findById(id: string): Promise<MerchantRate | null> {
    const record = await this.prisma.merchantRate.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  private toDomain(record: {
    id: string;
    merchantId: string;
    baseAmount: { toNumber(): number } | number;
    perKmAmount: { toNumber(): number } | number;
    currency: string;
    version: number;
    validFrom: Date;
    validTo: Date | null;
    createdAt: Date;
  }): MerchantRate {
    return new MerchantRate({
      id: record.id,
      merchantId: record.merchantId,
      baseAmount:
        typeof record.baseAmount === 'number' ? record.baseAmount : record.baseAmount.toNumber(),
      perKmAmount:
        typeof record.perKmAmount === 'number' ? record.perKmAmount : record.perKmAmount.toNumber(),
      currency: record.currency,
      version: record.version,
      validFrom: record.validFrom,
      validTo: record.validTo,
      createdAt: record.createdAt,
    });
  }
}
