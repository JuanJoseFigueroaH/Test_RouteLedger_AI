import { Courier } from '@/domain/entities';

export const COURIER_REPOSITORY = Symbol('COURIER_REPOSITORY');

export interface CourierRepositoryPort {
  findById(id: string): Promise<Courier | null>;
  findAll(): Promise<Courier[]>;
}
