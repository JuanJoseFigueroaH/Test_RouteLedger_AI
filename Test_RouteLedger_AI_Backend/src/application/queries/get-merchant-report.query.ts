import { IQuery } from '../cqrs';

export class GetMerchantReportQuery implements IQuery {
  constructor(
    public readonly merchantId: string,
    public readonly from: Date,
    public readonly to: Date,
  ) {}
}
