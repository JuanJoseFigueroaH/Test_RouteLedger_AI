import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../Badge';

describe('Badge', () => {
  it('renders children text', () => {
    render(<Badge>ENTREGADA</Badge>);
    expect(screen.getByText('ENTREGADA')).toBeInTheDocument();
  });

  it('applies success variant for ENTREGADA status', () => {
    render(<Badge>ENTREGADA</Badge>);
    expect(screen.getByText('ENTREGADA').className).toContain('bg-green-100');
  });

  it('applies error variant for FALLIDA status', () => {
    render(<Badge>FALLIDA</Badge>);
    expect(screen.getByText('FALLIDA').className).toContain('bg-red-100');
  });

  it('applies warning variant for EN_RUTA status', () => {
    render(<Badge>EN_RUTA</Badge>);
    expect(screen.getByText('EN_RUTA').className).toContain('bg-amber-100');
  });

  it('applies explicit variant over auto-detected', () => {
    render(<Badge variant="info">ENTREGADA</Badge>);
    expect(screen.getByText('ENTREGADA').className).toContain('bg-blue-100');
  });

  it('defaults to neutral for unknown status', () => {
    render(<Badge>DESCONOCIDO</Badge>);
    expect(screen.getByText('DESCONOCIDO').className).toContain('bg-gray-100');
  });
});
