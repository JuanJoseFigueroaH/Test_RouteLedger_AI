import { IQuery, IQueryBus, IQueryHandler } from '@/application/cqrs';

export class InMemoryQueryBus implements IQueryBus {
  private readonly handlers = new Map<string, IQueryHandler<IQuery, any>>();

  register<TQuery extends IQuery>(
    queryType: new (...args: any[]) => TQuery,
    handler: IQueryHandler<TQuery, any>,
  ): void {
    this.handlers.set(queryType.name, handler);
  }

  async execute<TResult>(query: IQuery): Promise<TResult> {
    const handler = this.handlers.get(query.constructor.name);
    if (!handler) {
      throw new Error(`No handler registered for query: ${query.constructor.name}`);
    }
    return handler.execute(query) as Promise<TResult>;
  }
}
