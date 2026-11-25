import { Injectable, Logger } from '@nestjs/common';
import {
  LlmProviderPort,
  LlmMessage,
  LlmResponse,
  ToolDefinition,
  ToolCall,
} from '@/application/ports/outbound/llm-provider.port';

@Injectable()
export class MockLlmProvider implements LlmProviderPort {
  private readonly logger = new Logger(MockLlmProvider.name);

  async chat(messages: LlmMessage[], tools: ToolDefinition[]): Promise<LlmResponse> {
    const userMessages = messages.filter((m) => m.role === 'user');
    const lastUserMsg = userMessages[userMessages.length - 1]?.content ?? '';

    const toolResults = messages.filter((m) => m.role === 'tool');
    if (toolResults.length > 0) {
      return this.summarizeToolResults(toolResults);
    }

    const lowerMsg = lastUserMsg.toLowerCase();
    const toolCall = this.matchTool(lowerMsg, tools);

    if (toolCall) {
      this.logger.debug(`Mock LLM matched tool: ${toolCall.name}`);
      return {
        content: null,
        toolCalls: [toolCall],
        finishReason: 'tool_calls',
      };
    }

    return {
      content:
        'No tengo herramientas disponibles para responder esa pregunta. ' +
        'Puedo ayudarte con facturación de comercios, estadísticas de mensajeros, o búsqueda de entregas.',
      toolCalls: [],
      finishReason: 'stop',
    };
  }

  private matchTool(msg: string, tools: ToolDefinition[]): ToolCall | null {
    const hasTools = (name: string) => tools.some((t) => t.name === name);

    if (
      hasTools('getMerchantBilling') &&
      (msg.includes('factur') ||
        msg.includes('billing') ||
        msg.includes('costo total') ||
        msg.includes('cost') ||
        msg.includes('comercio') ||
        msg.includes('merchant'))
    ) {
      return {
        id: 'mock-call-1',
        name: 'getMerchantBilling',
        arguments: JSON.stringify({
          merchantId: this.extractUuid(msg) ?? 'merchant-001',
          from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          to: new Date().toISOString(),
        }),
      };
    }

    if (
      hasTools('getCourierDeliveryStats') &&
      (msg.includes('mensajero') ||
        msg.includes('courier') ||
        msg.includes('fallida') ||
        msg.includes('failed') ||
        msg.includes('entregas del'))
    ) {
      return {
        id: 'mock-call-2',
        name: 'getCourierDeliveryStats',
        arguments: JSON.stringify({
          courierId: this.extractUuid(msg) ?? 'courier-001',
          from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          to: new Date().toISOString(),
        }),
      };
    }

    if (
      hasTools('searchDeliveries') &&
      (msg.includes('busca') ||
        msg.includes('search') ||
        msg.includes('encuentra') ||
        msg.includes('entrega') ||
        msg.includes('delivery') ||
        msg.includes('tracking'))
    ) {
      const searchTerm = msg
        .replace(/[?¿!¡.,]/g, '')
        .trim()
        .split(' ')
        .slice(-2)
        .join(' ');
      return {
        id: 'mock-call-3',
        name: 'searchDeliveries',
        arguments: JSON.stringify({
          query: searchTerm.length >= 2 ? searchTerm : 'entrega',
          page: 1,
          limit: 10,
        }),
      };
    }

    return null;
  }

  private extractUuid(text: string): string | null {
    const match = text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    return match?.[0] ?? null;
  }

  private summarizeToolResults(toolResults: LlmMessage[]): LlmResponse {
    const summaries: string[] = [];

    for (const result of toolResults) {
      try {
        const data = JSON.parse(result.content ?? '{}');
        if (data.error) {
          summaries.push(`Error: ${data.error}`);
          continue;
        }
        if (data.completedDeliveries !== undefined) {
          summaries.push(
            `📊 Reporte del comercio:\n` +
              `- Entregas completadas: ${data.completedDeliveries}\n` +
              `- Entregas fallidas: ${data.failedDeliveries}\n` +
              `- Costo total: $${data.totalCost?.toLocaleString()} ${data.currency ?? 'COP'}`,
          );
        } else if (data.statusCounts !== undefined) {
          const counts = (data.statusCounts as Array<{ status: string; count: number }>)
            .map((s) => `  - ${s.status}: ${s.count}`)
            .join('\n');
          summaries.push(
            `📊 Estadísticas del mensajero:\n` +
              `- Total entregas: ${data.totalDeliveries}\n` +
              counts,
          );
        } else if (data.items !== undefined) {
          summaries.push(
            `🔍 Búsqueda: ${data.total} resultado(s) encontrado(s) para "${data.query}"`,
          );
        }
      } catch {
        summaries.push('Datos recibidos del sistema.');
      }
    }

    return {
      content: summaries.join('\n\n') || 'No se encontró información relevante.',
      toolCalls: [],
      finishReason: 'stop',
    };
  }
}
