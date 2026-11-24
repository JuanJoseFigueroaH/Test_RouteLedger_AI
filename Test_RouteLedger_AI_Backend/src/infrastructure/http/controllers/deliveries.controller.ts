import {
  Controller,
  Get,
  Query,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SearchDeliveriesQueryDto } from '../dto/search-deliveries.dto';
import { SearchDeliveriesResponseDto } from '../dto/search-deliveries-response.dto';
import { SearchDeliveriesQuery } from '@/application/queries';
import { IQueryBus } from '@/application/cqrs';
import { QUERY_BUS, DeliverySearchResult } from '@/application/ports/outbound';

@ApiTags('Deliveries')
@ApiBearerAuth()
@Controller('api/v1/deliveries')
export class DeliveriesController {
  constructor(@Inject(QUERY_BUS) private readonly queryBus: IQueryBus) {}

  @Get('search')
  @HttpCode(HttpStatus.OK)
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  )
  @ApiOperation({
    summary: 'Search deliveries by merchant name, courier name, or tracking number',
    description:
      'Performs case-insensitive text search across merchant name, courier name, ' +
      'and tracking number using parameterized queries. ' +
      'SQL injection is prevented by design — search terms are never concatenated into SQL.',
  })
  @ApiResponse({
    status: 200,
    description: 'Search results with pagination',
    type: SearchDeliveriesResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid search parameters' })
  async search(@Query() queryDto: SearchDeliveriesQueryDto): Promise<SearchDeliveriesResponseDto> {
    const query = new SearchDeliveriesQuery(queryDto.q, queryDto.page ?? 1, queryDto.limit ?? 20);

    const result = await this.queryBus.execute<DeliverySearchResult>(query);

    return SearchDeliveriesResponseDto.fromResult(result);
  }
}
