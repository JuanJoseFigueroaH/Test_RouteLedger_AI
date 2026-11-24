import { GetCourierStatusQuery } from '../queries';
import { ReportQueryPort, CourierStatusData } from '../ports/outbound';
import { CachePort } from '../ports/outbound';
import { IQueryHandler } from '../cqrs';

const CACHE_TTL_SECONDS = 300; // 5 minutes
const CACHE_PREFIX = 'report:courier';

export class GetCourierStatusHandler
  implements IQueryHandler<GetCourierStatusQuery, CourierStatusData>
{
  constructor(
    private readonly reportQuery: ReportQueryPort,
    private readonly cache: CachePort,
  ) {}

  async execute(query: GetCourierStatusQuery): Promise<CourierStatusData> {
    const cacheKey = `${CACHE_PREFIX}:${query.courierId}:${query.from.toISOString()}:${query.to.toISOString()}`;

    const cached = await this.cache.get<CourierStatusData>(cacheKey);
    if (cached) return cached;

    const result = await this.reportQuery.getCourierStatus(query.courierId, query.from, query.to);

    await this.cache.set(cacheKey, result, CACHE_TTL_SECONDS);

    return result;
  }
}
