import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageBubble } from '../MessageBubble';

describe('MessageBubble', () => {
  it('renders user message with correct alignment', () => {
    render(<MessageBubble role="user" content="Hola" />);
    expect(screen.getByText('Hola')).toBeInTheDocument();
    const wrapper = screen.getByText('Hola').closest('div[class*="flex"]');
    expect(wrapper?.className).toContain('justify-end');
  });

  it('renders assistant message with correct alignment', () => {
    render(<MessageBubble role="assistant" content="Respuesta" />);
    expect(screen.getByText('Respuesta')).toBeInTheDocument();
    const wrapper = screen.getByText('Respuesta').closest('div[class*="flex"]');
    expect(wrapper?.className).toContain('justify-start');
  });

  it('renders tools used when provided', () => {
    render(
      <MessageBubble
        role="assistant"
        content="Resultado"
        toolsUsed={['getMerchantBilling', 'searchDeliveries']}
      />,
    );
    expect(screen.getByText(/getMerchantBilling, searchDeliveries/)).toBeInTheDocument();
  });

  it('does not render tools section when empty', () => {
    render(<MessageBubble role="assistant" content="Simple" toolsUsed={[]} />);
    expect(screen.queryByText(/Herramientas/)).not.toBeInTheDocument();
  });
});
