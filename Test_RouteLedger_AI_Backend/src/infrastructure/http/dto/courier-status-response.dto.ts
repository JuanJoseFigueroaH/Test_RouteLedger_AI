import { ApiProperty } from '@nestjs/swagger';
import { CourierStatusData } from '@/application/ports/outbound';

class StatusCountDto {
  @ApiProperty({ description: 'Delivery status', example: 'ENTREGADA' })
  status!: string;

  @ApiProperty({ description: 'Number of deliveries with this status', example: 5 })
  count!: number;
}

export class CourierStatusResponseDto {
  @ApiProperty({ description: 'Delivery counts grouped by status', type: [StatusCountDto] })
  statusCounts!: StatusCountDto[];

  @ApiProperty({ description: 'Total number of deliveries', example: 15 })
  totalDeliveries!: number;

  @ApiProperty({ description: 'Report start date', example: '2024-01-01T00:00:00.000Z' })
  from!: string;

  @ApiProperty({ description: 'Report end date', example: '2024-12-31T23:59:59.999Z' })
  to!: string;

  static fromData(data: CourierStatusData, from: string, to: string): CourierStatusResponseDto {
    const dto = new CourierStatusResponseDto();
    dto.statusCounts = data.statusCounts;
    dto.totalDeliveries = data.totalDeliveries;
    dto.from = from;
    dto.to = to;
    return dto;
  }
}
