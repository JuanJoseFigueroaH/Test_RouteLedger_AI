import {
  Controller,
  Get,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  BadRequestException,
  ParseUUIDPipe,
  Request,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { ReportQueryDto } from '../dto/report-query.dto';
import { MerchantReportResponseDto } from '../dto/merchant-report-response.dto';
import { CourierStatusResponseDto } from '../dto/courier-status-response.dto';
import { GetMerchantReportQuery, GetCourierStatusQuery } from '@/application/queries';
import { IQueryBus } from '@/application/cqrs';
import { QUERY_BUS } from '@/application/ports/outbound';
import { MerchantReportData, CourierStatusData } from '@/application/ports/outbound';
import { AuthenticatedUser } from '../../security/jwt.strategy';

const MAX_RANGE_DAYS = 90;

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('api/v1/reports')
export class ReportsController {
  constructor(@Inject(QUERY_BUS) private readonly queryBus: IQueryBus) {}

  @Get('merchants/:merchantId')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  @ApiOperation({ summary: 'Get merchant delivery report' })
  @ApiParam({ name: 'merchantId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Merchant report', type: MerchantReportResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid parameters' })
  async getMerchantReport(
    @Param('merchantId', ParseUUIDPipe) merchantId: string,
    @Query() queryDto: ReportQueryDto,
    @Request() req: { user: AuthenticatedUser },
  ): Promise<MerchantReportResponseDto> {
    const user = req.user;
    if (user.role !== 'admin' && !user.merchantIds.includes(merchantId)) {
      throw new ForbiddenException('You are not authorized to view reports for this merchant.');
    }

    const { from, to } = this.validateDateRange(queryDto.from, queryDto.to);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    const data = await this.queryBus.execute<MerchantReportData>(query);

    return MerchantReportResponseDto.fromData(data, queryDto.from, queryDto.to);
  }

  @Get('couriers/:courierId/status')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  @ApiOperation({ summary: 'Get courier delivery status report' })
  @ApiParam({ name: 'courierId', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Courier status report',
    type: CourierStatusResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid parameters' })
  async getCourierStatus(
    @Param('courierId', ParseUUIDPipe) courierId: string,
    @Query() queryDto: ReportQueryDto,
  ): Promise<CourierStatusResponseDto> {
    const { from, to } = this.validateDateRange(queryDto.from, queryDto.to);

    const query = new GetCourierStatusQuery(courierId, from, to);
    const data = await this.queryBus.execute<CourierStatusData>(query);

    return CourierStatusResponseDto.fromData(data, queryDto.from, queryDto.to);
  }

  private validateDateRange(fromStr: string, toStr: string): { from: Date; to: Date } {
    const from = new Date(fromStr);
    const to = new Date(toStr);

    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date format. Use ISO 8601.');
    }

    if (from >= to) {
      throw new BadRequestException('"from" must be before "to".');
    }

    const diffMs = to.getTime() - from.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays > MAX_RANGE_DAYS) {
      throw new BadRequestException(
        `Date range cannot exceed ${MAX_RANGE_DAYS} days. Requested: ${Math.ceil(diffDays)} days.`,
      );
    }

    return { from, to };
  }
}
