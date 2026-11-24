import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '@/domain/enums';

export class CreateDeliveryEventDto {
  @ApiProperty({
    description: 'Unique event identifier for idempotency',
    example: 'evt-001-abc',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  eventId!: string;

  @ApiProperty({
    description: 'Tracking number that identifies the delivery',
    example: 'TRK-2024-0001',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  trackingNumber!: string;

  @ApiProperty({
    description: 'New delivery status',
    enum: DeliveryStatus,
    example: DeliveryStatus.CREADA,
  })
  @IsNotEmpty()
  @IsEnum(DeliveryStatus)
  status!: DeliveryStatus;

  @ApiProperty({
    description: 'Merchant UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsNotEmpty()
  @IsUUID()
  merchantId!: string;

  @ApiPropertyOptional({
    description: 'Courier UUID (required for ASIGNADA and later statuses)',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsUUID()
  courierId?: string;

  @ApiProperty({
    description: 'When the event actually occurred in the real world (ISO 8601)',
    example: '2024-01-15T10:30:00.000Z',
  })
  @IsNotEmpty()
  @IsDateString()
  eventOccurredAt!: string;

  @ApiPropertyOptional({
    description: 'Additional metadata for the event',
    example: { reason: 'Cliente no disponible' },
  })
  @IsOptional()
  metadata?: Record<string, unknown>;
}
