export const REPORT_QUERY_PORT = Symbol('REPORT_QUERY_PORT');

export interface MerchantReportData {
  completedCount: number;
  failedCount: number;
  totalCost: number;
  costBreakdown: {
    totalBaseAmount: number;
    totalDistanceCost: number;
    totalNightSurcharge: number;
  };
  currency: string;
}

export interface CourierStatusData {
  statusCounts: Array<{ status: string; count: number }>;
  totalDeliveries: number;
}

export interface ReportQueryPort {
  getMerchantReport(merchantId: string, from: Date, to: Date): Promise<MerchantReportData>;
  getCourierStatus(courierId: string, from: Date, to: Date): Promise<CourierStatusData>;
}
