export enum DeliveryStatus {
  CREADA = 'CREADA',
  ASIGNADA = 'ASIGNADA',
  RECOGIDA = 'RECOGIDA',
  EN_RUTA = 'EN_RUTA',
  ENTREGADA = 'ENTREGADA',
  FALLIDA = 'FALLIDA',
}

export const TERMINAL_STATUSES: ReadonlySet<DeliveryStatus> = new Set([
  DeliveryStatus.ENTREGADA,
  DeliveryStatus.FALLIDA,
]);

export const VALID_TRANSITIONS: ReadonlyMap<DeliveryStatus, ReadonlySet<DeliveryStatus>> = new Map([
  [DeliveryStatus.CREADA, new Set([DeliveryStatus.ASIGNADA, DeliveryStatus.FALLIDA])],
  [DeliveryStatus.ASIGNADA, new Set([DeliveryStatus.RECOGIDA, DeliveryStatus.FALLIDA])],
  [DeliveryStatus.RECOGIDA, new Set([DeliveryStatus.EN_RUTA, DeliveryStatus.FALLIDA])],
  [DeliveryStatus.EN_RUTA, new Set([DeliveryStatus.ENTREGADA, DeliveryStatus.FALLIDA])],
  [DeliveryStatus.ENTREGADA, new Set<DeliveryStatus>()],
  [DeliveryStatus.FALLIDA, new Set<DeliveryStatus>()],
]);

export const STATUS_ORDER: ReadonlyMap<DeliveryStatus, number> = new Map([
  [DeliveryStatus.CREADA, 0],
  [DeliveryStatus.ASIGNADA, 1],
  [DeliveryStatus.RECOGIDA, 2],
  [DeliveryStatus.EN_RUTA, 3],
  [DeliveryStatus.ENTREGADA, 4],
  [DeliveryStatus.FALLIDA, 5],
]);
