import { CostCalculation } from '@/domain/entities';

export const COST_CALCULATION_REPOSITORY = Symbol('COST_CALCULATION_REPOSITORY');

export interface CostCalculationRepositoryPort {
  findByDeliveryId(deliveryId: string): Promise<CostCalculation | null>;
  save(costCalculation: CostCalculation): Promise<CostCalculation>;
}
