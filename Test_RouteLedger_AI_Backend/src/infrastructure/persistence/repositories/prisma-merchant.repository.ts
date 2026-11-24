import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MerchantRepositoryPort } from '@/application/ports/outbound';
import { Merchant } from '@/domain/entities';

@Injectable()
export class PrismaMerchantRepository implements MerchantRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Merchant | null> {
    const record = await this.prisma.merchant.findUnique({ where: { id } });
    if (!record) return null;
    return new Merchant({
      id: record.id,
      name: record.name,
      email: record.email,
      timezone: record.timezone,
      active: record.active,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  async findAll(): Promise<Merchant[]> {
    const records = await this.prisma.merchant.findMany({ where: { active: true } });
    return records.map(
      (r) =>
        new Merchant({
          id: r.id,
          name: r.name,
          email: r.email,
          timezone: r.timezone,
          active: r.active,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        }),
    );
  }
}
