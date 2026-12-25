import { BRAND } from '../data/brand';
import type {
  AddKnowledgePayload,
  AnalyticsSummary,
  ChatResponse,
  ChatSource,
  CreateLeadPayload,
  HealthStatus,
  HubSettings,
  KnowledgeDoc,
  Language,
  LeadItem,
  LeadStatus,
} from '../types/hub';

const KEYS = {
  knowledge: 'gp_hub_knowledge_v1',
  leads: 'gp_hub_leads_v1',
  settings: 'gp_hub_settings_v1',
  analytics: 'gp_hub_analytics_v1',
} as const;

const SEED_DOCS: KnowledgeDoc[] = [
  {
    id: 'seed-profile',
    title: 'Hồ sơ năng lực GP DIGITAL',
    filename: '01-profile.md',
    content: `# GP DIGITAL — ${BRAND.founder}

GP DIGITAL là studio phát triển sản phẩm số do **${BRAND.founder}** sáng lập tại Việt Nam.
- **Kinh nghiệm:** ${BRAND.stats.experience} năm thực chiến phát triển web & tích hợp AI.
- **Dự án hoàn thành:** ${BRAND.stats.projects} dự án thực tế cho thương hiệu & cá nhân.
- **Khách hàng đồng hành:** ${BRAND.stats.clients} khách hàng hài lòng.
- **Lĩnh vực chính:** Thiết kế Website hiện đại (React, TypeScript, Tailwind, Next.js), AI Chatbot RAG (Gemini + Qdrant), Landing Page chuyển đổi cao và tự động hóa quy trình.
- **Liên hệ:** Hotline/Zalo ${BRAND.phoneDisplay} (${BRAND.zaloUrl}), Email ${BRAND.email}.`,
    charCount: 498,
    chunkCount: 2,
    updatedAt: '2026-12-20T08:00:00.000Z',
    isBuiltin: true,
    source: 'builtin',
  },
  {
    id: 'seed-projects',
    title: 'Dự án tiêu biểu & Tech Stack',
    filename: '02-projects.md',
    content: `# Dự án tiêu biểu GP DIGITAL

1. **GP Digital Portfolio & AI Hub**
   - Stack: React 19, Vite 6, TypeScript, Tailwind v4, Framer Motion, Qdrant Cloud, Gemini 2.0 Flash.
   - Tính năng: Giao diện Dark Navy / Electric Cyan / Metallic Gold, trợ lý AI RAG 3 tầng, quản lý tri thức, CRM leads và thống kê.
2. **Landing Page chuyển đổi & Booking Flow**
   - Tối ưu Core Web Vitals, chuẩn SEO kỹ thuật, tốc độ tải nhanh trên mobile.
3. **Hệ thống AI Assistant tích hợp Website**
   - Nhúng nhanh qua widget/iframe, hỗ trợ đa ngôn ngữ Việt / Anh, chuyển tiếp khách hàng sang Zalo/Hotline 1 chạm.`,
    charCount: 540,
    chunkCount: 2,
    updatedAt: '2026-12-21T10:30:00.000Z',
    isBuiltin: true,
    source: 'builtin',
  },
  {
    id: 'seed-faq',
    title: 'FAQ & Quy trình triển khai',
    filename: '03-faq-and-process.md',
    content: `# Quy trình 4 bước của GP DIGITAL

1. **Khám phá & Tư vấn (1–2 ngày):** Trao đổi mục tiêu, khách hàng mục tiêu, phạm vi tính năng qua Zalo hoặc cuộc gọi.
2. **Thiết kế UI/UX & Prototype (2–4 ngày):** Lên wireframe, bảng màu, trải nghiệm desktop & mobile.
3. **Lập trình & Tích hợp AI (5–14 ngày):** Code sạch, tối ưu tốc độ, tích hợp chatbot RAG, biểu mẫu leads.
4. **Kiểm thử, Bàn giao & Hỗ trợ:** Triển khai lên Vercel/Netlify/VPS/Docker, hướng dẫn sử dụng và đồng hành sau bàn giao.

Hỗ trợ trực tiếp: Zalo ${BRAND.phoneDisplay} | Email ${BRAND.email}.`,
    charCount: 512,
    chunkCount: 2,
    updatedAt: '2026-12-22T14:00:00.000Z',
    isBuiltin: true,
    source: 'builtin',
  },
  {
    id: 'seed-pricing',
    title: 'Dịch vụ & Báo giá tham khảo',
    filename: '04-services-pricing.md',
    content: `# Gói dịch vụ tham khảo

- **Landing Page / Portfolio chuẩn chuyển đổi:** Thiết kế riêng, responsive, chuẩn SEO, form liên hệ/Zalo. Báo giá theo độ phức tạp.
- **Website Doanh nghiệp / Product Hub:** Đa trang, CMS/quản trị nội dung, tối ưu hiệu suất & bảo mật.
- **AI Chatbot RAG theo tài liệu riêng:** Tích hợp Gemini + Qdrant Cloud, trả lời 24/7 theo dữ liệu nội bộ, lưu Leads CRM.
- Liên hệ **${BRAND.founder}** qua Zalo **${BRAND.phoneDisplay}** hoặc email **${BRAND.email}** để nhận báo giá chính xác theo nhu cầu thực tế.`,
    charCount: 492,
    chunkCount: 2,
    updatedAt: '2026-12-23T09:15:00.000Z',
    isBuiltin: true,
    source: 'builtin',
  },
];

const SEED_LEADS: LeadItem[] = [
  {
    id: 'lead-seed-1',
    name: 'Trần Minh Khôi',
    contact: '0908 442 118',
    channel: 'Zalo',
    topic: 'Website Doanh nghiệp + AI Chatbot',
    note: 'Quan tâm tích hợp trợ lý AI trả lời báo giá dịch vụ nội thất 24/7.',
    status: 'qualified',
    createdAt: '2026-12-24T09:20:00.000Z',
  },
  {
    id: 'lead-seed-2',
    name: 'Lê Thảo Vy',
    contact: 'thaovy.studio@gmail.com',
    channel: 'Email',
    topic: 'Landing Page chuyển đổi cao',
    note: 'Cần giao diện tối giản, tốc độ nhanh để chạy chiến dịch quý I.',
    status: 'contacted',
    createdAt: '2026-12-23T15:45:00.000Z',
  },
  {
    id: 'lead-seed-3',
    name: 'Phạm Quốc Bảo',
    contact: '0932 771 504',
    channel: 'Chat Hub',
    topic: 'RAG Knowledge Assistant',
    note: 'Muốn tải tài liệu Markdown nội bộ lên Qdrant cho đội ngũ CSKH.',
    status: 'new',
    createdAt: '2026-12-25T08:10:00.000Z',
  },
];

const DEFAULT_SETTINGS: HubSettings = {
  assistantName: 'GP Digital AI',
  greetingVi: `Xin chào! Tôi là trợ lý AI của **${BRAND.name}** (${BRAND.founder}). Tôi có thể tư vấn về dịch vụ thiết kế website, AI Chatbot RAG, dự án tiêu biểu và kết nối nhanh qua Zalo/Hotline.`,
  greetingEn: `Hello! I'm the AI Assistant for **${BRAND.name}** (${BRAND.founder}). Ask me about web engineering, custom RAG AI assistants, featured projects, or booking a consultation.`,
  hotline: BRAND.phoneDisplay,
  zaloUrl: BRAND.zaloUrl,
  email: BRAND.email,
  brandTagline: BRAND.taglineVi,
  defaultLanguage: 'vi',
  updatedAt: '2026-12-25T08:00:00.000Z',
};

const SEED_ANALYTICS: AnalyticsSummary = {
  totalChats: 148,
  avgLatencyMs: 640,
  ragHitRate: 86,
  totalLeads: 3,
  totalKnowledgeDocs: 4,
  modeBreakdown: {
    rag: 112,
    direct: 22,
    local: 14,
  },
  dailyChats: [
    { date: '2026-12-19', label: 'T7', count: 16, ragCount: 13 },
    { date: '2026-12-20', label: 'CN', count: 19, ragCount: 15 },
    { date: '2026-12-21', label: 'T2', count: 24, ragCount: 20 },
    { date: '2026-12-22', label: 'T3', count: 21, ragCount: 17 },
    { date: '2026-12-23', label: 'T4', count: 27, ragCount: 22 },
    { date: '2026-12-24', label: 'T5', count: 23, ragCount: 18 },
    { date: '2026-12-25', label: 'T6', count: 18, ragCount: 14 },
  ],
  topTopics: [
    { topic: 'Báo giá & Gói dịch vụ', count: 46, percentage: 31 },
    { topic: 'AI Chatbot RAG / Qdrant', count: 38, percentage: 26 },
    { topic: 'Thiết kế Website & Landing Page', count: 32, percentage: 22 },
    { topic: 'Quy trình làm việc & Timeline', count: 19, percentage: 13 },
    { topic: 'Liên hệ Zalo / Tư vấn 1:1', count: 13, percentage: 8 },
  ],
  updatedAt: new Date().toISOString(),
};

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readStorage<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

function makeSlugFilename(title: string): string {
  const clean = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${clean || 'document'}.md`;
}

export function estimateChunks(content: string): number {
  return Math.max(1, Math.ceil(content.trim().length / 700));
}

export function getLocalHealth(): HealthStatus {
  const docs = getLocalKnowledge();
  return {
    status: 'offline',
    mode: 'local',
    geminiConfigured: false,
    qdrantConfigured: false,
    knowledgeDocs: docs.length,
    version: '1.0.0-static',
    timestamp: new Date().toISOString(),
    offline: true,
  };
}

export function getLocalKnowledge(): KnowledgeDoc[] {
  const saved = readStorage<KnowledgeDoc[]>(KEYS.knowledge, []);
  if (saved.length > 0) return saved;
  writeStorage(KEYS.knowledge, SEED_DOCS);
  return SEED_DOCS;
}

export function addLocalKnowledge(payload: AddKnowledgePayload): KnowledgeDoc {
  const docs = getLocalKnowledge();
  const title = payload.title.trim() || 'Tài liệu mới';
  const content = payload.content.trim();
  const doc: KnowledgeDoc = {
    id: `custom-${Date.now()}`,
    title,
    filename: payload.filename?.trim() || makeSlugFilename(title),
    content,
    charCount: content.length,
    chunkCount: estimateChunks(content),
    updatedAt: new Date().toISOString(),
    isBuiltin: false,
    source: 'custom',
  };
  writeStorage(KEYS.knowledge, [doc, ...docs]);
  return doc;
}

export function deleteLocalKnowledge(id: string): { ok: boolean; id: string } {
  const docs = getLocalKnowledge();
  const filtered = docs.filter((doc) => doc.id !== id);
  writeStorage(KEYS.knowledge, filtered);
  return { ok: true, id };
}

export function getLocalLeads(): LeadItem[] {
  const saved = readStorage<LeadItem[]>(KEYS.leads, []);
  if (saved.length > 0) return saved;
  writeStorage(KEYS.leads, SEED_LEADS);
  return SEED_LEADS;
}

export function createLocalLead(payload: CreateLeadPayload): LeadItem {
  const leads = getLocalLeads();
  const lead: LeadItem = {
    id: `lead-${Date.now()}`,
    name: payload.name.trim(),
    contact: payload.contact.trim(),
    channel: payload.channel.trim() || 'Chat Hub',
    topic: payload.topic.trim() || 'Tư vấn giải pháp',
    note: payload.note.trim(),
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  writeStorage(KEYS.leads, [lead, ...leads]);
  return lead;
}

export function updateLocalLeadStatus(id: string, status: LeadStatus): LeadItem {
  const leads = getLocalLeads();
  let updated: LeadItem | undefined;
  const next = leads.map((lead) => {
    if (lead.id !== id) return lead;
    updated = { ...lead, status, updatedAt: new Date().toISOString() };
    return updated;
  });
  writeStorage(KEYS.leads, next);
  if (!updated) {
    throw new Error(`Lead ${id} not found`);
  }
  return updated;
}

export function getLocalSettings(): HubSettings {
  const saved = readStorage<Partial<HubSettings> | null>(KEYS.settings, null);
  return {
    ...DEFAULT_SETTINGS,
    ...(saved ?? {}),
  };
}

export function saveLocalSettings(patch: Partial<HubSettings>): HubSettings {
  const merged: HubSettings = {
    ...getLocalSettings(),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  writeStorage(KEYS.settings, merged);
  return merged;
}

export function getLocalAnalytics(): AnalyticsSummary {
  const saved = readStorage<AnalyticsSummary>(KEYS.analytics, SEED_ANALYTICS);
  const leads = getLocalLeads();
  const docs = getLocalKnowledge();
  return {
    ...saved,
    totalLeads: leads.length,
    totalKnowledgeDocs: docs.length,
    updatedAt: new Date().toISOString(),
  };
}

function recordLocalChatMetric(latencyMs: number): void {
  const current = getLocalAnalytics();
  const daily = current.dailyChats.map((item, idx, arr) =>
    idx === arr.length - 1 ? { ...item, count: item.count + 1 } : item,
  );
  const next: AnalyticsSummary = {
    ...current,
    totalChats: current.totalChats + 1,
    avgLatencyMs: Math.round((current.avgLatencyMs * 9 + latencyMs) / 10),
    modeBreakdown: {
      ...current.modeBreakdown,
      local: current.modeBreakdown.local + 1,
    },
    dailyChats: daily,
    updatedAt: new Date().toISOString(),
  };
  writeStorage(KEYS.analytics, next);
}

function scoreDoc(query: string, doc: KnowledgeDoc): number {
  const normalizedQuery = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  const normalizedContent = `${doc.title} ${doc.filename} ${doc.content}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  const tokens = normalizedQuery
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);

  if (tokens.length === 0) return 0;

  let hits = 0;
  for (const token of tokens) {
    if (normalizedContent.includes(token)) hits += 1;
  }
  return hits / tokens.length;
}

export function generateLocalReply(message: string, lang: Language): ChatResponse {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const q = message.toLowerCase();
  const docs = getLocalKnowledge();

  const ranked = docs
    .map((doc) => ({ doc, score: scoreDoc(message, doc) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const sources: ChatSource[] = ranked.map(({ doc, score }) => ({
    id: doc.id,
    title: doc.title,
    filename: doc.filename,
    score: Math.min(0.95, Math.max(0.45, Number((0.42 + score * 0.5).toFixed(2)))),
    snippet: doc.content.slice(0, 140).replace(/\n+/g, ' ').trim(),
  }));

  let reply: string;

  const isPricing = /gia|bao gia|chi phi|price|pricing|cost|budget|goi/i.test(q);
  const isProject = /du an|portfolio|stack|cong nghe|project|case|react|next|qdrant/i.test(q);
  const isContact = /lien he|zalo|hotline|email|facebook|linkedin|sdt|phone|call|tu van|book/i.test(q);
  const isProcess = /quy trinh|timeline|bao lau|process|workflow|step|buoc/i.test(q);
  const isService = /dich vu|lam duoc|chatbot|website|landing|service|ai|rag/i.test(q);

  if (lang === 'en') {
    if (isContact) {
      reply = [
        `You can reach **${BRAND.founder} (${BRAND.name})** directly through:`,
        `- **Hotline / Zalo:** [${BRAND.phoneDisplay}](${BRAND.zaloUrl})`,
        `- **Email:** [${BRAND.email}](${BRAND.emailHref})`,
        `- **LinkedIn:** [Gia Phát LinkedIn](${BRAND.linkedinUrl})`,
        `- **Facebook:** [GP DIGITAL Facebook](${BRAND.facebookUrl})`,
        ``,
        `Or click **Save as Lead** below so we can follow up with a tailored plan.`,
      ].join('\n');
    } else if (isPricing) {
      reply = [
        `Here are **${BRAND.name}**'s flexible engagement options:`,
        `- **Conversion Landing Page / Portfolio:** Custom UI/UX, mobile-first, SEO-ready, direct Zalo/form capture.`,
        `- **Business Website / Product Hub:** Multi-page architecture, fast React/Next.js frontend, CMS/admin workflows.`,
        `- **Custom RAG AI Assistant Hub:** Gemini + Qdrant Cloud powered by your Markdown/PDF docs with Leads CRM.`,
        ``,
        `Message us on [Zalo ${BRAND.phoneDisplay}](${BRAND.zaloUrl}) for an accurate quote based on your scope.`,
      ].join('\n');
    } else if (isProject) {
      reply = [
        `Featured work by **${BRAND.founder}** (${BRAND.stats.projects} delivered projects, ${BRAND.stats.clients} clients):`,
        `- **GP Digital AI Assistant Hub:** React 19, Vite 6, TypeScript, Tailwind v4, Framer Motion, Qdrant Cloud & Gemini 2.0 Flash.`,
        `- **High-converting Brand Landing Pages:** Dark-tech aesthetic, responsive layouts, optimized Core Web Vitals.`,
        `- **Embeddable AI Chatbot Widgets:** Bilingual VI/EN Q&A with instant Zalo/Hotline handoff.`,
      ].join('\n');
    } else if (isProcess) {
      reply = [
        `Our **4-step delivery workflow**:`,
        `- **1. Discovery (1–2 days):** Goals, audience, and feature scope.`,
        `- **2. UI/UX Prototype (2–4 days):** Desktop & mobile design alignment.`,
        `- **3. Engineering & AI Integration (5–14 days):** Clean TypeScript code, RAG setup, lead flows.`,
        `- **4. Launch & Support:** Deploy to Vercel, Netlify, Docker, or VPS with handover docs.`,
      ].join('\n');
    } else {
      reply = [
        `**${BRAND.name}** — led by **${BRAND.founder}** — builds modern web experiences and intelligent AI assistants:`,
        `- **Web & Landing Page Engineering:** React, TypeScript, Tailwind, high conversion & fast load speed.`,
        `- **AI Chatbot RAG:** Grounded answers from your own knowledge base (Qdrant + Gemini) with 24/7 lead capture.`,
        `- **Automation & Integrations:** Zalo, Email, CRM lead syncing & embeddable widgets.`,
        ``,
        `Need a recommendation? Connect via [Zalo ${BRAND.phoneDisplay}](${BRAND.zaloUrl}) or click **Save as Lead**.`,
      ].join('\n');
    }
  } else {
    if (isContact) {
      reply = [
        `Bạn có thể kết nối trực tiếp với **${BRAND.founder} (${BRAND.name})** qua các kênh sau:`,
        `- **Hotline / Zalo:** [${BRAND.phoneDisplay}](${BRAND.zaloUrl})`,
        `- **Email:** [${BRAND.email}](${BRAND.emailHref})`,
        `- **Facebook:** [Trang Facebook GP DIGITAL](${BRAND.facebookUrl})`,
        `- **LinkedIn:** [Hồ sơ Gia Phát](${BRAND.linkedinUrl})`,
        ``,
        `Hoặc bấm **Lưu thành Lead** ngay trong khung chat để Gia Phát chủ động liên hệ tư vấn cho bạn.`,
      ].join('\n');
    } else if (isPricing) {
      reply = [
        `Các gói dịch vụ tham khảo tại **${BRAND.name}**:`,
        `- **Landing Page / Portfolio chuyển đổi cao:** Thiết kế riêng, chuẩn mobile & SEO, tích hợp nút gọi/Zalo.`,
        `- **Website Doanh nghiệp / Product Hub:** Đa trang, tối ưu hiệu năng, bảo mật và dễ mở rộng.`,
        `- **Trợ lý AI Chatbot RAG:** Đọc dữ liệu nội bộ (Qdrant + Gemini), trả lời 24/7, lưu Leads CRM & báo cáo Analytics.`,
        ``,
        `Chi phí sẽ được tối ưu theo phạm vi thực tế. Nhắn [Zalo ${BRAND.phoneDisplay}](${BRAND.zaloUrl}) để nhận báo giá chi tiết trong ngày.`,
      ].join('\n');
    } else if (isProject) {
      reply = [
        `Một số dự án & nền tảng tiêu biểu của **${BRAND.founder}** (${BRAND.stats.projects} dự án, ${BRAND.stats.clients} khách hàng):`,
        `- **GP Digital AI Assistant Hub:** React 19, TypeScript, Vite 6, Tailwind v4, Framer Motion, Qdrant Cloud & Gemini 2.0 Flash.`,
        `- **Website & Landing Page thương hiệu:** Phong cách hiện đại, tối ưu tốc độ tải và tỷ lệ chuyển đổi.`,
        `- **Trợ lý AI đa kênh:** Hỗ trợ tiếng Việt / tiếng Anh, trích nguồn RAG minh bạch và chuyển tiếp Zalo 1 chạm.`,
      ].join('\n');
    } else if (isProcess) {
      reply = [
        `Quy trình làm việc **4 bước rõ ràng** tại **${BRAND.name}**:`,
        `- **Bước 1 — Khám phá & Tư vấn (1–2 ngày):** Thống nhất mục tiêu, tính năng và phong cách.`,
        `- **Bước 2 — Thiết kế UI/UX (2–4 ngày):** Hoàn thiện bản mẫu desktop & mobile.`,
        `- **Bước 3 — Lập trình & Tích hợp AI (5–14 ngày):** Code chuẩn TypeScript, kết nối chatbot RAG & form leads.`,
        `- **Bước 4 — Kiểm thử & Bàn giao:** Deploy lên Vercel / Netlify / Docker / VPS và đồng hành sau khi chạy.`,
      ].join('\n');
    } else if (isService) {
      reply = [
        `**${BRAND.name}** tập trung vào 3 nhóm giải pháp chính:`,
        `- **Thiết kế Website & Landing Page:** Giao diện dark/light cao cấp, responsive, chuẩn SEO và tối ưu chuyển đổi.`,
        `- **AI Chatbot RAG theo tài liệu riêng:** Kết nối Gemini + Qdrant Cloud để trả lời chính xác theo dữ liệu doanh nghiệp.`,
        `- **Tự động hóa & Widget nhúng:** Thu thập khách hàng tiềm năng (Leads CRM), tích hợp Zalo/Email và nhúng vào mọi website.`,
        ``,
        `Bạn đang quan tâm đến giải pháp nào? Tôi có thể tư vấn sâu hơn hoặc kết nối ngay qua [Zalo ${BRAND.phoneDisplay}](${BRAND.zaloUrl}).`,
      ].join('\n');
    } else {
      const matchedSnippet =
        ranked[0]?.doc.content
          .replace(/^#+\s*/gm, '')
          .split('\n')
          .filter(Boolean)
          .slice(0, 3)
          .join('\n- ') ?? '';
      reply = [
        `Cảm ơn bạn đã liên hệ **${BRAND.name}** (**${BRAND.founder}**).`,
        matchedSnippet
          ? `Thông tin liên quan từ cơ sở tri thức:\n- ${matchedSnippet}`
          : `Tôi có thể hỗ trợ bạn tìm hiểu về **dịch vụ thiết kế website**, **AI Chatbot RAG**, **dự án tiêu biểu**, **báo giá & quy trình** hoặc **kết nối trực tiếp Zalo/Hotline**.`,
        ``,
        `Cần tư vấn nhanh 1:1? Liên hệ [Zalo ${BRAND.phoneDisplay}](${BRAND.zaloUrl}) hoặc email [${BRAND.email}](${BRAND.emailHref}).`,
      ].join('\n');
    }
  }

  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const latencyMs = Math.max(120, Math.round(endedAt - startedAt + 180));
  recordLocalChatMetric(latencyMs);

  return {
    reply,
    sources,
    mode: 'local',
    latencyMs,
    fallback: true,
  };
}
