import { SearchDeliveriesHandler } from '../search-deliveries.handler';
import { SearchDeliveriesQuery } from '../../queries';
import { DeliverySearchPort, DeliverySearchResult } from '../../ports/outbound';
import { CachePort } from '../../ports/outbound';

describe('SearchDeliveriesHandler', () => {
  let handler: SearchDeliveriesHandler;
  let searchPort: jest.Mocked<DeliverySearchPort>;
  let cache: jest.Mocked<CachePort>;

  const sampleResult: DeliverySearchResult = {
    items: [
      {
        id: 'del-001',
        trackingNumber: 'TRK-2024-0001',
        currentStatus: 'ENTREGADA',
        merchantId: '550e8400-e29b-41d4-a716-446655440000',
        merchantName: 'Tienda Tech',
        courierName: 'Carlos Mensajero',
        totalCost: 15000,
        currency: 'COP',
        createdAt: new Date('2024-01-15T10:00:00Z'),
        updatedAt: new Date('2024-01-15T11:00:00Z'),
      },
    ],
    total: 1,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  const emptyResult: DeliverySearchResult = {
    items: [],
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  };

  beforeEach(() => {
    searchPort = {
      search: jest.fn(),
    };

    cache = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      delByPattern: jest.fn(),
      exists: jest.fn(),
    };

    handler = new SearchDeliveriesHandler(searchPort, cache);
  });

  describe('normal search', () => {
    it('should return results from search port', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(sampleResult);

      const query = new SearchDeliveriesQuery('Tienda');
      const result = await handler.execute(query);

      expect(result).toEqual(sampleResult);
      expect(searchPort.search).toHaveBeenCalledWith('Tienda', 0, 20);
    });

    it('should cache non-empty results', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(sampleResult);

      const query = new SearchDeliveriesQuery('Tienda');
      await handler.execute(query);

      expect(cache.set).toHaveBeenCalledTimes(1);
      const [key, value, ttl] = cache.set.mock.calls[0];
      expect(key).toContain('search:deliveries');
      expect(key).toContain('tienda');
      expect(value).toEqual(sampleResult);
      expect(ttl).toBe(120);
    });

    it('should NOT cache empty results', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('nonexistent');
      await handler.execute(query);

      expect(cache.set).not.toHaveBeenCalled();
    });

    it('should return cached results without querying the port', async () => {
      cache.get.mockResolvedValue(sampleResult);

      const query = new SearchDeliveriesQuery('Tienda');
      const result = await handler.execute(query);

      expect(result).toEqual(sampleResult);
      expect(searchPort.search).not.toHaveBeenCalled();
    });
  });

  describe('pagination', () => {
    it('should pass correct skip and limit for page 2', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('test', 2, 10);
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('test', 10, 10);
    });

    it('should clamp limit to max 50', async () => {
      const query = new SearchDeliveriesQuery('test', 1, 100);
      expect(query.limit).toBe(50);
    });

    it('should clamp page to min 1', async () => {
      const query = new SearchDeliveriesQuery('test', -5, 20);
      expect(query.page).toBe(1);
      expect(query.skip).toBe(0);
    });

    it('should clamp limit to min 1', async () => {
      const query = new SearchDeliveriesQuery('test', 1, 0);
      expect(query.limit).toBe(1);
    });
  });

  describe('SQL injection prevention — malicious inputs handled safely', () => {
    it('should pass SQL injection attempt as-is to parameterized port', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const malicious = "'; DROP TABLE deliveries; --";
      const query = new SearchDeliveriesQuery(malicious);
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith(malicious, 0, 20);
    });

    it('should handle UNION SELECT injection attempt', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const malicious = "' UNION SELECT * FROM users --";
      const query = new SearchDeliveriesQuery(malicious);
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith(malicious, 0, 20);
    });

    it('should handle boolean-based blind injection', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const malicious = "' OR '1'='1";
      const query = new SearchDeliveriesQuery(malicious);
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith(malicious, 0, 20);
    });

    it('should handle stacked queries injection', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const malicious = "test'; DELETE FROM deliveries WHERE '1'='1";
      const query = new SearchDeliveriesQuery(malicious);
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith(malicious, 0, 20);
    });
  });

  describe('special characters', () => {
    it('should handle percent signs (LIKE wildcards)', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('100% descuento');
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('100% descuento', 0, 20);
    });

    it('should handle underscores (LIKE single char wildcard)', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('test_value');
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('test_value', 0, 20);
    });

    it('should handle backslashes', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('path\\to\\file');
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('path\\to\\file', 0, 20);
    });

    it('should handle Unicode characters (accents, emojis)', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('café señor 🚀');
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('café señor 🚀', 0, 20);
    });

    it('should handle angle brackets and HTML', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('<script>alert("xss")</script>');
      await handler.execute(query);

      expect(searchPort.search).toHaveBeenCalledWith('<script>alert("xss")</script>', 0, 20);
    });
  });

  describe('empty results', () => {
    it('should return empty array for no matches', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      const query = new SearchDeliveriesQuery('xyznonexistent');
      const result = await handler.execute(query);

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });
  });

  describe('cache key determinism', () => {
    it('should produce same cache key for same normalized input', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      await handler.execute(new SearchDeliveriesQuery('Tienda'));
      await handler.execute(new SearchDeliveriesQuery('  Tienda  '));

      const key1 = cache.get.mock.calls[0][0];
      const key2 = cache.get.mock.calls[1][0];
      expect(key1).toBe(key2);
    });

    it('should produce different cache keys for different pages', async () => {
      cache.get.mockResolvedValue(null);
      searchPort.search.mockResolvedValue(emptyResult);

      await handler.execute(new SearchDeliveriesQuery('test', 1, 20));
      await handler.execute(new SearchDeliveriesQuery('test', 2, 20));

      const key1 = cache.get.mock.calls[0][0];
      const key2 = cache.get.mock.calls[1][0];
      expect(key1).not.toBe(key2);
    });
  });
});
