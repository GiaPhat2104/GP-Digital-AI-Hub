import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE_DIR = path.join(ROOT, 'knowledge');

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'gp-digital-data')
  : path.join(ROOT, 'data');

const CUSTOM_KNOWLEDGE_FILE = path.join(DATA_DIR, 'custom-knowledge.json');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');

const EMBED_MODEL = 'gemini-embedding-001';
const CHAT_MODEL = 'gemini-2.0-flash';
const VECTOR_SIZE = 768;

const DEFAULT_SETTINGS = {
  assistantName: 'GP Digital AI',
  brandName: 'GP DIGITAL',
  founderName: 'Nguyễn Phan Gia Phát',
  tagline: 'Build • Code • Innovate',
  greetingVi:
    'Xin chào! Tôi là trợ lý AI chính thức của **GP DIGITAL** (Nguyễn Phan Gia Phát). Bạn cần tư vấn về thiết kế website, dự án nổi bật, trợ lý AI Qdrant RAG hay báo giá?',
  greetingEn:
    'Hello! I am the official AI assistant for **GP DIGITAL** (Nguyễn Phan Gia Phát). Ask me about web development, featured projects, Qdrant RAG AI assistants, or project pricing.',
  hotline: '0915 478 788',
  zaloUrl: 'https://zalo.me/0915478788',
  email: 'phatgia210406@gmail.com',
  facebookUrl: 'https://www.facebook.com/share/1Fe2fcXYem/?mibextid=wwXIfr',
  linkedinUrl: 'https://www.linkedin.com/in/gia-ph%C3%A1t-212229449/',
  defaultLang: 'vi',
  updatedAt: '2026-12-25T12:00:00.000Z',
};

const SEED_LEADS = [
  {
    id: 'lead_seed_1',
    name: 'Trần Minh Khôi',
    contact: '0908 112 334',
    channel: 'zalo',
    topic: 'Trợ lý AI & Qdrant RAG',
    note: 'Cần chatbot tư vấn dịch vụ nha khoa đọc bảng giá Markdown.',
    status: 'qualified',
    createdAt: '2026-12-22T08:15:00.000Z',
    updatedAt: '2026-12-23T09:30:00.000Z',
  },
  {
    id: 'lead_seed_2',
    name: 'Lê Hoàng Thảo',
    contact: 'thao.le@studio-example.vn',
    channel: 'email',
    topic: 'Website Thương hiệu',
    note: 'Muốn làm landing page dark UI giới thiệu studio kiến trúc.',
    status: 'contacted',
    createdAt: '2026-12-23T14:20:00.000Z',
    updatedAt: '2026-12-24T04:10:00.000Z',
  },
  {
    id: 'lead_seed_3',
    name: 'Phạm Đức Anh',
    contact: '0932 556 789',
    channel: 'phone',
    topic: 'Dashboard & CRM',
    note: 'Cần bảng theo dõi KPI bán hàng thay thế file Excel.',
    status: 'new',
    createdAt: '2026-12-24T10:05:00.000Z',
    updatedAt: '2026-12-24T10:05:00.000Z',
  },
  {
    id: 'lead_seed_4',
    name: 'Nguyễn Thu Hà',
    contact: '0919 884 201',
    channel: 'zalo',
    topic: 'Website Đặt lịch',
    note: 'Đặt lịch tư vấn & nhận thông báo khách mới qua Zalo.',
    status: 'closed',
    createdAt: '2026-12-19T06:40:00.000Z',
    updatedAt: '2026-12-21T11:00:00.000Z',
  },
];

const DEMO_BASELINE = {
  totalChats: 124,
  totalLatencyMs: 124 * 138,
  modes: { rag: 78, direct: 24, local: 22 },
  dailyOffsets: [12, 18, 15, 21, 19, 24, 15],
  topics: {
    'Trợ lý AI & Qdrant RAG': 42,
    'Dịch vụ & Báo giá': 34,
    'Dự án nổi bật': 26,
    'Liên hệ & Zalo': 14,
    'Quy trình triển khai': 8,
  },
};

const VALID_STATUSES = new Set(['new', 'contacted', 'qualified', 'closed']);
const VALID_CHANNELS = new Set(['zalo', 'email', 'phone', 'web']);

export function loadEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.join(ROOT, filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore unreadable env files
    }
  }
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDataDir();
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    fs.writeFileSync(filePath, payload, 'utf8');
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
  }
}

function extractTitle(content, fallback) {
  const match = String(content || '').match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

function chunkMarkdown(rawText, sourceName) {
  const raw = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];
  const docTitle = extractTitle(raw, sourceName.replace(/\.(md|txt)$/i, ''));
  const sections = raw.split(/\n(?=##\s+)/g);
  const chunks = [];

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed || (trimmed.startsWith('# ') && !trimmed.includes('\n'))) continue;
    const headingMatch = trimmed.match(/^##\s+(.+)$/m);
    const title = headingMatch ? headingMatch[1].trim() : docTitle;
    const body = trimmed.replace(/^#+\s+.+\n?/, '').trim();
    if (!body || body.length < 20) continue;

    const paragraphs = body.split(/\n{2,}/);
    let buffer = '';
    for (const para of paragraphs) {
      const next = buffer ? `${buffer}\n\n${para}` : para;
      if (next.length > 900 && buffer) {
        chunks.push({ title, docTitle, source: sourceName, text: `${title}\n${buffer}` });
        buffer = para;
      } else {
        buffer = next;
      }
    }
    if (buffer) {
      chunks.push({ title, docTitle, source: sourceName, text: `${title}\n${buffer}` });
    }
  }

  if (chunks.length === 0 && raw.length >= 20) {
    for (let i = 0; i < raw.length; i += 850) {
      const slice = raw.slice(i, i + 900).trim();
      if (slice) {
        chunks.push({ title: docTitle, docTitle, source: sourceName, text: `${docTitle}\n${slice}` });
      }
    }
  }

  return chunks;
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'va',
  'la',
  'cua',
  'co',
  'cho',
  'voi',
  'toi',
  'ban',
  'minh',
  'nhung',
  'cac',
  'nay',
  'the',
  'nao',
  'khong',
  'duoc',
  'trong',
  'mot',
  've',
  'xin',
  'chao',
  'the',
  'and',
  'for',
  'with',
  'how',
  'what',
  'who',
  'you',
  'your',
  'are',
  'can',
  'about',
  'this',
  'that',
]);

function tokenize(text) {
  return normalizeText(text)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function sanitizeFilename(input, fallbackTitle) {
  const base = String(input || fallbackTitle || 'custom-doc')
    .replace(/\\/g, '/')
    .split('/')
    .pop();
  const slug = normalizeText(base.replace(/\.(md|txt)$/i, ''))
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${slug || 'custom-doc'}.md`;
}

function loadCustomDocsRaw() {
  const list = readJson(CUSTOM_KNOWLEDGE_FILE, []);
  return Array.isArray(list) ? list : [];
}

export function loadKnowledgeDocs() {
  const docs = [];

  if (fs.existsSync(KNOWLEDGE_DIR)) {
    const files = fs
      .readdirSync(KNOWLEDGE_DIR)
      .filter((f) => /\.(md|txt)$/i.test(f))
      .sort();

    for (const file of files) {
      const fullPath = path.join(KNOWLEDGE_DIR, file);
      const content = fs.readFileSync(fullPath, 'utf8');
      const stat = fs.statSync(fullPath);
      const chunks = chunkMarkdown(content, file);
      docs.push({
        id: file,
        filename: file,
        title: extractTitle(content, file.replace(/\.(md|txt)$/i, '')),
        content,
        chars: content.length,
        charCount: content.length,
        chunks: chunks.length,
        chunkCount: chunks.length,
        source: 'builtin',
        isBuiltin: true,
        updatedAt: stat.mtime.toISOString(),
      });
    }
  }

  for (const item of loadCustomDocsRaw()) {
    const content = String(item.content || '');
    const filename = item.filename || `${item.id}.md`;
    const chunks = chunkMarkdown(content, filename);
    docs.push({
      id: item.id,
      filename,
      title: item.title || extractTitle(content, filename),
      content,
      chars: content.length,
      charCount: content.length,
      chunks: chunks.length,
      chunkCount: chunks.length,
      source: 'custom',
      isBuiltin: false,
      updatedAt: item.updatedAt || new Date().toISOString(),
    });
  }

  return docs;
}

export function addKnowledgeDoc({ title, content, filename }) {
  const cleanTitle = String(title || '').trim();
  const cleanContent = String(content || '').trim();
  if (!cleanTitle || !cleanContent) {
    throw new Error('Title and content are required');
  }
  if (cleanContent.length > 100000) {
    throw new Error('Document content exceeds 100,000 characters limit');
  }

  const safeFilename = sanitizeFilename(filename, cleanTitle);
  const id = `doc_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  const body = cleanContent.startsWith('#') ? cleanContent : `# ${cleanTitle}\n\n${cleanContent}`;

  const customDocs = loadCustomDocsRaw();
  const record = {
    id,
    filename: safeFilename,
    title: cleanTitle,
    content: body,
    updatedAt: now,
  };
  customDocs.unshift(record);
  writeJson(CUSTOM_KNOWLEDGE_FILE, customDocs);

  const chunkCount = chunkMarkdown(body, safeFilename).length;
  return {
    id,
    filename: safeFilename,
    title: cleanTitle,
    content: body,
    chars: body.length,
    charCount: body.length,
    chunks: chunkCount,
    chunkCount,
    source: 'custom',
    isBuiltin: false,
    updatedAt: now,
  };
}

export function deleteKnowledgeDoc(id) {
  const targetId = String(id || '').trim();
  if (!targetId) {
    return { deleted: false, status: 400, error: 'Missing document id' };
  }

  // Prevent deleting core built-in knowledge files
  if (fs.existsSync(path.join(KNOWLEDGE_DIR, path.basename(targetId)))) {
    return {
      deleted: false,
      status: 400,
      error: 'Built-in knowledge documents cannot be deleted',
    };
  }

  const customDocs = loadCustomDocsRaw();
  const next = customDocs.filter((d) => d.id !== targetId);
  if (next.length === customDocs.length) {
    return { deleted: false, status: 404, error: 'Document not found' };
  }
  writeJson(CUSTOM_KNOWLEDGE_FILE, next);
  return { deleted: true, id: targetId };
}

function getAllChunks() {
  return loadKnowledgeDocs().flatMap((doc) => chunkMarkdown(doc.content, doc.filename));
}

function scoreLocalChunks(query, limit = 4) {
  const normQuery = normalizeText(query);
  const queryTokens = tokenize(query);
  const chunks = getAllChunks();
  if (chunks.length === 0) return [];

  const scored = chunks.map((chunk) => {
    const normTitle = normalizeText(chunk.title);
    const normText = normalizeText(chunk.text);
    const normSource = normalizeText(chunk.source);
    let hits = 0;

    if (normQuery.length >= 4 && normText.includes(normQuery)) hits += 4;
    for (const token of queryTokens) {
      if (normTitle.includes(token)) hits += 2.6;
      else if (normSource.includes(token)) hits += 1.2;
      else if (normText.includes(token)) hits += 1.0;
    }

    // Domain synonym boosts for common VI/EN queries
    const boosts = [
      { keys: ['gia', 'chi phi', 'pricing', 'price', 'cost', 'quote', 'bao gia'], src: '04-services-pricing' },
      { keys: ['lien he', 'contact', 'zalo', 'sdt', 'phone', 'hotline', 'email', 'facebook', 'linkedin'], src: '01-profile' },
      { keys: ['du an', 'project', 'portfolio', 'san pham', 'showcase', 'commerce', 'dashboard'], src: '02-projects' },
      { keys: ['quy trinh', 'process', 'faq', 'thoi gian', 'timeline', 'bao hanh', 'rag', 'qdrant'], src: '03-faq-and-process' },
      { keys: ['dich vu', 'service', 'landing', 'website', 'web', 'chatbot'], src: '04-services-pricing' },
      { keys: ['ai', 'gia phat', 'founder', 'profile', 'kinh nghiem', 'experience', 'tech', 'cong nghe'], src: '01-profile' },
    ];
    for (const b of boosts) {
      if (b.keys.some((k) => normQuery.includes(k)) && chunk.source.includes(b.src)) {
        hits += 1.5;
      }
    }

    const denom = Math.max(queryTokens.length * 1.8, 3);
    const score = Math.min(0.96, Math.round((hits / denom) * 100) / 100);
    return { ...chunk, rawHits: hits, score };
  });

  return scored
    .filter((c) => c.rawHits > 0)
    .sort((a, b) => b.rawHits - a.rawHits)
    .slice(0, limit)
    .map(({ rawHits: _raw, ...rest }) => rest);
}

function classifyTopic(message) {
  const q = normalizeText(message);
  if (/rag|qdrant|chatbot|tro ly|assistant|gemini|llm|\bai\b/.test(q)) {
    return 'Trợ lý AI & Qdrant RAG';
  }
  if (/gia|chi phi|bao gia|pricing|price|cost|quote|dich vu|service/.test(q)) {
    return 'Dịch vụ & Báo giá';
  }
  if (/du an|project|portfolio|san pham|commerce|workflow|showcase/.test(q)) {
    return 'Dự án nổi bật';
  }
  if (/lien he|contact|zalo|email|hotline|sdt|phone|facebook|linkedin/.test(q)) {
    return 'Liên hệ & Zalo';
  }
  if (/quy trinh|process|thoi gian|timeline|bao hanh|faq/.test(q)) {
    return 'Quy trình triển khai';
  }
  return 'Tư vấn chung';
}

function buildLocalReply(message, lang, matchedChunks) {
  const settings = getSettings();
  const q = normalizeText(message);
  const isEn = lang === 'en';

  const contactLineVi = `\n\nBạn có thể trao đổi nhanh 1-1 qua **Zalo / Hotline ${settings.hotline}** (${settings.zaloUrl}) hoặc **Email ${settings.email}**.`;
  const contactLineEn = `\n\nReach out directly via **Zalo / Hotline ${settings.hotline}** (${settings.zaloUrl}) or **Email ${settings.email}**.`;

  if (/^(xin chao|chao|hello|hi|hey)\b/.test(q) && q.split(' ').length <= 4) {
    return isEn ? settings.greetingEn : settings.greetingVi;
  }

  if (/(lien he|contact|zalo|sdt|phone|hotline|email|facebook|linkedin)/.test(q)) {
    return isEn
      ? `Here are the official contact channels for **${settings.brandName} — ${settings.founderName}**:\n- **Hotline / Zalo:** ${settings.hotline} (${settings.zaloUrl})\n- **Email:** ${settings.email}\n- **Facebook:** ${settings.facebookUrl}\n- **LinkedIn:** ${settings.linkedinUrl}\n\nTypical response time is within **24 hours** (fastest via Zalo).`
      : `Kênh liên hệ chính thức của **${settings.brandName} — ${settings.founderName}**:\n- **Hotline / Zalo (nhanh nhất):** ${settings.hotline} (${settings.zaloUrl})\n- **Email:** ${settings.email}\n- **Facebook:** ${settings.facebookUrl}\n- **LinkedIn:** ${settings.linkedinUrl}\n\nSẵn sàng tư vấn dự án mới và phản hồi báo giá trong vòng **24 giờ**.`;
  }

  if (/(du an|project|portfolio|san pham|case study)/.test(q)) {
    return isEn
      ? `Featured projects built by **${settings.brandName}**:\n- **GP Digital AI Assistant Hub (2026):** 3-tier RAG AI hub using React 19, TypeScript, Node.js, Gemini & Qdrant (< 250ms optimized response).\n- **GP Commerce & Booking Platform (2025):** Next.js, Tailwind CSS, PostgreSQL — **98/100 Lighthouse**.\n- **GP Smart Workflow & Dashboard (2025):** React, TypeScript, Python, Docker — **3x faster** reporting.\n- **GP Studio Showcase System (2026):** Creative portfolio template running at **60 FPS**.${contactLineEn}`
      : `Các dự án tiêu biểu của **${settings.brandName}**:\n- **GP Digital AI Assistant Hub (2026):** Trợ lý AI đa kênh 3 tầng (Qdrant RAG + Gemini + Local Engine), quản lý kho tri thức & Leads CRM, phản hồi < 250ms.\n- **GP Commerce & Booking Platform (2025):** Website bán hàng & đặt lịch (Next.js, PostgreSQL) đạt **98/100 Lighthouse**.\n- **GP Smart Workflow & Dashboard (2025):** Hệ thống KPI & CRM (React, Python, Docker), tăng tốc báo cáo **gấp 3x**.\n- **GP Studio Showcase System (2026):** Portfolio sáng tạo mượt **60 FPS**, sẵn sàng deploy Vercel/Netlify.${contactLineVi}`;
  }

  if (/(gia|chi phi|bao gia|price|pricing|cost|quote|goi|dich vu|service)/.test(q)) {
    return isEn
      ? `**${settings.brandName}** offers clear, scoped pricing with no hidden fees:\n- **Brand Website & Landing Page:** 5–10 days (Dark/Light UI, responsive, SEO, Zalo handoff).\n- **Business / Booking Web App (Full Stack):** 2–4 weeks (React/Next.js, API, PostgreSQL).\n- **AI Assistant & Qdrant RAG System:** 2–4 weeks (Markdown knowledge base, Gemini + Qdrant 768-dim, CRM leads, iframe embed).\n- **Admin Dashboard / Internal SaaS:** 3–6 weeks (KPI charts, filtering, CSV export, Docker).\n\nShare your goal, features, and timeline to get a quote within **24 hours**.${contactLineEn}`
      : `**${settings.brandName}** triển khai các gói dịch vụ trọng tâm với báo giá minh bạch theo phạm vi:\n- **Website Thương hiệu & Landing Page:** 5 – 10 ngày (UI hiện đại, responsive, SEO cơ bản, nút Zalo).\n- **Website Doanh nghiệp, Bán hàng & Đặt lịch:** 2 – 4 tuần (Full Stack Next.js, REST API, PostgreSQL).\n- **Trợ lý AI Tư vấn & Qdrant RAG:** 2 – 4 tuần (kho tri thức riêng, citation nguồn, Leads CRM, mã nhúng iframe).\n- **Dashboard Quản trị & Tự động hóa (SaaS):** 3 – 6 tuần (KPI thời gian thực, xuất CSV, đóng gói Docker).\n\nBạn gửi ngắn gọn **(1) mục tiêu, (2) tính năng, (3) thời gian mong muốn** để nhận báo giá trong **24 giờ**.${contactLineVi}`;
  }

  if (/(rag|qdrant|chatbot|tro ly|gemini|openai|ai assistant)/.test(q)) {
    return isEn
      ? `Yes! **${settings.brandName}** builds production **Qdrant RAG AI Assistants** powered by **Gemini (\`gemini-2.0-flash\` + \`gemini-embedding-001\`, 768 dims Cosine)**.\n- Grounds answers strictly in your Markdown/text docs with source citations.\n- Uses a **3-tier automatic fallback**: Qdrant RAG -> Gemini Direct -> Local Engine.\n- Includes Lead CRM capture and copy-paste iframe embedding for any website.${contactLineEn}`
      : `Có! **${settings.brandName}** thiết kế hệ thống **Trợ lý AI tích hợp Qdrant RAG** dùng **Google Gemini (\`gemini-2.0-flash\` + \`gemini-embedding-001\`, vector 768 chiều Cosine)**.\n- Đọc đúng tài liệu nội bộ (hồ sơ, bảng giá, quy trình, FAQ) và trích dẫn **nguồn tài liệu rõ ràng**.\n- Vận hành **3 tầng tự động**: Qdrant RAG -> Gemini Direct -> Local Engine (chạy tốt ngay cả khi chưa gắn API key).\n- Có sẵn **Leads CRM** và **mã nhúng iframe** dán vào bất kỳ website nào.${contactLineVi}`;
  }

  if (/(quy trinh|process|thoi gian|timeline|bao hanh|support|ho tro)/.test(q)) {
    return isEn
      ? `**${settings.brandName} Delivery Process (5 steps):**\n1. Discovery & goal alignment via Zalo/Email.\n2. Solution proposal & transparent quote within **24h**.\n3. UI/UX layout & responsive preview.\n4. Full Stack & AI/RAG implementation.\n5. QA, production deploy (Vercel / Netlify / Docker VPS) & post-launch support.${contactLineEn}`
      : `**Quy trình triển khai dự án tại ${settings.brandName} (5 bước):**\n1. Tiếp nhận & phân tích mục tiêu qua Zalo / Email.\n2. Đề xuất giải pháp & báo giá chi tiết trong **24 giờ**.\n3. Thiết kế giao diện UI/UX (desktop & mobile).\n4. Lập trình Full Stack & tích hợp AI / Qdrant RAG.\n5. Kiểm thử, deploy (Vercel / Netlify / Docker VPS) và hỗ trợ vận hành sau bàn giao.${contactLineVi}`;
  }

  // Ground directly in matched local chunks when available
  if (matchedChunks.length > 0) {
    const top = matchedChunks.slice(0, 2);
    const snippets = top
      .map((chunk) => {
        const cleanBody = chunk.text.replace(/^[^\n]+\n/, '').trim();
        const trimmed = cleanBody.length > 360 ? `${cleanBody.slice(0, 357)}...` : cleanBody;
        return `**${chunk.title}** (${chunk.source})\n${trimmed}`;
      })
      .join('\n\n');

    return isEn
      ? `Based on the **${settings.brandName}** knowledge base:\n\n${snippets}${contactLineEn}`
      : `Dựa trên kho tri thức **${settings.brandName}**:\n\n${snippets}${contactLineVi}`;
  }

  return isEn
    ? `I am **${settings.assistantName}** for **${settings.brandName} (${settings.founderName})** — 1+ year experience, 3+ completed projects, 5+ clients.\nAsk me about **services & pricing**, **featured projects**, **Qdrant RAG chatbots**, **delivery workflow**, or **contact details**.${contactLineEn}`
    : `Tôi là **${settings.assistantName}** của **${settings.brandName} (${settings.founderName})** — **1+ năm kinh nghiệm**, **3+ dự án hoàn thành**, **5+ khách hàng**.\nBạn có thể hỏi về **dịch vụ & báo giá**, **dự án nổi bật**, **trợ lý AI Qdrant RAG**, **quy trình làm việc**, hoặc **thông tin liên hệ**.${contactLineVi}`;
}

async function embedQuery(query, geminiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${encodeURIComponent(geminiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${EMBED_MODEL}`,
      outputDimensionality: VECTOR_SIZE,
      taskType: 'RETRIEVAL_QUERY',
      content: { parts: [{ text: query }] },
    }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const values = data?.embedding?.values;
  return Array.isArray(values) && values.length === VECTOR_SIZE ? values : null;
}

async function searchQdrant(vector, qdrantUrl, qdrantKey, collection, limit = 4) {
  const base = qdrantUrl.replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (qdrantKey) headers['api-key'] = qdrantKey;

  const res = await fetch(
    `${base}/collections/${encodeURIComponent(collection)}/points/search`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vector,
        limit,
        with_payload: true,
        score_threshold: 0.4,
      }),
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.result || [])
    .filter((item) => Boolean(item?.payload?.text))
    .map((item) => ({
      title: item.payload.title || 'Tài liệu GP DIGITAL',
      source: item.payload.source || 'knowledge',
      text: item.payload.text,
      score: Math.round((item.score || 0) * 100) / 100,
    }));
}

async function generateGeminiReply(message, lang, geminiKey, contextChunks) {
  const settings = getSettings();
  const langLabel = lang === 'en' ? 'English' : 'Vietnamese (Tiếng Việt)';

  const identity = `Bạn là "${settings.assistantName}" — trợ lý AI chính thức của ${settings.brandName} (${settings.founderName}, Full Stack Developer & AI Solutions Builder tại TP. Hồ Chí Minh).
- Slogan: ${settings.tagline}
- Số liệu chính xác: 1+ năm kinh nghiệm, 3+ dự án hoàn thành, 5+ khách hàng & đối tác.
- Liên hệ chính thức: Hotline/Zalo ${settings.hotline} (${settings.zaloUrl}), Email ${settings.email}.
- Phong cách: chuyên nghiệp, súc tích, thân thiện, dùng **in đậm** và gạch đầu dòng rõ ràng.
- Tuyệt đối không bịa đặt số liệu hoặc giá cứng ngoài ngữ cảnh.
- Luôn trả lời bằng ngôn ngữ: ${langLabel}.`;

  const systemText =
    contextChunks.length > 0
      ? `${identity}\n\nNgữ cảnh trích xuất từ kho tri thức:\n\n${contextChunks
          .map((c, idx) => `[Nguồn ${idx + 1}: ${c.title} (${c.source})]\n${c.text}`)
          .join('\n\n')}`
      : identity;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CHAT_MODEL}:generateContent?key=${encodeURIComponent(geminiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents: [{ role: 'user', parts: [{ text: message }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 520 },
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

function recordChatMetric({ mode, latencyMs, topic }) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const stats = readJson(STATS_FILE, {
    totalChats: 0,
    totalLatencyMs: 0,
    modes: { rag: 0, direct: 0, local: 0 },
    daily: {},
    topics: {},
  });

  stats.totalChats += 1;
  stats.totalLatencyMs += Math.max(0, Math.round(latencyMs));
  stats.modes[mode] = (stats.modes[mode] || 0) + 1;
  stats.daily[todayKey] = (stats.daily[todayKey] || 0) + 1;
  stats.topics[topic] = (stats.topics[topic] || 0) + 1;

  try {
    writeJson(STATS_FILE, stats);
  } catch {
    // Non-fatal if storage is unavailable
  }
}

export async function handleChatRequest({ message, lang = 'vi' }) {
  const startedAt = Date.now();
  const cleanMessage = String(message || '').trim();
  const cleanLang = lang === 'en' ? 'en' : 'vi';
  if (!cleanMessage) {
    throw new Error('Missing message');
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const qdrantUrl = process.env.QDRANT_URL?.trim() || '';
  const qdrantKey = process.env.QDRANT_API_KEY?.trim() || '';
  const collection = process.env.QDRANT_COLLECTION?.trim() || 'gp_digital_knowledge';
  const topic = classifyTopic(cleanMessage);

  // Tier 1 & Tier 2: Gemini (+ Qdrant RAG if configured)
  if (geminiKey) {
    try {
      let chunks = [];
      let mode = 'direct';

      if (qdrantUrl) {
        const vector = await embedQuery(cleanMessage, geminiKey);
        if (vector) {
          const hits = await searchQdrant(vector, qdrantUrl, qdrantKey, collection, 4);
          if (hits.length > 0) {
            chunks = hits;
            mode = 'rag';
          }
        }
      }

      if (chunks.length === 0) {
        // Provide lightweight local context for grounded Gemini Direct replies
        chunks = scoreLocalChunks(cleanMessage, 3);
      }

      const reply = await generateGeminiReply(cleanMessage, cleanLang, geminiKey, chunks);
      if (reply) {
        const latencyMs = Math.max(1, Date.now() - startedAt);
        const sources = chunks.map((c) => ({
          title: c.title,
          source: c.source,
          filename: c.source,
          snippet: c.text.replace(/^[^\n]+\n/, '').trim().slice(0, 180),
          score: c.score,
        }));
        recordChatMetric({ mode, latencyMs, topic });
        return { reply, sources, mode, latencyMs, fallback: false };
      }
    } catch {
      // Fall through cleanly to local engine
    }
  }

  // Tier 3: Smart local Vietnamese/English engine
  const matched = scoreLocalChunks(cleanMessage, 3);
  const reply = buildLocalReply(cleanMessage, cleanLang, matched);
  const sources = matched.map((c) => ({
    title: c.title,
    source: c.source,
    filename: c.source,
    snippet: c.text.replace(/^[^\n]+\n/, '').trim().slice(0, 180),
    score: c.score,
  }));
  const latencyMs = Math.max(1, Date.now() - startedAt);
  recordChatMetric({ mode: 'local', latencyMs, topic });

  return {
    reply,
    sources,
    mode: 'local',
    latencyMs,
    fallback: true,
  };
}

export function listLeads() {
  if (!fs.existsSync(LEADS_FILE)) {
    return SEED_LEADS;
  }
  const leads = readJson(LEADS_FILE, SEED_LEADS);
  return Array.isArray(leads) ? leads : SEED_LEADS;
}

export function createLead({ name, contact, channel = 'zalo', topic = 'Tư vấn chung', note = '' }) {
  const cleanName = String(name || '').trim();
  const cleanContact = String(contact || '').trim();
  if (!cleanName || !cleanContact) {
    throw new Error('Name and contact are required');
  }

  const normalizedChannel = String(channel || 'zalo').toLowerCase().trim();
  const safeChannel = VALID_CHANNELS.has(normalizedChannel) ? normalizedChannel : 'web';
  const now = new Date().toISOString();

  const lead = {
    id: `lead_${crypto.randomBytes(6).toString('hex')}`,
    name: cleanName.slice(0, 120),
    contact: cleanContact.slice(0, 160),
    channel: safeChannel,
    topic: String(topic || 'Tư vấn chung').trim().slice(0, 120),
    note: String(note || '').trim().slice(0, 1000),
    status: 'new',
    createdAt: now,
    updatedAt: now,
  };

  const leads = [...listLeads()];
  leads.unshift(lead);
  writeJson(LEADS_FILE, leads);
  return lead;
}

export function updateLeadStatus(id, status) {
  const cleanId = String(id || '').trim();
  const cleanStatus = String(status || '').trim().toLowerCase();
  if (!cleanId) {
    return { updated: false, status: 400, error: 'Missing lead id' };
  }
  if (!VALID_STATUSES.has(cleanStatus)) {
    return {
      updated: false,
      status: 400,
      error: 'Invalid status (expected: new, contacted, qualified, closed)',
    };
  }

  const leads = [...listLeads()];
  const idx = leads.findIndex((l) => l.id === cleanId);
  if (idx === -1) {
    return { updated: false, status: 404, error: 'Lead not found' };
  }

  const updated = {
    ...leads[idx],
    status: cleanStatus,
    updatedAt: new Date().toISOString(),
  };
  leads[idx] = updated;
  writeJson(LEADS_FILE, leads);
  return { updated: true, lead: updated };
}

export function getAnalytics() {
  const stats = readJson(STATS_FILE, {
    totalChats: 0,
    totalLatencyMs: 0,
    modes: { rag: 0, direct: 0, local: 0 },
    daily: {},
    topics: {},
  });

  const totalChats = DEMO_BASELINE.totalChats + (stats.totalChats || 0);
  const totalLatencyMs = DEMO_BASELINE.totalLatencyMs + (stats.totalLatencyMs || 0);
  const avgLatencyMs = Math.round(totalLatencyMs / Math.max(1, totalChats));

  const modes = {
    rag: DEMO_BASELINE.modes.rag + (stats.modes?.rag || 0),
    direct: DEMO_BASELINE.modes.direct + (stats.modes?.direct || 0),
    local: DEMO_BASELINE.modes.local + (stats.modes?.local || 0),
  };

  const ragHitRate = Math.round((modes.rag / Math.max(1, totalChats)) * 100);

  const dailyChats = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const baseline = DEMO_BASELINE.dailyOffsets[6 - i] || 14;
    dailyChats.push({
      date: label,
      count: baseline + (stats.daily?.[iso] || 0),
    });
  }

  const mergedTopics = { ...DEMO_BASELINE.topics };
  for (const [topic, count] of Object.entries(stats.topics || {})) {
    mergedTopics[topic] = (mergedTopics[topic] || 0) + count;
  }

  const topTopics = Object.entries(mergedTopics)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalChats,
    avgLatencyMs,
    ragHitRate,
    totalLeads: listLeads().length,
    totalKnowledgeDocs: loadKnowledgeDocs().length,
    modes,
    modeBreakdown: modes,
    dailyChats,
    topTopics,
    updatedAt: new Date().toISOString(),
  };
}

export function getSettings() {
  const saved = readJson(SETTINGS_FILE, {});
  const merged = {
    ...DEFAULT_SETTINGS,
    ...(saved && typeof saved === 'object' ? saved : {}),
  };
  return {
    ...merged,
    brandTagline: merged.brandTagline || merged.tagline,
    defaultLanguage: merged.defaultLanguage || merged.defaultLang,
  };
}

export function updateSettings(patch = {}) {
  const current = getSettings();
  const normalizedPatch = {
    ...patch,
    ...(patch.tagline === undefined && patch.brandTagline !== undefined
      ? { tagline: patch.brandTagline }
      : {}),
    ...(patch.defaultLang === undefined && patch.defaultLanguage !== undefined
      ? { defaultLang: patch.defaultLanguage }
      : {}),
  };
  const allowedKeys = [
    'assistantName',
    'brandName',
    'founderName',
    'tagline',
    'greetingVi',
    'greetingEn',
    'hotline',
    'zaloUrl',
    'email',
    'facebookUrl',
    'linkedinUrl',
    'defaultLang',
  ];

  const next = { ...current };
  for (const key of allowedKeys) {
    if (normalizedPatch[key] !== undefined && typeof normalizedPatch[key] === 'string') {
      const value = normalizedPatch[key].trim();
      if (key === 'defaultLang') {
        next[key] = value === 'en' ? 'en' : 'vi';
      } else if (value.length > 0 && value.length <= 1000) {
        next[key] = value;
      }
    }
  }
  next.brandTagline = next.tagline;
  next.defaultLanguage = next.defaultLang;
  next.updatedAt = new Date().toISOString();
  writeJson(SETTINGS_FILE, next);
  return next;
}

export function getHealth() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const qdrantConfigured = Boolean(process.env.QDRANT_URL?.trim());
  const collection = process.env.QDRANT_COLLECTION?.trim() || 'gp_digital_knowledge';
  const docs = loadKnowledgeDocs();
  const totalChunks = docs.reduce((sum, d) => sum + d.chunks, 0);
  const mode = geminiConfigured && qdrantConfigured ? 'rag' : geminiConfigured ? 'direct' : 'local';

  return {
    ok: true,
    status: 'ok',
    mode,
    geminiConfigured,
    qdrantConfigured,
    collection,
    qdrantCollection: collection,
    knowledgeDocs: docs.length,
    totalChunks,
    timestamp: new Date().toISOString(),
  };
}
