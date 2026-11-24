import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '@/domain/enums';

export class DeliveryEventResponseDto {
  @ApiProperty()
  eventId!: string;

  @ApiProperty()
  deliveryId!: string;

  @ApiProperty()
  trackingNumber!: string;

  @ApiPropertyOptional({ enum: DeliveryStatus, nullable: true })
  previousStatus!: DeliveryStatus | null;

  @ApiProperty({ enum: DeliveryStatus })
  currentStatus!: DeliveryStatus;

  @ApiProperty()
  eventOccurredAt!: string;

  @ApiProperty()
  receivedAt!: string;

  @ApiProperty()
  isNewDelivery!: boolean;

  static fromResult(result: {
    eventId: string;
    deliveryId: string;
    trackingNumber: string;
    previousStatus: DeliveryStatus | null;
    currentStatus: DeliveryStatus;
    eventOccurredAt: Date;
    receivedAt: Date;
    isNewDelivery: boolean;
  }): DeliveryEventResponseDto {
    const dto = new DeliveryEventResponseDto();
    dto.eventId = result.eventId;
    dto.deliveryId = result.deliveryId;
    dto.trackingNumber = result.trackingNumber;
    dto.previousStatus = result.previousStatus;
    dto.currentStatus = result.currentStatus;
    dto.eventOccurredAt = result.eventOccurredAt.toISOString();
    dto.receivedAt = result.receivedAt.toISOString();
    dto.isNewDelivery = result.isNewDelivery;
    return dto;
  }
}
