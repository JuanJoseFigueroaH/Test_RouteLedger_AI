import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CourierRepositoryPort, COURIER_REPOSITORY } from '@/application/ports/outbound';

@ApiTags('Couriers')
@Controller('api/v1/couriers')
export class CouriersController {
  constructor(@Inject(COURIER_REPOSITORY) private readonly courierRepo: CourierRepositoryPort) {}

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all active couriers' })
  @ApiResponse({ status: 200, description: 'List of active couriers' })
  async findAll() {
    const couriers = await this.courierRepo.findAll();
    return couriers.map((c) => ({ id: c.id, name: c.name, email: c.email }));
  }
}
