import { StatCard } from '../molecules/StatCard';
import { Spinner } from '../atoms/Spinner';
import { ErrorAlert } from '../molecules/ErrorAlert';
import type { MerchantReportResponse } from '../../types/api.types';

interface ReportSummaryProps {
  data: MerchantReportResponse | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry?: () => void;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function ReportSummary({ data, isLoading, error, onRetry }: ReportSummaryProps) {
  if (isLoading) return <Spinner className="py-8" />;
  if (error) return <ErrorAlert message={error.message} onRetry={onRetry} />;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Entregas completadas"
          value={data.completedCount}
          variant="success"
        />
        <StatCard
          title="Entregas fallidas"
          value={data.failedCount}
          variant="error"
        />
        <StatCard
          title="Costo total"
          value={formatCurrency(data.totalCost, data.currency)}
          variant="default"
        />
        <StatCard
          title="Total entregas"
          value={data.completedCount + data.failedCount}
          variant="default"
        />
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Desglose de costos</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <dt className="text-xs text-gray-500">Tarifa base</dt>
            <dd className="text-sm font-medium text-gray-900">
              {formatCurrency(data.costBreakdown.totalBaseAmount, data.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Costo por distancia</dt>
            <dd className="text-sm font-medium text-gray-900">
              {formatCurrency(data.costBreakdown.totalDistanceCost, data.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Recargo nocturno</dt>
            <dd className="text-sm font-medium text-gray-900">
              {formatCurrency(data.costBreakdown.totalNightSurcharge, data.currency)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
