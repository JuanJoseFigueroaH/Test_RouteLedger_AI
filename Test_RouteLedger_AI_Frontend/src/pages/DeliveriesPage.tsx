import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '../components/templates/DashboardLayout';
import { SearchField } from '../components/molecules/SearchField';
import { DeliveryTable } from '../components/organisms/DeliveryTable';
import { ChangeStatusModal } from '../components/organisms/ChangeStatusModal';
import { EmptyState } from '../components/molecules/EmptyState';
import { deliveriesService } from '../services/deliveries.service';
import type { DeliverySearchItem } from '../types/api.types';

export function DeliveriesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliverySearchItem | null>(null);

  const isSearching = searchTerm.length >= 2;

  const searchQuery = useQuery({
    queryKey: ['deliveries-search', searchTerm, page],
    queryFn: () => deliveriesService.search(searchTerm, page, 10),
    enabled: isSearching,
    retry: 1,
  });

  const handleSearch = (q: string) => {
    setSearchTerm(q);
    setPage(1);
  };

  const handleStatusChanged = () => {
    queryClient.invalidateQueries({ queryKey: ['deliveries-search'] });
  };

  return (
    <DashboardLayout title="Entregas">
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Buscar entregas</h2>
          <SearchField
            onSearch={handleSearch}
            placeholder="Buscar por comercio, courier o tracking..."
            isLoading={searchQuery.isFetching}
          />
          {isSearching && (
            <button
              onClick={() => { setSearchTerm(''); setPage(1); }}
              className="mt-2 text-xs text-indigo-600 hover:text-indigo-800"
            >
              Limpiar búsqueda
            </button>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {isSearching ? (
            <DeliveryTable
              items={searchQuery.data?.items ?? []}
              pagination={searchQuery.data?.pagination ?? null}
              isLoading={searchQuery.isLoading}
              error={searchQuery.error as Error | null}
              onPageChange={setPage}
              onRetry={() => searchQuery.refetch()}
              onChangeStatus={setSelectedDelivery}
            />
          ) : (
            <EmptyState
              icon="search"
              title="Buscar entregas"
              description="Escriba al menos 2 caracteres para buscar por comercio, courier o número de tracking."
            />
          )}
        </div>
      </div>

      {selectedDelivery && (
        <ChangeStatusModal
          delivery={selectedDelivery}
          onClose={() => setSelectedDelivery(null)}
          onSuccess={handleStatusChanged}
        />
      )}
    </DashboardLayout>
  );
}
