import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  UserRepositoryPort,
  UserWithPermissions,
} from '@/application/ports/outbound/user.repository.port';

@Injectable()
export class PrismaUserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<UserWithPermissions | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        merchantPermissions: { include: { merchant: { select: { id: true, name: true } } } },
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      password: user.password,
      role: user.role,
      active: user.active,
      merchantIds: user.merchantPermissions.map((p) => p.merchantId),
      merchants: user.merchantPermissions.map((p) => ({
        id: p.merchant.id,
        name: p.merchant.name,
      })),
    };
  }

  async findById(id: string): Promise<UserWithPermissions | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        merchantPermissions: { include: { merchant: { select: { id: true, name: true } } } },
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      password: user.password,
      role: user.role,
      active: user.active,
      merchantIds: user.merchantPermissions.map((p) => p.merchantId),
      merchants: user.merchantPermissions.map((p) => ({
        id: p.merchant.id,
        name: p.merchant.name,
      })),
    };
  }
}
