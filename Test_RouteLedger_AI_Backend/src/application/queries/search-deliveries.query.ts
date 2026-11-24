import { IQuery } from '../cqrs';

export class SearchDeliveriesQuery implements IQuery {
  public readonly page: number;
  public readonly limit: number;

  constructor(
    public readonly searchTerm: string,
    page: number = 1,
    limit: number = 20,
  ) {
    this.page = Math.max(1, page);
    this.limit = Math.min(50, Math.max(1, limit));
  }

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}
