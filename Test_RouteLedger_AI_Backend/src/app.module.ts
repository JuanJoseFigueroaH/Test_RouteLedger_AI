import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import * as bcrypt from 'bcrypt';

import { PrismaModule } from './infrastructure/persistence/prisma/prisma.module';
import { RedisModule } from './infrastructure/cache/redis.module';

import { DeliveryEventsController } from './infrastructure/http/controllers/delivery-events.controller';
import { HealthController } from './infrastructure/http/controllers/health.controller';
import { ReportsController } from './infrastructure/http/controllers/reports.controller';
import { DeliveriesController } from './infrastructure/http/controllers/deliveries.controller';
import { AgentController } from './infrastructure/http/controllers/agent.controller';
import { AuthController } from './infrastructure/http/controllers/auth.controller';
import { CouriersController } from './infrastructure/http/controllers/couriers.controller';
import { DomainExceptionFilter } from './infrastructure/http/filters/domain-exception.filter';

import { JwtStrategy } from './infrastructure/security/jwt.strategy';
import { JwtAuthGuard } from './infrastructure/http/guards/jwt-auth.guard';
import { RolesGuard } from './infrastructure/http/guards/roles.guard';

import {
  IngestDeliveryEventUseCase,
  AgentChatUseCase,
  LoginUseCase,
} from './application/use-cases';
import {
  GetMerchantReportHandler,
  GetCourierStatusHandler,
  SearchDeliveriesHandler,
} from './application/handlers';
import { InMemoryCommandBus, InMemoryQueryBus } from './infrastructure/cqrs';
import { IngestDeliveryEventCommand } from './application/commands';
import {
  GetMerchantReportQuery,
  GetCourierStatusQuery,
  SearchDeliveriesQuery,
} from './application/queries';

import {
  DELIVERY_REPOSITORY,
  DELIVERY_EVENT_REPOSITORY,
  MERCHANT_REPOSITORY,
  COURIER_REPOSITORY,
  MERCHANT_RATE_REPOSITORY,
  COST_CALCULATION_REPOSITORY,
  REPORT_QUERY_PORT,
  DELIVERY_SEARCH_PORT,
  LLM_PROVIDER_PORT,
  CACHE_PORT,
  USER_REPOSITORY_PORT,
  COMMAND_BUS,
  QUERY_BUS,
} from './application/ports/outbound';

import {
  PrismaDeliveryRepository,
  PrismaDeliveryEventRepository,
  PrismaMerchantRepository,
  PrismaCourierRepository,
  PrismaMerchantRateRepository,
  PrismaCostCalculationRepository,
  PrismaReportQueryRepository,
  PrismaDeliverySearchRepository,
  PrismaUserRepository,
} from './infrastructure/persistence/repositories';

import { OpenAiLlmProvider } from './infrastructure/ai/openai-llm.provider';
import { MockLlmProvider } from './infrastructure/ai/mock-llm.provider';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'default-dev-secret-change-me',
      signOptions: {
        expiresIn: parseInt(process.env.JWT_EXPIRATION || '3600', 10),
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      },
    ]),
  ],
  controllers: [
    DeliveryEventsController,
    HealthController,
    ReportsController,
    DeliveriesController,
    AgentController,
    AuthController,
    CouriersController,
  ],
  providers: [
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },

    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },

    {
      provide: DELIVERY_REPOSITORY,
      useClass: PrismaDeliveryRepository,
    },
    {
      provide: DELIVERY_EVENT_REPOSITORY,
      useClass: PrismaDeliveryEventRepository,
    },
    {
      provide: MERCHANT_REPOSITORY,
      useClass: PrismaMerchantRepository,
    },
    {
      provide: COURIER_REPOSITORY,
      useClass: PrismaCourierRepository,
    },
    {
      provide: MERCHANT_RATE_REPOSITORY,
      useClass: PrismaMerchantRateRepository,
    },
    {
      provide: COST_CALCULATION_REPOSITORY,
      useClass: PrismaCostCalculationRepository,
    },
    {
      provide: REPORT_QUERY_PORT,
      useClass: PrismaReportQueryRepository,
    },
    {
      provide: DELIVERY_SEARCH_PORT,
      useClass: PrismaDeliverySearchRepository,
    },
    {
      provide: USER_REPOSITORY_PORT,
      useClass: PrismaUserRepository,
    },

    {
      provide: IngestDeliveryEventUseCase,
      useFactory: (
        deliveryRepo: PrismaDeliveryRepository,
        eventRepo: PrismaDeliveryEventRepository,
        merchantRepo: PrismaMerchantRepository,
        courierRepo: PrismaCourierRepository,
        rateRepo: PrismaMerchantRateRepository,
        costCalcRepo: PrismaCostCalculationRepository,
        cache: any,
      ) =>
        new IngestDeliveryEventUseCase(
          deliveryRepo,
          eventRepo,
          merchantRepo,
          courierRepo,
          rateRepo,
          costCalcRepo,
          cache,
        ),
      inject: [
        DELIVERY_REPOSITORY,
        DELIVERY_EVENT_REPOSITORY,
        MERCHANT_REPOSITORY,
        COURIER_REPOSITORY,
        MERCHANT_RATE_REPOSITORY,
        COST_CALCULATION_REPOSITORY,
        CACHE_PORT,
      ],
    },

    {
      provide: LoginUseCase,
      useFactory: (userRepo: any) => new LoginUseCase(userRepo, bcrypt.compare),
      inject: [USER_REPOSITORY_PORT],
    },

    {
      provide: GetMerchantReportHandler,
      useFactory: (reportQuery: any, cache: any) =>
        new GetMerchantReportHandler(reportQuery, cache),
      inject: [REPORT_QUERY_PORT, CACHE_PORT],
    },
    {
      provide: GetCourierStatusHandler,
      useFactory: (reportQuery: any, cache: any) => new GetCourierStatusHandler(reportQuery, cache),
      inject: [REPORT_QUERY_PORT, CACHE_PORT],
    },
    {
      provide: SearchDeliveriesHandler,
      useFactory: (searchPort: any, cache: any) => new SearchDeliveriesHandler(searchPort, cache),
      inject: [DELIVERY_SEARCH_PORT, CACHE_PORT],
    },

    {
      provide: COMMAND_BUS,
      useFactory: (ingestHandler: IngestDeliveryEventUseCase) => {
        const bus = new InMemoryCommandBus();
        bus.register(IngestDeliveryEventCommand, ingestHandler);
        return bus;
      },
      inject: [IngestDeliveryEventUseCase],
    },

    {
      provide: QUERY_BUS,
      useFactory: (
        merchantReportHandler: GetMerchantReportHandler,
        courierStatusHandler: GetCourierStatusHandler,
        searchHandler: SearchDeliveriesHandler,
      ) => {
        const bus = new InMemoryQueryBus();
        bus.register(GetMerchantReportQuery, merchantReportHandler);
        bus.register(GetCourierStatusQuery, courierStatusHandler);
        bus.register(SearchDeliveriesQuery, searchHandler);
        return bus;
      },
      inject: [GetMerchantReportHandler, GetCourierStatusHandler, SearchDeliveriesHandler],
    },

    {
      provide: LLM_PROVIDER_PORT,
      useClass: process.env.LLM_PROVIDER === 'openai' ? OpenAiLlmProvider : MockLlmProvider,
    },

    {
      provide: AgentChatUseCase,
      useFactory: (llm: any, reportQuery: any, searchPort: any) =>
        new AgentChatUseCase(llm, reportQuery, searchPort),
      inject: [LLM_PROVIDER_PORT, REPORT_QUERY_PORT, DELIVERY_SEARCH_PORT],
    },

    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },

    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
