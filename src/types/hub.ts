export type Language = 'vi' | 'en';

export type HubView = 'chat' | 'knowledge' | 'leads' | 'analytics' | 'settings';

export type AiMode = 'rag' | 'direct' | 'local';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed';

export interface ChatSource {
  id?: string;
  title: string;
  filename?: string;
  snippet?: string;
  score?: number;
  chunkIndex?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: AiMode;
  latencyMs?: number;
  sources?: ChatSource[];
  fallback?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ChatResponse {
  reply: string;
  sources: ChatSource[];
  mode: AiMode;
  latencyMs: number;
  fallback: boolean;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  filename: string;
  content: string;
  charCount: number;
  chunkCount: number;
  updatedAt: string;
  isBuiltin?: boolean;
  source?: 'builtin' | 'custom';
}

export interface AddKnowledgePayload {
  title: string;
  content: string;
  filename?: string;
}

export interface LeadItem {
  id: string;
  name: string;
  contact: string;
  channel: string;
  topic: string;
  note: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateLeadPayload {
  name: string;
  contact: string;
  channel: string;
  topic: string;
  note: string;
}

export interface DailyChatStat {
  date: string;
  label?: string;
  count: number;
  ragCount?: number;
}

export interface TopicStat {
  topic: string;
  count: number;
  percentage?: number;
}

export interface ModeBreakdown {
  rag: number;
  direct: number;
  local: number;
}

export interface AnalyticsSummary {
  totalChats: number;
  avgLatencyMs: number;
  ragHitRate: number;
  totalLeads: number;
  totalKnowledgeDocs: number;
  modeBreakdown: ModeBreakdown;
  dailyChats: DailyChatStat[];
  topTopics: TopicStat[];
  updatedAt?: string;
}

export interface HubSettings {
  assistantName: string;
  greetingVi: string;
  greetingEn: string;
  hotline: string;
  zaloUrl: string;
  email: string;
  brandTagline: string;
  defaultLanguage: Language;
  updatedAt?: string;
}

export interface HealthStatus {
  status: 'ok' | 'degraded' | 'offline';
  mode: AiMode;
  geminiConfigured: boolean;
  qdrantConfigured: boolean;
  qdrantCollection?: string;
  knowledgeDocs?: number;
  version?: string;
  timestamp: string;
  offline?: boolean;
}
