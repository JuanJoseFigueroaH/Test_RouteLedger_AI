import { InMemoryQueryBus } from '../in-memory-query-bus';
import { IQuery, IQueryHandler } from '@/application/cqrs';

class TestQuery implements IQuery {
  constructor(public readonly term: string) {}
}

class AnotherQuery implements IQuery {
  constructor(public readonly id: number) {}
}

interface TestResult {
  items: string[];
  total: number;
}

describe('InMemoryQueryBus', () => {
  let bus: InMemoryQueryBus;

  beforeEach(() => {
    bus = new InMemoryQueryBus();
  });

  it('should dispatch a query to its registered handler', async () => {
    const expected: TestResult = { items: ['a', 'b'], total: 2 };
    const handler: IQueryHandler<TestQuery, TestResult> = {
      execute: jest.fn().mockResolvedValue(expected),
    };

    bus.register(TestQuery, handler);

    const result = await bus.execute<TestResult>(new TestQuery('search'));

    expect(result).toEqual(expected);
    expect(handler.execute).toHaveBeenCalledWith(expect.any(TestQuery));
    expect(handler.execute).toHaveBeenCalledWith(expect.objectContaining({ term: 'search' }));
  });

  it('should throw when no handler is registered for the query', async () => {
    await expect(bus.execute(new TestQuery('x'))).rejects.toThrow(
      'No handler registered for query: TestQuery',
    );
  });

  it('should support multiple query types with different handlers', async () => {
    const handler1: IQueryHandler<TestQuery, TestResult> = {
      execute: jest.fn().mockResolvedValue({ items: ['x'], total: 1 }),
    };
    const handler2: IQueryHandler<AnotherQuery, number> = {
      execute: jest.fn().mockResolvedValue(99),
    };

    bus.register(TestQuery, handler1);
    bus.register(AnotherQuery, handler2);

    const r1 = await bus.execute<TestResult>(new TestQuery('a'));
    const r2 = await bus.execute<number>(new AnotherQuery(5));

    expect(r1).toEqual({ items: ['x'], total: 1 });
    expect(r2).toBe(99);
  });

  it('should propagate errors from the handler', async () => {
    const handler: IQueryHandler<TestQuery, TestResult> = {
      execute: jest.fn().mockRejectedValue(new Error('query handler failed')),
    };

    bus.register(TestQuery, handler);

    await expect(bus.execute(new TestQuery('x'))).rejects.toThrow('query handler failed');
  });

  it('should replace handler when registering the same query type twice', async () => {
    const handler1: IQueryHandler<TestQuery, TestResult> = {
      execute: jest.fn().mockResolvedValue({ items: ['old'], total: 1 }),
    };
    const handler2: IQueryHandler<TestQuery, TestResult> = {
      execute: jest.fn().mockResolvedValue({ items: ['new'], total: 1 }),
    };

    bus.register(TestQuery, handler1);
    bus.register(TestQuery, handler2);

    const result = await bus.execute<TestResult>(new TestQuery('x'));

    expect(result).toEqual({ items: ['new'], total: 1 });
    expect(handler1.execute).not.toHaveBeenCalled();
  });
});
