import { GetCourierStatusHandler } from '../get-courier-status.handler';
import { GetCourierStatusQuery } from '../../queries';
import { ReportQueryPort, CourierStatusData } from '../../ports/outbound';
import { CachePort } from '../../ports/outbound';

describe('GetCourierStatusHandler', () => {
  let handler: GetCourierStatusHandler;
  let reportQuery: jest.Mocked<ReportQueryPort>;
  let cache: jest.Mocked<CachePort>;

  const courierId = 'courier-001';
  const from = new Date('2024-01-01T00:00:00Z');
  const to = new Date('2024-03-31T23:59:59Z');

  const sampleData: CourierStatusData = {
    statusCounts: [
      { status: 'ENTREGADA', count: 8 },
      { status: 'EN_RUTA', count: 3 },
      { status: 'FALLIDA', count: 1 },
    ],
    totalDeliveries: 12,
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

    handler = new GetCourierStatusHandler(reportQuery, cache);
  });

  it('should return status data from the query port', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getCourierStatus.mockResolvedValue(sampleData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    const result = await handler.execute(query);

    expect(result).toEqual(sampleData);
    expect(reportQuery.getCourierStatus).toHaveBeenCalledWith(courierId, from, to);
  });

  it('should cache the result with TTL', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getCourierStatus.mockResolvedValue(sampleData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    await handler.execute(query);

    expect(cache.set).toHaveBeenCalledTimes(1);
    const [key, value, ttl] = cache.set.mock.calls[0];
    expect(key).toContain('report:courier');
    expect(key).toContain(courierId);
    expect(value).toEqual(sampleData);
    expect(ttl).toBe(300);
  });

  it('should return cached result without querying the database', async () => {
    cache.get.mockResolvedValue(sampleData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    const result = await handler.execute(query);

    expect(result).toEqual(sampleData);
    expect(reportQuery.getCourierStatus).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
  });

  it('should use deterministic cache keys based on query params', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getCourierStatus.mockResolvedValue(sampleData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    await handler.execute(query);

    const expectedKey = `report:courier:${courierId}:${from.toISOString()}:${to.toISOString()}`;
    expect(cache.get).toHaveBeenCalledWith(expectedKey);
    expect(cache.set).toHaveBeenCalledWith(expectedKey, sampleData, 300);
  });

  it('should handle courier with no deliveries', async () => {
    const emptyData: CourierStatusData = {
      statusCounts: [],
      totalDeliveries: 0,
    };

    cache.get.mockResolvedValue(null);
    reportQuery.getCourierStatus.mockResolvedValue(emptyData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    const result = await handler.execute(query);

    expect(result.statusCounts).toEqual([]);
    expect(result.totalDeliveries).toBe(0);
  });

  it('should correctly sum all status counts in totalDeliveries', async () => {
    cache.get.mockResolvedValue(null);
    reportQuery.getCourierStatus.mockResolvedValue(sampleData);

    const query = new GetCourierStatusQuery(courierId, from, to);
    const result = await handler.execute(query);

    const summedTotal = result.statusCounts.reduce((sum, s) => sum + s.count, 0);
    expect(result.totalDeliveries).toBe(summedTotal);
  });
});
