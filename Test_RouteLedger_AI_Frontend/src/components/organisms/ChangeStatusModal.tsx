import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '../atoms/Button';
import { Badge } from '../atoms/Badge';
import { ErrorAlert } from '../molecules/ErrorAlert';
import { deliveryEventsService } from '../../services/delivery-events.service';
import type { DeliverySearchItem, DeliveryStatusEnum, CreateDeliveryEventRequest, DeliveryEventResponse } from '../../types/api.types';

const VALID_TRANSITIONS: Record<string, DeliveryStatusEnum[]> = {
  CREADA: ['ASIGNADA', 'FALLIDA'],
  ASIGNADA: ['RECOGIDA', 'FALLIDA'],
  RECOGIDA: ['EN_RUTA', 'FALLIDA'],
  EN_RUTA: ['ENTREGADA', 'FALLIDA'],
  ENTREGADA: [],
  FALLIDA: [],
};

const STATUS_LABELS: Record<DeliveryStatusEnum, string> = {
  CREADA: 'Creada',
  ASIGNADA: 'Asignada',
  RECOGIDA: 'Recogida',
  EN_RUTA: 'En Ruta',
  ENTREGADA: 'Entregada',
  FALLIDA: 'Fallida',
};

interface ChangeStatusModalProps {
  delivery: DeliverySearchItem;
  onClose: () => void;
  onSuccess: () => void;
}

function generateEventId(): string {
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ChangeStatusModal({ delivery, onClose, onSuccess }: ChangeStatusModalProps) {
  const nextStatuses = VALID_TRANSITIONS[delivery.currentStatus] ?? [];
  const [selectedStatus, setSelectedStatus] = useState<DeliveryStatusEnum | ''>('');
  const [successResult, setSuccessResult] = useState<DeliveryEventResponse | null>(null);

  const mutation = useMutation({
    mutationFn: (data: CreateDeliveryEventRequest) => deliveryEventsService.create(data),
    onSuccess: (result) => {
      setSuccessResult(result);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStatus) return;

    const payload: CreateDeliveryEventRequest = {
      eventId: generateEventId(),
      trackingNumber: delivery.trackingNumber,
      status: selectedStatus,
      merchantId: delivery.merchantId,
      eventOccurredAt: new Date().toISOString(),
    };

    mutation.mutate(payload);
  };

  const handleDone = () => {
    onSuccess();
    onClose();
  };

  const isTerminal = nextStatuses.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Cambiar Estado</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            aria-label="Cerrar"
          >
            &times;
          </button>
        </div>

        <div className="mb-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Tracking:</span>
            <span className="font-mono font-medium">{delivery.trackingNumber}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-500">Estado actual:</span>
            <Badge>{delivery.currentStatus}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Comercio:</span>
            <span>{delivery.merchantName}</span>
          </div>
        </div>

        {successResult ? (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-800 mb-2">Estado actualizado</p>
              <div className="flex items-center gap-2 text-sm text-green-700">
                <Badge>{successResult.previousStatus ?? ''}</Badge>
                <span className="text-gray-400">&rarr;</span>
                <Badge>{successResult.currentStatus}</Badge>
              </div>
            </div>
            <Button className="w-full" onClick={handleDone}>
              Cerrar
            </Button>
          </div>
        ) : isTerminal ? (
          <div className="space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-sm text-gray-600">
                Esta entrega está en un estado terminal (<strong>{delivery.currentStatus}</strong>) y no puede cambiar de estado.
              </p>
            </div>
            <Button variant="secondary" className="w-full" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="nextStatus" className="block text-sm font-medium text-gray-700 mb-1">
                Nuevo estado
              </label>
              <select
                id="nextStatus"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as DeliveryStatusEnum)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                <option value="">— Seleccionar estado —</option>
                {nextStatuses.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            {mutation.error && (
              <ErrorAlert
                message={(mutation.error as Error).message}
                onRetry={() => mutation.reset()}
              />
            )}

            <div className="flex gap-3 pt-1">
              <Button
                type="submit"
                className="flex-1"
                isLoading={mutation.isPending}
                disabled={!selectedStatus}
              >
                Cambiar Estado
              </Button>
              <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
                Cancelar
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
