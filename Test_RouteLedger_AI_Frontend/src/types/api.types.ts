export interface MerchantInfo {
  id: string;
  name: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  merchantIds: string[];
  merchants: MerchantInfo[];
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface DeliverySearchItem {
  id: string;
  trackingNumber: string;
  currentStatus: string;
  merchantId: string;
  merchantName: string;
  courierName: string | null;
  totalCost: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  totalPages: number;
  total: number;
}

export interface SearchDeliveriesResponse {
  items: DeliverySearchItem[];
  pagination: Pagination;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentChatResponse {
  reply: string;
  toolsUsed: string[];
}

export interface CostBreakdown {
  totalBaseAmount: number;
  totalDistanceCost: number;
  totalNightSurcharge: number;
}

export interface MerchantReportResponse {
  completedCount: number;
  failedCount: number;
  totalCost: number;
  costBreakdown: CostBreakdown;
  currency: string;
  from: string;
  to: string;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface CourierStatusResponse {
  statusCounts: StatusCount[];
  totalDeliveries: number;
  from: string;
  to: string;
}

export interface CourierInfo {
  id: string;
  name: string;
  email: string;
}

export type DeliveryStatusEnum = 'CREADA' | 'ASIGNADA' | 'RECOGIDA' | 'EN_RUTA' | 'ENTREGADA' | 'FALLIDA';

export interface CreateDeliveryEventRequest {
  eventId: string;
  trackingNumber: string;
  status: DeliveryStatusEnum;
  merchantId: string;
  courierId?: string;
  eventOccurredAt: string;
  metadata?: Record<string, unknown>;
}

export interface DeliveryEventResponse {
  eventId: string;
  deliveryId: string;
  trackingNumber: string;
  previousStatus: DeliveryStatusEnum | null;
  currentStatus: DeliveryStatusEnum;
  eventOccurredAt: string;
  receivedAt: string;
  isNewDelivery: boolean;
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string;
  error?: string;
}
