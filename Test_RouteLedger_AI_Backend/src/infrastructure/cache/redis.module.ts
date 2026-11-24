import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { CACHE_PORT } from '@/application/ports/outbound';

@Global()
@Module({
  providers: [
    RedisService,
    {
      provide: CACHE_PORT,
      useExisting: RedisService,
    },
  ],
  exports: [RedisService, CACHE_PORT],
})
export class RedisModule {}
