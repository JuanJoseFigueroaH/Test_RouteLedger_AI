import { Badge } from '../atoms/Badge';
import { Spinner } from '../atoms/Spinner';
import { EmptyState } from '../molecules/EmptyState';
import { ErrorAlert } from '../molecules/ErrorAlert';
import { Button } from '../atoms/Button';
import type { DeliverySearchItem, Pagination } from '../../types/api.types';

const TERMINAL_STATUSES = ['ENTREGADA', 'FALLIDA'];

interface DeliveryTableProps {
  items: DeliverySearchItem[];
  pagination: Pagination | null;
  isLoading: boolean;
  error: Error | null;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onChangeStatus?: (delivery: DeliverySearchItem) => void;
}

function formatCost(amount: number, currency: string): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DeliveryTable({
  items,
  pagination,
  isLoading,
  error,
  onPageChange,
  onRetry,
  onChangeStatus,
}: DeliveryTableProps) {
  if (isLoading) {
    return <Spinner className="py-12" />;
  }

  if (error) {
    return <ErrorAlert message={error.message} onRetry={onRetry} />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon="search"
        title="Sin resultados"
        description="No se encontraron entregas con ese criterio de búsqueda."
      />
    );
  }

  const actionButton = (item: DeliverySearchItem) =>
    onChangeStatus ? (
      <button
        onClick={() => onChangeStatus(item)}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
          TERMINAL_STATUSES.includes(item.currentStatus)
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-indigo-600 hover:bg-indigo-50 hover:text-indigo-800'
        }`}
        title={TERMINAL_STATUSES.includes(item.currentStatus) ? 'Estado terminal' : 'Cambiar estado'}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path d="M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" />
        </svg>
      </button>
    ) : null;

  return (
    <div>
      {/* Mobile: card layout */}
      <div className="md:hidden divide-y divide-gray-200">
        {items.map((item) => (
          <div key={item.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-mono font-medium text-gray-900">{item.trackingNumber}</span>
              <div className="flex items-center gap-2">
                <Badge>{item.currentStatus}</Badge>
                {actionButton(item)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
              <div><span className="font-medium text-gray-500">Comercio:</span> {item.merchantName}</div>
              <div><span className="font-medium text-gray-500">Courier:</span> {item.courierName ?? '—'}</div>
              <div><span className="font-medium text-gray-500">Costo:</span> {formatCost(item.totalCost, item.currency)}</div>
              <div><span className="font-medium text-gray-500">Fecha:</span> {formatDate(item.updatedAt)}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table layout */}
      <div className="hidden md:block overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tracking</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comercio</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Courier</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Costo</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
              {onChangeStatus && (
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-sm font-mono text-gray-900">{item.trackingNumber}</td>
                <td className="px-4 py-3"><Badge>{item.currentStatus}</Badge></td>
                <td className="px-4 py-3 text-sm text-gray-700">{item.merchantName}</td>
                <td className="px-4 py-3 text-sm text-gray-700">{item.courierName ?? '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right font-medium">
                  {formatCost(item.totalCost, item.currency)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(item.updatedAt)}</td>
                {onChangeStatus && (
                  <td className="px-4 py-3 text-center">
                    {actionButton(item)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Pág. {pagination.page}/{pagination.totalPages} ({pagination.total} resultados)
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
