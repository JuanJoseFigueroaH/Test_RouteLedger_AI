import { ApiProperty } from '@nestjs/swagger';
import { MerchantReportData } from '@/application/ports/outbound';

class CostBreakdownDto {
  @ApiProperty({ description: 'Total base amount across all deliveries', example: 50000 })
  totalBaseAmount!: number;

  @ApiProperty({ description: 'Total distance cost across all deliveries', example: 12000 })
  totalDistanceCost!: number;

  @ApiProperty({ description: 'Total night surcharge across all deliveries', example: 3000 })
  totalNightSurcharge!: number;
}

export class MerchantReportResponseDto {
  @ApiProperty({ description: 'Number of completed deliveries', example: 10 })
  completedCount!: number;

  @ApiProperty({ description: 'Number of failed deliveries', example: 2 })
  failedCount!: number;

  @ApiProperty({ description: 'Total cost across all deliveries', example: 65000 })
  totalCost!: number;

  @ApiProperty({ description: 'Cost breakdown by component', type: CostBreakdownDto })
  costBreakdown!: CostBreakdownDto;

  @ApiProperty({ description: 'Currency code', example: 'COP' })
  currency!: string;

  @ApiProperty({ description: 'Report start date', example: '2024-01-01T00:00:00.000Z' })
  from!: string;

  @ApiProperty({ description: 'Report end date', example: '2024-12-31T23:59:59.999Z' })
  to!: string;

  static fromData(data: MerchantReportData, from: string, to: string): MerchantReportResponseDto {
    const dto = new MerchantReportResponseDto();
    dto.completedCount = data.completedCount;
    dto.failedCount = data.failedCount;
    dto.totalCost = data.totalCost;
    dto.costBreakdown = data.costBreakdown;
    dto.currency = data.currency;
    dto.from = from;
    dto.to = to;
    return dto;
  }
}
