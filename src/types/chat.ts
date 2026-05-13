export interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  cleanPrompt?: string;
  riskBand?: 'Low' | 'Medium' | 'High';
  riskScore?: number;
  resolvedModel?: string;
  imageUrl?: string;
  styleAttribution?: import('@/lib/style-attribution/styleAttribution').StyleAttributionResult;
}
