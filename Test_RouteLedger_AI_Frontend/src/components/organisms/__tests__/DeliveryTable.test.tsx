import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeliveryTable } from '../DeliveryTable';
import type { DeliverySearchItem, Pagination } from '../../../types/api.types';

const mockItems: DeliverySearchItem[] = [
  {
    id: '1',
    trackingNumber: 'TRK-001',
    currentStatus: 'ENTREGADA',
    merchantId: 'merchant-1',
    merchantName: 'Tienda Tech',
    courierName: 'Carlos',
    totalCost: 15000,
    currency: 'COP',
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T11:00:00.000Z',
  },
  {
    id: '2',
    trackingNumber: 'TRK-002',
    currentStatus: 'FALLIDA',
    merchantId: 'merchant-2',
    merchantName: 'Farmacia Salud',
    courierName: null,
    totalCost: 8000,
    currency: 'COP',
    createdAt: '2024-01-16T10:00:00.000Z',
    updatedAt: '2024-01-16T12:00:00.000Z',
  },
];

const mockPagination: Pagination = {
  page: 1,
  limit: 20,
  totalPages: 3,
  total: 42,
};

const defaultProps = {
  items: mockItems,
  pagination: mockPagination,
  isLoading: false,
  error: null,
  onPageChange: vi.fn(),
  onRetry: vi.fn(),
};

describe('DeliveryTable', () => {
  it('renders table headers', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getByText('Tracking')).toBeInTheDocument();
    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(screen.getByText('Comercio')).toBeInTheDocument();
    expect(screen.getByText('Courier')).toBeInTheDocument();
    expect(screen.getByText('Costo')).toBeInTheDocument();
  });

  it('renders delivery items', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getAllByText('TRK-001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('TRK-002').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Tienda Tech').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Farmacia Salud').length).toBeGreaterThan(0);
  });

  it('renders status badges', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getAllByText('ENTREGADA').length).toBeGreaterThan(0);
    expect(screen.getAllByText('FALLIDA').length).toBeGreaterThan(0);
  });

  it('shows dash for null courier', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('shows pagination controls', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getByText(/Pág\. 1\/3/)).toBeInTheDocument();
    expect(screen.getByText('Anterior')).toBeInTheDocument();
    expect(screen.getByText('Siguiente')).toBeInTheDocument();
  });

  it('disables previous button on first page', () => {
    render(<DeliveryTable {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  });

  it('calls onPageChange when next is clicked', async () => {
    const onPageChange = vi.fn();
    render(<DeliveryTable {...defaultProps} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('shows spinner when loading', () => {
    render(<DeliveryTable {...defaultProps} items={[]} isLoading={true} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('shows error with retry', () => {
    render(<DeliveryTable {...defaultProps} items={[]} error={new Error('Network error')} />);
    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(screen.getByText('Reintentar')).toBeInTheDocument();
  });

  it('shows empty state when no items', () => {
    render(<DeliveryTable {...defaultProps} items={[]} pagination={null} />);
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
  });

  it('hides pagination when single page', () => {
    const singlePagePagination: Pagination = { page: 1, limit: 20, totalPages: 1, total: 2 };
    render(<DeliveryTable {...defaultProps} pagination={singlePagePagination} />);
    expect(screen.queryByText('Anterior')).not.toBeInTheDocument();
    expect(screen.queryByText('Siguiente')).not.toBeInTheDocument();
  });
});
