import { IQuery } from '../cqrs';

export class GetCourierStatusQuery implements IQuery {
  constructor(
    public readonly courierId: string,
    public readonly from: Date,
    public readonly to: Date,
  ) {}
}
