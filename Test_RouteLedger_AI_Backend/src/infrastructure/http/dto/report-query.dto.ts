import { IsDateString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReportQueryDto {
  @ApiProperty({
    description: 'Start date (ISO 8601, inclusive)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsNotEmpty()
  @IsDateString()
  from!: string;

  @ApiProperty({
    description: 'End date (ISO 8601, inclusive)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsNotEmpty()
  @IsDateString()
  to!: string;
}
