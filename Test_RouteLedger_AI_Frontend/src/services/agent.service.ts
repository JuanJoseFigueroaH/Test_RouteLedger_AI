import { httpClient } from './http.client';
import type { AgentChatResponse, ChatMessage } from '../types/api.types';

export const agentService = {
  chat: (
    message: string,
    conversationHistory: ChatMessage[] = [],
  ): Promise<AgentChatResponse> =>
    httpClient.post<AgentChatResponse>('/api/v1/agent/chat', {
      message,
      conversationHistory,
    }),
};
