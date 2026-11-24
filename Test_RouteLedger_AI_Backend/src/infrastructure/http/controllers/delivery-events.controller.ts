import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { CreateDeliveryEventDto } from '../dto/create-delivery-event.dto';
import { DeliveryEventResponseDto } from '../dto/delivery-event-response.dto';
import { IngestDeliveryEventCommand } from '@/application/commands';
import { DeliveryStatus } from '@/domain/enums';
import { ICommandBus } from '@/application/cqrs';
import { COMMAND_BUS } from '@/application/ports/outbound';
import { DeliveryEventResultDto } from '@/application/dto';

@ApiTags('Delivery Events')
@Controller('api/v1/delivery-events')
export class DeliveryEventsController {
  constructor(@Inject(COMMAND_BUS) private readonly commandBus: ICommandBus) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  @ApiOperation({ summary: 'Ingest a delivery event' })
  @ApiBody({ type: CreateDeliveryEventDto })
  @ApiResponse({
    status: 201,
    description: 'Event processed successfully',
    type: DeliveryEventResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Merchant or Courier not found' })
  @ApiResponse({ status: 409, description: 'Duplicate event or contradictory event' })
  @ApiResponse({ status: 422, description: 'Invalid state transition or terminal state' })
  async create(@Body() dto: CreateDeliveryEventDto): Promise<DeliveryEventResponseDto> {
    const command = new IngestDeliveryEventCommand(
      dto.eventId,
      dto.trackingNumber,
      dto.status as DeliveryStatus,
      dto.merchantId,
      dto.courierId ?? null,
      new Date(dto.eventOccurredAt),
      dto.metadata,
    );

    const result = await this.commandBus.execute<DeliveryEventResultDto>(command);

    return DeliveryEventResponseDto.fromResult(result);
  }
}
