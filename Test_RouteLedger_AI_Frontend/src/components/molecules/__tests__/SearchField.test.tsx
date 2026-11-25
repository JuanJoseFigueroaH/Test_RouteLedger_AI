import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchField } from '../SearchField';

describe('SearchField', () => {
  it('renders input and button', () => {
    render(<SearchField onSearch={vi.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument();
  });

  it('calls onSearch with trimmed query on submit', async () => {
    const onSearch = vi.fn();
    render(<SearchField onSearch={onSearch} />);
    await userEvent.type(screen.getByRole('textbox'), '  Tienda  ');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(onSearch).toHaveBeenCalledWith('Tienda');
  });

  it('shows error when query is too short', async () => {
    const onSearch = vi.fn();
    render(<SearchField onSearch={onSearch} minLength={2} />);
    await userEvent.type(screen.getByRole('textbox'), 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText('Mínimo 2 caracteres')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears error when typing after validation failure', async () => {
    render(<SearchField onSearch={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox'), 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText('Mínimo 2 caracteres')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox'), 'b');
    expect(screen.queryByText('Mínimo 2 caracteres')).not.toBeInTheDocument();
  });

  it('uses custom placeholder', () => {
    render(<SearchField onSearch={vi.fn()} placeholder="Buscar entregas..." />);
    expect(screen.getByPlaceholderText('Buscar entregas...')).toBeInTheDocument();
  });
});
