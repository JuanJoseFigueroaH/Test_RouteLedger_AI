import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CourierRepositoryPort } from '@/application/ports/outbound';
import { Courier } from '@/domain/entities';

@Injectable()
export class PrismaCourierRepository implements CourierRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Courier | null> {
    const record = await this.prisma.courier.findUnique({ where: { id } });
    if (!record) return null;
    return new Courier({
      id: record.id,
      name: record.name,
      email: record.email,
      active: record.active,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  async findAll(): Promise<Courier[]> {
    const records = await this.prisma.courier.findMany({ where: { active: true } });
    return records.map(
      (r) =>
        new Courier({
          id: r.id,
          name: r.name,
          email: r.email,
          active: r.active,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        }),
    );
  }
}
