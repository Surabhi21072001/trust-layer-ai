import type { Message } from './chat';

export interface Conversation {
  id: string;
  title: string;       // derived from first user message
  messages: Message[];
  createdAt: number;
}
