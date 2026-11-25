import { GetMerchantReportHandler } from '../get-merchant-report.handler';
import { GetMerchantReportQuery } from '../../queries';
import { ReportQueryPort, MerchantReportData } from '../../ports/outbound';
import { CachePort } from '../../ports/outbound';

describe('GetMerchantReportHandler', () => {
  let handler: GetMerchantReportHandler;
  let reportQuery: jest.Mocked<ReportQueryPort>;
  let cache: jest.Mocked<CachePort>;

  const merchantId = 'merchant-001';
  const from = new Date('2024-01-01T00:00:00Z');
  const to = new Date('2024-03-31T23:59:59Z');

  const sampleReport: MerchantReportData = {
    completedCount: 10,
    failedCount: 2,
    totalCost: 65000,
    costBreakdown: {
      totalBaseAmount: 50000,
      totalDistanceCost: 12000,
      totalNightSurcharge: 3000,
    },
    currency: 'COP',
  };

  beforeEach(() => {
    reportQuery = {
      getMerchantReport: jest.fn(),
      getCourierStatus: jest.fn(),
    };

    cache = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      delByPattern: jest.fn(),
      exists: jest.fn(),
    };

    handler = new GetMerchantReportHandler(reportQuery, cache);
  });

  it('should return report data from the query port', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getMerchantReport.mockResolvedValue(sampleReport);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    const result = await handler.execute(query);

    expect(result).toEqual(sampleReport);
    expect(reportQuery.getMerchantReport).toHaveBeenCalledWith(merchantId, from, to);
  });

  it('should cache the result with TTL', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getMerchantReport.mockResolvedValue(sampleReport);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    await handler.execute(query);

    expect(cache.set).toHaveBeenCalledTimes(1);
    const [key, value, ttl] = cache.set.mock.calls[0];
    expect(key).toContain('report:merchant');
    expect(key).toContain(merchantId);
    expect(value).toEqual(sampleReport);
    expect(ttl).toBe(300);
  });

  it('should return cached result without querying the database', async () => {
    cache.get.mockResolvedValue(sampleReport);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    const result = await handler.execute(query);

    expect(result).toEqual(sampleReport);
    expect(reportQuery.getMerchantReport).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
  });

  it('should use deterministic cache keys based on query params', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getMerchantReport.mockResolvedValue(sampleReport);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    await handler.execute(query);

    const expectedKey = `report:merchant:${merchantId}:${from.toISOString()}:${to.toISOString()}`;
    expect(cache.get).toHaveBeenCalledWith(expectedKey);
    expect(cache.set).toHaveBeenCalledWith(expectedKey, sampleReport, 300);
  });

  it('should return zero counts for empty merchant', async () => {
    const emptyReport: MerchantReportData = {
      completedCount: 0,
      failedCount: 0,
      totalCost: 0,
      costBreakdown: { totalBaseAmount: 0, totalDistanceCost: 0, totalNightSurcharge: 0 },
      currency: 'COP',
    };

    cache.get.mockResolvedValue(null);
    reportQuery.getMerchantReport.mockResolvedValue(emptyReport);

    const query = new GetMerchantReportQuery(merchantId, from, to);
    const result = await handler.execute(query);

    expect(result.completedCount).toBe(0);
    expect(result.failedCount).toBe(0);
    expect(result.totalCost).toBe(0);
  });
});
