export const DELIVERY_SEARCH_PORT = Symbol('DELIVERY_SEARCH_PORT');

export interface DeliverySearchItem {
  id: string;
  trackingNumber: string;
  currentStatus: string;
  merchantId: string;
  merchantName: string;
  courierName: string | null;
  totalCost: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeliverySearchResult {
  items: DeliverySearchItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DeliverySearchPort {
  search(searchTerm: string, skip: number, limit: number): Promise<DeliverySearchResult>;
}
