import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../components/templates/DashboardLayout';
import { Button } from '../components/atoms/Button';
import { Input } from '../components/atoms/Input';
import { ErrorAlert } from '../components/molecules/ErrorAlert';
import { deliveryEventsService } from '../services/delivery-events.service';
import type { DeliveryStatusEnum, CreateDeliveryEventRequest, DeliveryEventResponse } from '../types/api.types';

const DELIVERY_STATUSES: { value: DeliveryStatusEnum; label: string }[] = [
  { value: 'CREADA', label: 'Creada' },
  { value: 'ASIGNADA', label: 'Asignada' },
  { value: 'RECOGIDA', label: 'Recogida' },
  { value: 'EN_RUTA', label: 'En Ruta' },
  { value: 'ENTREGADA', label: 'Entregada' },
  { value: 'FALLIDA', label: 'Fallida' },
];

const STATUSES_REQUIRING_COURIER: DeliveryStatusEnum[] = ['ASIGNADA', 'RECOGIDA', 'EN_RUTA', 'ENTREGADA', 'FALLIDA'];

function generateEventId(): string {
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function generateTrackingNumber(): string {
  const year = new Date().getFullYear();
  const seq = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `TRK-${year}-${seq}`;
}

export function CreateDeliveryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [trackingNumber, setTrackingNumber] = useState(generateTrackingNumber());
  const [status, setStatus] = useState<DeliveryStatusEnum>('CREADA');
  const [merchantId, setMerchantId] = useState(user?.merchants[0]?.id ?? '');
  const [courierId, setCourierId] = useState('');
  const [metadata, setMetadata] = useState('');
  const [successResult, setSuccessResult] = useState<DeliveryEventResponse | null>(null);

  const couriersQuery = useQuery({
    queryKey: ['couriers'],
    queryFn: () => deliveryEventsService.getCouriers(),
    staleTime: 5 * 60 * 1000,
  });

  const mutation = useMutation({
    mutationFn: (data: CreateDeliveryEventRequest) => deliveryEventsService.create(data),
    onSuccess: (result) => {
      setSuccessResult(result);
    },
  });

  const requiresCourier = STATUSES_REQUIRING_COURIER.includes(status);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessResult(null);

    let parsedMetadata: Record<string, unknown> | undefined;
    if (metadata.trim()) {
      try {
        parsedMetadata = JSON.parse(metadata);
      } catch {
        return;
      }
    }

    const payload: CreateDeliveryEventRequest = {
      eventId: generateEventId(),
      trackingNumber,
      status,
      merchantId,
      eventOccurredAt: new Date().toISOString(),
      ...(courierId && { courierId }),
      ...(parsedMetadata && { metadata: parsedMetadata }),
    };

    mutation.mutate(payload);
  };

  const handleNewDelivery = () => {
    setTrackingNumber(generateTrackingNumber());
    setStatus('CREADA');
    setCourierId('');
    setMetadata('');
    setSuccessResult(null);
    mutation.reset();
  };

  if (!user) return null;

  return (
    <DashboardLayout title="Crear Entrega">
      <div className="max-w-2xl mx-auto space-y-6">
        {successResult && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-green-800 mb-3">
              {successResult.isNewDelivery ? 'Nueva entrega creada' : 'Evento registrado'}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm text-green-700">
              <div>
                <span className="font-medium">Tracking:</span> {successResult.trackingNumber}
              </div>
              <div>
                <span className="font-medium">Estado:</span> {successResult.currentStatus}
              </div>
              <div>
                <span className="font-medium">ID Entrega:</span>{' '}
                <span className="font-mono text-xs">{successResult.deliveryId.slice(0, 12)}...</span>
              </div>
              {successResult.previousStatus && (
                <div>
                  <span className="font-medium">Estado anterior:</span> {successResult.previousStatus}
                </div>
              )}
            </div>
            <div className="mt-4 flex gap-3">
              <Button size="sm" onClick={handleNewDelivery}>
                Crear otra entrega
              </Button>
              <Button size="sm" variant="secondary" onClick={() => navigate('/deliveries')}>
                Ver entregas
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div>
            <Input
              id="trackingNumber"
              label="Número de tracking"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="TRK-2024-0001"
              required
            />
            <p className="mt-1 text-xs text-gray-500">Se genera automáticamente. Puede editarlo si lo desea.</p>
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as DeliveryStatusEnum)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              {DELIVERY_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {user.merchants.length > 1 ? (
            <div>
              <label htmlFor="merchantId" className="block text-sm font-medium text-gray-700 mb-1">
                Comercio
              </label>
              <select
                id="merchantId"
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                {user.merchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <span className="block text-sm font-medium text-gray-700 mb-1">Comercio</span>
              <p className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-900">
                {user.merchants[0]?.name ?? 'Sin comercio asignado'}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="courierId" className="block text-sm font-medium text-gray-700 mb-1">
              Courier {requiresCourier && <span className="text-red-500">*</span>}
            </label>
            {couriersQuery.isLoading ? (
              <p className="text-sm text-gray-500">Cargando couriers...</p>
            ) : couriersQuery.error ? (
              <p className="text-sm text-red-500">Error cargando couriers</p>
            ) : (
              <select
                id="courierId"
                value={courierId}
                onChange={(e) => setCourierId(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                required={requiresCourier}
              >
                <option value="">— Sin courier —</option>
                {(couriersQuery.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            {requiresCourier && !courierId && (
              <p className="mt-1 text-xs text-amber-600">
                El estado "{status}" requiere un courier asignado.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="metadata" className="block text-sm font-medium text-gray-700 mb-1">
              Metadata <span className="text-gray-400 font-normal">(opcional, JSON)</span>
            </label>
            <textarea
              id="metadata"
              value={metadata}
              onChange={(e) => setMetadata(e.target.value)}
              rows={3}
              placeholder='{"reason": "Cliente no disponible"}'
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 font-mono"
            />
          </div>

          {mutation.error && (
            <ErrorAlert
              message={(mutation.error as Error).message}
              onRetry={() => mutation.reset()}
            />
          )}

          <div className="flex gap-3 pt-2">
            <Button type="submit" isLoading={mutation.isPending} disabled={requiresCourier && !courierId}>
              Crear Entrega
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/deliveries')}>
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
