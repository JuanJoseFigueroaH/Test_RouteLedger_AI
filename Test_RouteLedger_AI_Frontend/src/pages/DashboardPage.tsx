import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../components/templates/DashboardLayout';
import { ReportSummary } from '../components/organisms/ReportSummary';
import { StatCard } from '../components/molecules/StatCard';
import { Badge } from '../components/atoms/Badge';
import { reportsService } from '../services/reports.service';

export function DashboardPage() {
  const { user } = useAuth();
  const [selectedMerchant, setSelectedMerchant] = useState<string | null>(
    user?.merchants[0]?.id ?? null,
  );
  const { from, to } = useMemo(() => {
    const toDate = new Date();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    return { from: fromDate.toISOString(), to: toDate.toISOString() };
  }, []);

  const reportQuery = useQuery({
    queryKey: ['merchantReport', selectedMerchant, from, to],
    queryFn: () => reportsService.getMerchantReport(selectedMerchant!, from, to),
    enabled: !!selectedMerchant,
    retry: 1,
  });

  if (!user) return null;

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Rol" value={user.role} variant="default" />
          <StatCard
            title="Comercios autorizados"
            value={user.merchants.length}
            variant={user.role === 'admin' ? 'warning' : 'info'}
            subtitle={user.role === 'admin' ? 'Acceso irrestricto' : 'Acceso limitado'}
          />
          <StatCard title="Email" value={user.email} variant="default" />
        </div>

        {user.merchants.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <h2 className="text-sm font-semibold text-gray-900">Reporte de comercio</h2>
              <span className="text-xs text-gray-500">(últimos 30 días)</span>
            </div>

            {user.merchants.length > 1 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {user.merchants.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMerchant(m.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      selectedMerchant === m.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            )}

            {selectedMerchant ? (
              <ReportSummary
                data={reportQuery.data}
                isLoading={reportQuery.isLoading}
                error={reportQuery.error as Error | null}
                onRetry={() => reportQuery.refetch()}
              />
            ) : (
              <p className="text-sm text-gray-500">Seleccione un comercio para ver su reporte.</p>
            )}
          </div>
        )}

        {user.role === 'admin' && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <Badge variant="warning">Admin</Badge>
            <p className="text-sm text-amber-800">
              Tiene acceso irrestricto a todos los comercios y datos del sistema.
            </p>
          </div>
        )}

        {user.role === 'operator' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
            <Badge variant="info">Operador</Badge>
            <p className="text-sm text-blue-800">
              Acceso restringido a {user.merchants.length} comercio(s) asignado(s).
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
