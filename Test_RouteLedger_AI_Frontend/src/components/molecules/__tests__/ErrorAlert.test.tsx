import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorAlert } from '../ErrorAlert';

describe('ErrorAlert', () => {
  it('renders error message', () => {
    render(<ErrorAlert message="Algo salió mal" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Algo salió mal')).toBeInTheDocument();
  });

  it('renders retry button when onRetry provided', () => {
    render(<ErrorAlert message="Error" onRetry={vi.fn()} />);
    expect(screen.getByText('Reintentar')).toBeInTheDocument();
  });

  it('does not render retry button when onRetry not provided', () => {
    render(<ErrorAlert message="Error" />);
    expect(screen.queryByText('Reintentar')).not.toBeInTheDocument();
  });

  it('calls onRetry when retry button clicked', async () => {
    const onRetry = vi.fn();
    render(<ErrorAlert message="Error" onRetry={onRetry} />);
    await userEvent.click(screen.getByText('Reintentar'));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
