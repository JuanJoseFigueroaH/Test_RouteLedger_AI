import { MerchantRate } from '@/domain/entities';

export const MERCHANT_RATE_REPOSITORY = Symbol('MERCHANT_RATE_REPOSITORY');

export interface MerchantRateRepositoryPort {
  findByMerchantIdValidAt(merchantId: string, moment: Date): Promise<MerchantRate | null>;
  findById(id: string): Promise<MerchantRate | null>;
}
