import {
  addLocalKnowledge,
  createLocalLead,
  deleteLocalKnowledge,
  estimateChunks,
  generateLocalReply,
  getLocalAnalytics,
  getLocalHealth,
  getLocalKnowledge,
  getLocalLeads,
  getLocalSettings,
  saveLocalSettings,
  updateLocalLeadStatus,
} from './localFallback';
import type {
  AddKnowledgePayload,
  AiMode,
  AnalyticsSummary,
  ChatResponse,
  CreateLeadPayload,
  HealthStatus,
  HubSettings,
  KnowledgeDoc,
  Language,
  LeadItem,
  LeadStatus,
} from '../types/hub';

const API_BASE = '';
const DEFAULT_TIMEOUT_MS = 12000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asAiMode(value: unknown, fallback: AiMode = 'local'): AiMode {
  if (value === 'rag' || value === 'direct' || value === 'local') return value;
  return fallback;
}

function asLeadStatus(value: unknown): LeadStatus {
  if (value === 'new' || value === 'contacted' || value === 'qualified' || value === 'closed') {
    return value;
  }
  return 'new';
}

async function fetchJson(path: string, init?: RequestInit, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('Non-JSON response');
    }

    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeKnowledgeDoc(raw: unknown): KnowledgeDoc | null {
  if (!isRecord(raw)) return null;
  const content = asString(raw.content);
  const title = asString(raw.title, asString(raw.filename, 'Untitled'));
  const filename = asString(raw.filename, 'document.md');
  const charCount = asNumber(raw.charCount, content.length);
  const chunkCount = asNumber(raw.chunkCount, asNumber(raw.chunks, estimateChunks(content)));
  const isBuiltin =
    typeof raw.isBuiltin === 'boolean'
      ? raw.isBuiltin
      : raw.source === 'builtin';

  return {
    id: asString(raw.id, filename),
    title,
    filename,
    content,
    charCount,
    chunkCount,
    updatedAt: asString(raw.updatedAt, new Date().toISOString()),
    isBuiltin,
    source: isBuiltin ? 'builtin' : 'custom',
  };
}

function normalizeLead(raw: unknown): LeadItem | null {
  if (!isRecord(raw)) return null;
  return {
    id: asString(raw.id, `lead-${Date.now()}`),
    name: asString(raw.name, 'Khách hàng'),
    contact: asString(raw.contact),
    channel: asString(raw.channel, 'Chat Hub'),
    topic: asString(raw.topic, 'Tư vấn'),
    note: asString(raw.note),
    status: asLeadStatus(raw.status),
    createdAt: asString(raw.createdAt, new Date().toISOString()),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

function normalizeAnalytics(raw: unknown): AnalyticsSummary {
  const fallback = getLocalAnalytics();
  if (!isRecord(raw)) return fallback;

  const rawBreakdown = isRecord(raw.modeBreakdown)
    ? raw.modeBreakdown
    : isRecord(raw.modes)
      ? raw.modes
      : {};

  const rawDaily = Array.isArray(raw.dailyChats)
    ? raw.dailyChats
    : Array.isArray(raw.daily)
      ? raw.daily
      : fallback.dailyChats;

  const rawTopics = Array.isArray(raw.topTopics)
    ? raw.topTopics
    : Array.isArray(raw.topics)
      ? raw.topics
      : fallback.topTopics;

  const totalChats = asNumber(raw.totalChats, fallback.totalChats);
  const rawHitRate = asNumber(raw.ragHitRate, fallback.ragHitRate);
  const ragHitRate = rawHitRate > 0 && rawHitRate <= 1 ? Math.round(rawHitRate * 100) : Math.round(rawHitRate);

  return {
    totalChats,
    avgLatencyMs: Math.round(asNumber(raw.avgLatencyMs, fallback.avgLatencyMs)),
    ragHitRate,
    totalLeads: asNumber(raw.totalLeads, fallback.totalLeads),
    totalKnowledgeDocs: asNumber(raw.totalKnowledgeDocs, asNumber(raw.knowledgeDocs, fallback.totalKnowledgeDocs)),
    modeBreakdown: {
      rag: asNumber(rawBreakdown.rag, fallback.modeBreakdown.rag),
      direct: asNumber(rawBreakdown.direct, fallback.modeBreakdown.direct),
      local: asNumber(rawBreakdown.local, fallback.modeBreakdown.local),
    },
    dailyChats: rawDaily
      .filter(isRecord)
      .map((entry) => ({
        date: asString(entry.date, ''),
        label: asString(entry.label, asString(entry.date, '').slice(-5)),
        count: asNumber(entry.count, asNumber(entry.chats, 0)),
        ragCount: typeof entry.ragCount === 'number' ? entry.ragCount : undefined,
      })),
    topTopics: rawTopics
      .filter(isRecord)
      .map((entry) => ({
        topic: asString(entry.topic, asString(entry.name, 'Khác')),
        count: asNumber(entry.count, 0),
        percentage: typeof entry.percentage === 'number' ? entry.percentage : undefined,
      })),
    updatedAt: asString(raw.updatedAt, new Date().toISOString()),
  };
}

function normalizeSettings(raw: unknown): HubSettings {
  const base = getLocalSettings();
  if (!isRecord(raw)) return base;
  const source = isRecord(raw.settings) ? raw.settings : raw;
  const defaultLanguage: Language = source.defaultLanguage === 'en' ? 'en' : 'vi';

  return {
    assistantName: asString(source.assistantName, base.assistantName),
    greetingVi: asString(source.greetingVi, base.greetingVi),
    greetingEn: asString(source.greetingEn, base.greetingEn),
    hotline: asString(source.hotline, base.hotline),
    zaloUrl: asString(source.zaloUrl, base.zaloUrl),
    email: asString(source.email, base.email),
    brandTagline: asString(source.brandTagline, base.brandTagline),
    defaultLanguage,
    updatedAt: asString(source.updatedAt, new Date().toISOString()),
  };
}

export async function fetchHealth(): Promise<HealthStatus> {
  try {
    const raw = await fetchJson('/api/health', { method: 'GET' }, 4500);
    if (!isRecord(raw)) return getLocalHealth();
    const geminiConfigured = Boolean(raw.geminiConfigured ?? raw.gemini ?? raw.hasGemini);
    const qdrantConfigured = Boolean(raw.qdrantConfigured ?? raw.qdrant ?? raw.hasQdrant);
    const inferredMode: AiMode = qdrantConfigured && geminiConfigured
      ? 'rag'
      : geminiConfigured
        ? 'direct'
        : 'local';

    return {
      status: raw.status === 'degraded' ? 'degraded' : 'ok',
      mode: asAiMode(raw.mode, inferredMode),
      geminiConfigured,
      qdrantConfigured,
      qdrantCollection: typeof raw.qdrantCollection === 'string' ? raw.qdrantCollection : undefined,
      knowledgeDocs: typeof raw.knowledgeDocs === 'number' ? raw.knowledgeDocs : undefined,
      version: typeof raw.version === 'string' ? raw.version : undefined,
      timestamp: asString(raw.timestamp, new Date().toISOString()),
      offline: false,
    };
  } catch {
    return getLocalHealth();
  }
}

export async function sendChat(
  message: string,
  lang: Language,
  sessionId?: string,
): Promise<ChatResponse> {
  try {
    const raw = await fetchJson('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, lang, sessionId }),
    }, 18000);

    if (!isRecord(raw) || typeof raw.reply !== 'string') {
      return generateLocalReply(message, lang);
    }

    const sources = Array.isArray(raw.sources)
      ? raw.sources.filter(isRecord).map((src) => ({
          id: typeof src.id === 'string' ? src.id : undefined,
          title: asString(src.title, asString(src.filename, 'Knowledge Source')),
          filename: typeof src.filename === 'string' ? src.filename : undefined,
          snippet: typeof src.snippet === 'string' ? src.snippet : undefined,
          score: typeof src.score === 'number' ? src.score : undefined,
          chunkIndex: typeof src.chunkIndex === 'number' ? src.chunkIndex : undefined,
        }))
      : [];

    return {
      reply: raw.reply,
      sources,
      mode: asAiMode(raw.mode, 'local'),
      latencyMs: asNumber(raw.latencyMs, 0),
      fallback: Boolean(raw.fallback),
    };
  } catch {
    return generateLocalReply(message, lang);
  }
}

export async function fetchKnowledge(): Promise<KnowledgeDoc[]> {
  try {
    const raw = await fetchJson('/api/knowledge', { method: 'GET' });
    const list = Array.isArray(raw)
      ? raw
      : isRecord(raw) && Array.isArray(raw.docs)
        ? raw.docs
        : isRecord(raw) && Array.isArray(raw.items)
          ? raw.items
          : isRecord(raw) && Array.isArray(raw.documents)
            ? raw.documents
            : [];
    const normalized = list.map(normalizeKnowledgeDoc).filter((doc): doc is KnowledgeDoc => doc !== null);
    return normalized.length > 0 ? normalized : getLocalKnowledge();
  } catch {
    return getLocalKnowledge();
  }
}

export async function addKnowledge(payload: AddKnowledgePayload): Promise<KnowledgeDoc> {
  try {
    const raw = await fetchJson('/api/knowledge', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const candidate = isRecord(raw) && isRecord(raw.doc)
      ? raw.doc
      : isRecord(raw) && isRecord(raw.item)
        ? raw.item
        : raw;
    const normalized = normalizeKnowledgeDoc(candidate);
    if (normalized) return normalized;
    return addLocalKnowledge(payload);
  } catch {
    return addLocalKnowledge(payload);
  }
}

export async function deleteKnowledge(id: string): Promise<{ ok: boolean; id: string }> {
  try {
    await fetchJson(`/api/knowledge/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { ok: true, id };
  } catch {
    return deleteLocalKnowledge(id);
  }
}

export async function fetchLeads(): Promise<LeadItem[]> {
  try {
    const raw = await fetchJson('/api/leads', { method: 'GET' });
    const list = Array.isArray(raw)
      ? raw
      : isRecord(raw) && Array.isArray(raw.leads)
        ? raw.leads
        : isRecord(raw) && Array.isArray(raw.items)
          ? raw.items
          : [];
    return list.map(normalizeLead).filter((lead): lead is LeadItem => lead !== null);
  } catch {
    return getLocalLeads();
  }
}

export async function createLead(payload: CreateLeadPayload): Promise<LeadItem> {
  try {
    const raw = await fetchJson('/api/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const candidate = isRecord(raw) && isRecord(raw.lead)
      ? raw.lead
      : isRecord(raw) && isRecord(raw.item)
        ? raw.item
        : raw;
    const normalized = normalizeLead(candidate);
    if (normalized) return normalized;
    return createLocalLead(payload);
  } catch {
    return createLocalLead(payload);
  }
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<LeadItem> {
  try {
    const raw = await fetchJson(`/api/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const candidate = isRecord(raw) && isRecord(raw.lead)
      ? raw.lead
      : isRecord(raw) && isRecord(raw.item)
        ? raw.item
        : raw;
    const normalized = normalizeLead(candidate);
    if (normalized) return normalized;
    return updateLocalLeadStatus(id, status);
  } catch {
    return updateLocalLeadStatus(id, status);
  }
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  try {
    const raw = await fetchJson('/api/analytics', { method: 'GET' });
    return normalizeAnalytics(raw);
  } catch {
    return getLocalAnalytics();
  }
}

export async function fetchSettings(): Promise<HubSettings> {
  try {
    const raw = await fetchJson('/api/settings', { method: 'GET' });
    return normalizeSettings(raw);
  } catch {
    return getLocalSettings();
  }
}

export async function saveSettings(settings: Partial<HubSettings>): Promise<HubSettings> {
  try {
    const raw = await fetchJson('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    const saved = normalizeSettings(raw);
    saveLocalSettings(saved);
    return saved;
  } catch {
    return saveLocalSettings(settings);
  }
}
