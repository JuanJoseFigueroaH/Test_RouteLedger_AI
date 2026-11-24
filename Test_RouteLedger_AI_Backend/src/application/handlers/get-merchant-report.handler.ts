import { GetMerchantReportQuery } from '../queries';
import { ReportQueryPort, MerchantReportData } from '../ports/outbound';
import { CachePort } from '../ports/outbound';
import { IQueryHandler } from '../cqrs';

const CACHE_TTL_SECONDS = 300; // 5 minutes
const CACHE_PREFIX = 'report:merchant';

export class GetMerchantReportHandler
  implements IQueryHandler<GetMerchantReportQuery, MerchantReportData>
{
  constructor(
    private readonly reportQuery: ReportQueryPort,
    private readonly cache: CachePort,
  ) {}

  async execute(query: GetMerchantReportQuery): Promise<MerchantReportData> {
    const cacheKey = `${CACHE_PREFIX}:${query.merchantId}:${query.from.toISOString()}:${query.to.toISOString()}`;

    const cached = await this.cache.get<MerchantReportData>(cacheKey);
    if (cached) return cached;

    const result = await this.reportQuery.getMerchantReport(query.merchantId, query.from, query.to);

    await this.cache.set(cacheKey, result, CACHE_TTL_SECONDS);

    return result;
  }
}
