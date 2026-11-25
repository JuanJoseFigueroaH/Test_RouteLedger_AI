import { Injectable, Logger } from '@nestjs/common';
import {
  LlmProviderPort,
  LlmMessage,
  LlmResponse,
  ToolDefinition,
} from '@/application/ports/outbound/llm-provider.port';

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MODEL = 'gpt-4o-mini';

@Injectable()
export class OpenAiLlmProvider implements LlmProviderPort {
  private readonly logger = new Logger(OpenAiLlmProvider.name);
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.model = process.env.OPENAI_MODEL || DEFAULT_MODEL;
    this.timeoutMs = parseInt(process.env.OPENAI_TIMEOUT_MS || String(DEFAULT_TIMEOUT_MS), 10);

    if (!this.apiKey) {
      this.logger.warn('OPENAI_API_KEY not set — OpenAI provider will fail on requests');
    }
  }

  async chat(messages: LlmMessage[], tools: ToolDefinition[]): Promise<LlmResponse> {
    const body: Record<string, unknown> = {
      model: this.model,
      messages: messages.map((m) => this.toOpenAiMessage(m)),
    };

    if (tools.length > 0) {
      body.tools = tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        this.logger.error(`OpenAI API error ${response.status}: ${errorBody}`);
        return {
          content: 'Error communicating with the AI service.',
          toolCalls: [],
          finishReason: 'error',
        };
      }

      const data = (await response.json()) as any;
      const choice = data.choices?.[0];
      if (!choice) {
        return { content: 'No response from AI service.', toolCalls: [], finishReason: 'error' };
      }

      const msg = choice.message;
      const toolCalls = (msg.tool_calls ?? []).map((tc: any) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: tc.function.arguments,
      }));

      const finishReason =
        choice.finish_reason === 'tool_calls'
          ? ('tool_calls' as const)
          : choice.finish_reason === 'length'
            ? ('length' as const)
            : toolCalls.length > 0
              ? ('tool_calls' as const)
              : ('stop' as const);

      return {
        content: msg.content ?? null,
        toolCalls,
        finishReason,
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        this.logger.error(`OpenAI request timed out after ${this.timeoutMs}ms`);
        return {
          content: 'The AI service timed out. Please try again.',
          toolCalls: [],
          finishReason: 'error',
        };
      }
      this.logger.error(`OpenAI request failed: ${err.message}`);
      return {
        content: 'Error communicating with the AI service.',
        toolCalls: [],
        finishReason: 'error',
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  private toOpenAiMessage(msg: LlmMessage): Record<string, unknown> {
    const result: Record<string, unknown> = {
      role: msg.role,
      content: msg.content,
    };

    if (msg.toolCalls && msg.toolCalls.length > 0) {
      result.tool_calls = msg.toolCalls.map((tc) => ({
        id: tc.id,
        type: 'function',
        function: { name: tc.name, arguments: tc.arguments },
      }));
    }

    if (msg.toolCallId) {
      result.tool_call_id = msg.toolCallId;
    }

    return result;
  }
}
