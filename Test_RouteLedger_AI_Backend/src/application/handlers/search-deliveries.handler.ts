import { SearchDeliveriesQuery } from '../queries';
import { DeliverySearchPort, DeliverySearchResult } from '../ports/outbound';
import { CachePort } from '../ports/outbound';
import { IQueryHandler } from '../cqrs';

const CACHE_TTL_SECONDS = 120; // 2 minutes — shorter TTL for search results
const CACHE_PREFIX = 'search:deliveries';

export class SearchDeliveriesHandler
  implements IQueryHandler<SearchDeliveriesQuery, DeliverySearchResult>
{
  constructor(
    private readonly searchPort: DeliverySearchPort,
    private readonly cache: CachePort,
  ) {}

  async execute(query: SearchDeliveriesQuery): Promise<DeliverySearchResult> {
    const normalizedTerm = query.searchTerm.trim().toLowerCase();
    const cacheKey = `${CACHE_PREFIX}:${normalizedTerm}:p${query.page}:l${query.limit}`;

    const cached = await this.cache.get<DeliverySearchResult>(cacheKey);
    if (cached) return cached;

    const result = await this.searchPort.search(query.searchTerm, query.skip, query.limit);

    if (result.items.length > 0) {
      await this.cache.set(cacheKey, result, CACHE_TTL_SECONDS);
    }

    return result;
  }
}
