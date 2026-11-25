import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { agentService } from '../../services/agent.service';
import { MessageBubble } from '../molecules/MessageBubble';
import { EmptyState } from '../molecules/EmptyState';
import { ErrorAlert } from '../molecules/ErrorAlert';
import { Button } from '../atoms/Button';
import { Spinner } from '../atoms/Spinner';
import type { ChatMessage } from '../../types/api.types';

interface DisplayMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
}

export function ChatPanel() {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const chatHistory: ChatMessage[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const mutation = useMutation({
    mutationFn: (message: string) => agentService.chat(message, chatHistory),
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply, toolsUsed: data.toolsUsed },
      ]);
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, mutation.isPending]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || mutation.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    mutation.mutate(trimmed);
  };

  const handleClear = () => {
    setMessages([]);
    mutation.reset();
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h2 className="text-sm font-semibold text-gray-900">Asistente RouteLedger</h2>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={handleClear}>
            Limpiar
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
        {messages.length === 0 && (
          <EmptyState
            icon="chat"
            title="Inicia una conversación"
            description="Pregunta sobre facturación de comercios, estado de couriers o busca entregas."
          />
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} role={msg.role} content={msg.content} toolsUsed={msg.toolsUsed} />
        ))}

        {mutation.isPending && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-4 py-3">
              <Spinner size="sm" />
            </div>
          </div>
        )}

        {mutation.isError && (
          <ErrorAlert
            message={mutation.error instanceof Error ? mutation.error.message : 'Error al contactar al agente'}
            onRetry={() => {
              const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
              if (lastUserMsg) mutation.mutate(lastUserMsg.content);
            }}
          />
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="px-4 py-3 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu consulta..."
            maxLength={1000}
            disabled={mutation.isPending}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm disabled:opacity-50"
            aria-label="Mensaje al agente"
          />
          <Button type="submit" isLoading={mutation.isPending} disabled={!input.trim()}>
            Enviar
          </Button>
        </div>
        <p className="mt-1 text-xs text-gray-400">
          {input.length}/1000 caracteres
        </p>
      </form>
    </div>
  );
}
