import { httpClient } from './http.client';
import type { MerchantReportResponse } from '../types/api.types';

export const reportsService = {
  getMerchantReport: (
    merchantId: string,
    from: string,
    to: string,
  ): Promise<MerchantReportResponse> =>
    httpClient.get<MerchantReportResponse>(
      `/api/v1/reports/merchants/${merchantId}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    ),
};
