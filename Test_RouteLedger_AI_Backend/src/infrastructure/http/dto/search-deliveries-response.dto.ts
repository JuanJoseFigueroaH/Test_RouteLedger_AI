import { ApiProperty } from '@nestjs/swagger';
import { DeliverySearchResult } from '@/application/ports/outbound';

class DeliverySearchItemDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'TRK-2024-0001' })
  trackingNumber!: string;

  @ApiProperty({ example: 'ENTREGADA' })
  currentStatus!: string;

  @ApiProperty({ example: 'Tienda Tech' })
  merchantName!: string;

  @ApiProperty({ example: 'Carlos Mensajero', nullable: true })
  courierName!: string | null;

  @ApiProperty({ example: 15000 })
  totalCost!: number;

  @ApiProperty({ example: 'COP' })
  currency!: string;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2024-01-15T11:00:00.000Z' })
  updatedAt!: string;
}

class PaginationDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;

  @ApiProperty({ example: 42 })
  total!: number;
}

export class SearchDeliveriesResponseDto {
  @ApiProperty({ type: [DeliverySearchItemDto] })
  items!: Array<{
    id: string;
    trackingNumber: string;
    currentStatus: string;
    merchantName: string;
    courierName: string | null;
    totalCost: number;
    currency: string;
    createdAt: string;
    updatedAt: string;
  }>;

  @ApiProperty({ type: PaginationDto })
  pagination!: PaginationDto;

  static fromResult(result: DeliverySearchResult): SearchDeliveriesResponseDto {
    const dto = new SearchDeliveriesResponseDto();
    dto.items = result.items.map((item) => ({
      id: item.id,
      trackingNumber: item.trackingNumber,
      currentStatus: item.currentStatus,
      merchantName: item.merchantName,
      courierName: item.courierName,
      totalCost: item.totalCost,
      currency: item.currency,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));
    dto.pagination = {
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      total: result.total,
    };
    return dto;
  }
}
