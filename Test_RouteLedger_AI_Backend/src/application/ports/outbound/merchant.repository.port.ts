import { Merchant } from '@/domain/entities';

export const MERCHANT_REPOSITORY = Symbol('MERCHANT_REPOSITORY');

export interface MerchantRepositoryPort {
  findById(id: string): Promise<Merchant | null>;
  findAll(): Promise<Merchant[]>;
}
