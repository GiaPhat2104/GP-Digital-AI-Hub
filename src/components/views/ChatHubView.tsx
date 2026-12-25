import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  FileText,
  History,
  Mail,
  MessageSquarePlus,
  Phone,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { BRAND, QUICK_PROMPTS } from '../../data/brand';
import { createLead, sendChat } from '../../lib/api';
import type {
  AiMode,
  ChatMessage,
  ChatSession,
  HealthStatus,
  HubSettings,
  Language,
} from '../../types/hub';

const SESSIONS_STORAGE_KEY = 'gp_hub_sessions_v1';

export interface ChatHubViewProps {
  lang: Language;
  health: HealthStatus | null;
  settings?: HubSettings | null;
  onLeadSaved?: () => void;
}

const MODE_META: Record<AiMode, { label: string; className: string }> = {
  rag: {
    label: 'Qdrant RAG',
    className: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
  },
  direct: {
    label: 'Gemini AI',
    className: 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff]',
  },
  local: {
    label: 'Local Engine',
    className: 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]',
  },
};

function createNewSession(lang: Language): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function loadSessions(lang: Language): ChatSession[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ChatSession[];
      }
    }
  } catch {
    // Ignore storage read failures
  }
  return [createNewSession(lang)];
}

function saveSessions(sessions: ChatSession[]): void {
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 30)));
  } catch {
    // Ignore storage write failures
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const pattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const safeHref = /^(https?:\/\/|mailto:|tel:)/i.test(href) ? href : '#';
      return (
        <a
          key={index}
          href={safeHref}
          target={safeHref.startsWith('http') ? '_blank' : undefined}
          rel={safeHref.startsWith('http') ? 'noreferrer' : undefined}
          className="font-medium text-[#00f0ff] underline decoration-[#00f0ff]/40 underline-offset-2 transition hover:text-[#7ff8ff]"
        >
          {label}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="rounded border border-white/[0.1] bg-[#030712] px-1.5 py-0.5 font-mono text-[12px] text-[#00f0ff]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={index} className="italic text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }

    return part;
  });
}

function MarkdownLite({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      blocks.push(
        <ol key={`${keyPrefix}-ol`} className="my-2 list-decimal space-y-1.5 pl-5 text-slate-200">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>,
      );
    } else {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="my-2 space-y-1.5 text-slate-200">
          {listItems.map((item, idx) => (
            <li key={idx} className="flex gap-2.5 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00f0ff]" />
              <span>{renderInlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>,
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listOrdered) flushList(`switch-${index}`);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listOrdered) flushList(`switch-ol-${index}`);
      listOrdered = true;
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(`p-${index}`);

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <h4 key={`h-${index}`} className="mt-3 mb-1.5 text-sm font-bold text-[#d9a466]">
          {renderInlineMarkdown(headingMatch[1])}
        </h4>,
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed text-slate-200">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });

  flushList('end');

  return <div className="space-y-1.5 text-sm">{blocks}</div>;
}

export function ChatHubView({ lang, health, settings, onLeadSaved }: ChatHubViewProps) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions(lang));
  const [activeId, setActiveId] = useState<string>('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSessionsMobile, setShowSessionsMobile] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadSaving, setLeadSaving] = useState(false);
  const [leadToast, setLeadToast] = useState<string | null>(null);
  const [leadForm, setLeadForm] = useState({
    name: '',
    contact: '',
    channel: 'Zalo',
    topic: '',
    note: '',
  });
  const [activeSourceKey, setActiveSourceKey] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeSession = sessions.find((s) => s.id === activeId) ?? sessions[0];
  const assistantName = settings?.assistantName || 'GP Digital AI';
  const hotline = settings?.hotline || BRAND.phoneDisplay;
  const zaloUrl = settings?.zaloUrl || BRAND.zaloUrl;
  const email = settings?.email || BRAND.email;
  const greetingText =
    lang === 'vi'
      ? settings?.greetingVi ||
        `Xin chào! Tôi là **${assistantName}** — trợ lý AI của **${BRAND.name}** (${BRAND.founder}). Hỏi tôi về dịch vụ website, AI Chatbot RAG, dự án tiêu biểu hoặc báo giá.`
      : settings?.greetingEn ||
        `Hello! I'm **${assistantName}** for **${BRAND.name}** (${BRAND.founder}). Ask me about web engineering, custom RAG AI assistants, projects, or pricing.`;

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, sending]);

  useEffect(() => {
    if (!leadToast) return;
    const timer = window.setTimeout(() => setLeadToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [leadToast]);

  const handleNewChat = () => {
    const fresh = createNewSession(lang);
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setShowSessionsMobile(false);
    textareaRef.current?.focus();
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        const fresh = createNewSession(lang);
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || sending || !activeSession) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const targetSessionId = activeSession.id;
    const isFirstMessage = activeSession.messages.length === 0;
    const autoTitle = text.length > 38 ? `${text.slice(0, 38)}…` : text;

    setInput('');
    setSending(true);
    setSessions((prev) =>
      prev.map((sess) =>
        sess.id === targetSessionId
          ? {
              ...sess,
              title: isFirstMessage ? autoTitle : sess.title,
              updatedAt: userMsg.timestamp,
              messages: [...sess.messages, userMsg],
            }
          : sess,
      ),
    );

    try {
      const response = await sendChat(text, lang, targetSessionId);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
        mode: response.mode,
        latencyMs: response.latencyMs,
        sources: response.sources,
        fallback: response.fallback,
      };
      setSessions((prev) =>
        prev.map((sess) =>
          sess.id === targetSessionId
            ? {
                ...sess,
                updatedAt: botMsg.timestamp,
                messages: [...sess.messages, botMsg],
              }
            : sess,
        ),
      );
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openLeadModal = (prefillNote?: string) => {
    const firstUserMsg = activeSession?.messages.find((m) => m.role === 'user')?.content ?? '';
    setLeadForm({
      name: '',
      contact: '',
      channel: 'Zalo',
      topic: firstUserMsg ? firstUserMsg.slice(0, 60) : lang === 'vi' ? 'Tư vấn Website / AI Chatbot' : 'Web / AI Consultation',
      note: prefillNote ? prefillNote.slice(0, 260) : firstUserMsg.slice(0, 220),
    });
    setLeadModalOpen(true);
  };

  const handleLeadSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!leadForm.name.trim() || !leadForm.contact.trim() || leadSaving) return;
    setLeadSaving(true);
    try {
      await createLead({
        name: leadForm.name,
        contact: leadForm.contact,
        channel: leadForm.channel,
        topic: leadForm.topic || 'Tư vấn GP DIGITAL',
        note: leadForm.note,
      });
      setLeadModalOpen(false);
      setLeadToast(
        lang === 'vi'
          ? 'Đã lưu khách hàng tiềm năng vào Leads CRM!'
          : 'Lead saved to CRM successfully!',
      );
      onLeadSaved?.();
    } finally {
      setLeadSaving(false);
    }
  };

  const prompts = QUICK_PROMPTS[lang];

  return (
    <div className="relative flex h-[calc(100vh-4rem)] overflow-hidden bg-[#030712]">
      {/* Left Sessions Pane (Desktop) */}
      <aside className="hidden w-[268px] shrink-0 flex-col border-r border-white/[0.08] bg-[#060B1D] md:flex">
        <div className="p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#00f0ff]/40 bg-[#00f0ff]/10 px-3 py-2.5 text-sm font-semibold text-[#00f0ff] transition hover:bg-[#00f0ff]/20 hover:text-white"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New Chat'}</span>
          </button>
        </div>

        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          {lang === 'vi' ? `Lịch sử (${sessions.length})` : `Sessions (${sessions.length})`}
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
          {sessions.map((sess) => {
            const active = sess.id === activeSession?.id;
            return (
              <div
                key={sess.id}
                onClick={() => setActiveId(sess.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveId(sess.id);
                }}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                  active
                    ? 'border-[#00f0ff]/35 bg-[#080D22] text-white'
                    : 'border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.03] hover:text-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium">{sess.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {sess.messages.length} {lang === 'vi' ? 'tin' : 'msgs'} · {formatTime(sess.updatedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSession(sess.id);
                  }}
                  aria-label="Delete session"
                  className="rounded-lg p-1 text-slate-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="border-t border-white/[0.08] p-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-[#d9a466]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{BRAND.founder}</span>
            </div>
            <p className="mt-1 leading-relaxed">
              {health?.qdrantConfigured
                ? lang === 'vi'
                  ? 'RAG Vector Search đang bật.'
                  : 'RAG vector search is live.'
                : lang === 'vi'
                  ? 'Phản hồi tự động thông minh 24/7.'
                  : '24/7 smart assistant ready.'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Chat Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Action Bar / Mobile History Toggle */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-[#060B1D]/60 px-4 py-2 backdrop-blur">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSessionsMobile(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 md:hidden"
            >
              <History className="h-3.5 w-3.5" />
              <span>{sessions.length}</span>
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff] md:hidden"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Mới' : 'New'}</span>
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 md:flex">
              <img
                src={BRAND.assets.aiAvatar}
                alt={assistantName}
                className="h-6 w-6 rounded-full border border-[#00f0ff]/35 object-cover"
              />
              <span className="font-medium text-slate-200">{activeSession?.title}</span>
            </div>
          </div>

          {/* Direct Zalo / Call / Lead handoff bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openLeadModal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9a466]/40 bg-[#d9a466]/10 px-2.5 py-1.5 text-xs font-semibold text-[#d9a466] transition hover:bg-[#d9a466]/20"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Lưu Lead' : 'Save Lead'}</span>
            </button>
            <a
              href={zaloUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00f0ff]/35 bg-[#00f0ff]/10 px-2.5 py-1.5 text-xs font-semibold text-[#00f0ff] transition hover:bg-[#00f0ff]/20"
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Zalo</span>
            </a>
            <a
              href={`tel:${hotline.replace(/\s+/g, '')}`}
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:text-white sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[#d9a466]" />
              <span>{hotline}</span>
            </a>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
            {/* Welcome Banner & Quick Prompts */}
            {activeSession && activeSession.messages.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="space-y-5"
              >
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080D22]">
                  <img
                    src={BRAND.assets.aiBanner}
                    alt={BRAND.fullName}
                    className="h-40 w-full object-cover opacity-55 sm:h-48"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080D22] via-[#080D22]/70 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#030712]/80 via-transparent to-[#00f0ff]/10" />
                  <div className="relative -mt-20 flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:gap-4 sm:p-6">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#00f0ff]/50 bg-[#030712] shadow-[0_0_28px_rgba(0,240,255,0.28)]">
                      <img
                        src={BRAND.assets.aiAvatar}
                        alt={assistantName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-white sm:text-xl">
                          {assistantName}
                        </h2>
                        <span className="rounded-full border border-[#00f0ff]/35 bg-[#00f0ff]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#00f0ff]">
                          {BRAND.name}
                        </span>
                      </div>
                      <MarkdownLite content={greetingText} />
                    </div>
                  </div>
                </div>

                {/* 4 Quick Prompt Cards */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {prompts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void handleSend(item.prompt)}
                      className="group flex flex-col items-start rounded-2xl border border-white/[0.08] bg-[#080D22]/90 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#00f0ff]/40 hover:bg-[#0B122E] hover:shadow-[0_10px_30px_rgba(0,240,255,0.08)]"
                    >
                      <span className="rounded-md border border-[#d9a466]/30 bg-[#d9a466]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d9a466]">
                        {item.badge}
                      </span>
                      <span className="mt-2 text-sm font-semibold text-white group-hover:text-[#00f0ff]">
                        {item.title}
                      </span>
                      <span className="mt-1 line-clamp-2 text-xs text-slate-400">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Conversation Thread */}
            {activeSession?.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const modeMeta = msg.mode ? MODE_META[msg.mode] : MODE_META.local;

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <img
                      src={BRAND.assets.aiAvatar}
                      alt={assistantName}
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-xl border border-[#00f0ff]/35 object-cover"
                    />
                  )}

                  <div className={`max-w-[88%] space-y-2 sm:max-w-[78%] ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`rounded-2xl border px-4 py-3 ${
                        isUser
                          ? 'border-[#00f0ff]/35 bg-gradient-to-br from-[#00f0ff]/18 to-[#0B1736] text-white'
                          : 'border-white/[0.08] bg-[#080D22] text-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.28)]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                      ) : (
                        <MarkdownLite content={msg.content} />
                      )}
                    </div>

                    {/* Assistant Metadata & Citation Chips */}
                    {!isUser && (
                      <div className="space-y-2 px-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${modeMeta.className}`}>
                            {modeMeta.label}
                          </span>
                          {typeof msg.latencyMs === 'number' && msg.latencyMs > 0 && (
                            <span className="font-mono text-slate-500">{msg.latencyMs}ms</span>
                          )}
                          <span className="text-slate-600">·</span>
                          <span>{formatTime(msg.timestamp)}</span>

                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="ml-1 inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-1.5 py-0.5 text-[11px] text-slate-400 transition hover:border-[#00f0ff]/35 hover:text-white"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span className="text-emerald-400">{lang === 'vi' ? 'Đã chép' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>{lang === 'vi' ? 'Chép' : 'Copy'}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => openLeadModal(msg.content)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-1.5 py-0.5 text-[11px] text-slate-400 transition hover:border-[#d9a466]/40 hover:text-[#d9a466]"
                          >
                            <UserPlus className="h-3 w-3" />
                            <span>{lang === 'vi' ? 'Lưu Lead' : 'Save Lead'}</span>
                          </button>
                        </div>

                        {/* RAG Sources */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources.map((src, idx) => {
                              const key = `${msg.id}-${idx}`;
                              const expanded = activeSourceKey === key;
                              return (
                                <div key={key} className="w-full sm:w-auto">
                                  <button
                                    type="button"
                                    onClick={() => setActiveSourceKey(expanded ? null : key)}
                                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff]"
                                  >
                                    <FileText className="h-3 w-3 shrink-0 text-[#00f0ff]" />
                                    <span className="truncate">{src.title || src.filename}</span>
                                    {typeof src.score === 'number' && (
                                      <span className="rounded bg-[#00f0ff]/10 px-1 font-mono text-[10px] text-[#00f0ff]">
                                        {Math.round(src.score * 100)}%
                                      </span>
                                    )}
                                  </button>
                                  {expanded && src.snippet && (
                                    <div className="mt-1.5 max-w-md rounded-xl border border-white/[0.08] bg-[#060B1D] p-2.5 text-[11px] leading-relaxed text-slate-400">
                                      <div className="mb-1 font-mono text-[10px] text-[#d9a466]">
                                        {src.filename || src.title}
                                      </div>
                                      {src.snippet}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {/* Typing Indicator */}
            {sending && (
              <div className="flex items-start gap-3">
                <img
                  src={BRAND.assets.aiAvatar}
                  alt={assistantName}
                  className="h-8 w-8 shrink-0 rounded-xl border border-[#00f0ff]/35 object-cover"
                />
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#080D22] px-4 py-3.5">
                  <span className="h-2 w-2 rounded-full bg-[#00f0ff] animate-bounce [animation-delay:-0.25s]" />
                  <span className="h-2 w-2 rounded-full bg-[#00f0ff] animate-bounce [animation-delay:-0.12s]" />
                  <span className="h-2 w-2 rounded-full bg-[#d9a466] animate-bounce" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-white/[0.08] bg-[#060B1D]/90 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto max-w-4xl space-y-2">
            <div className="flex items-end gap-2 rounded-2xl border border-white/[0.1] bg-[#080D22] p-2 transition focus-within:border-[#00f0ff]/50 focus-within:shadow-[0_0_24px_rgba(0,240,255,0.12)]">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={
                  lang === 'vi'
                    ? 'Hỏi về dịch vụ website, AI chatbot RAG, báo giá hoặc quy trình…'
                    : 'Ask about web development, RAG AI chatbots, pricing, or workflow…'
                }
                className="max-h-36 min-h-[42px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00f0ff] text-[#030712] transition hover:bg-[#5cf6ff] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
              <span>
                {lang === 'vi'
                  ? 'Enter để gửi · Shift+Enter xuống dòng'
                  : 'Enter to send · Shift+Enter for newline'}
              </span>
              <div className="flex items-center gap-3">
                <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-slate-300">
                  <Mail className="h-3 w-3" />
                  <span className="hidden sm:inline">{email}</span>
                </a>
                <a href={zaloUrl} target="_blank" rel="noreferrer" className="text-[#00f0ff] hover:underline">
                  Zalo {hotline}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Session Drawer */}
      <AnimatePresence>
        {showSessionsMobile && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSessionsMobile(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              className="relative z-10 flex h-full w-[268px] flex-col border-r border-white/[0.08] bg-[#060B1D]"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                <span className="text-sm font-semibold text-white">
                  {lang === 'vi' ? 'Lịch sử chat' : 'Chat History'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSessionsMobile(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-3">
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#00f0ff]/40 bg-[#00f0ff]/10 px-3 py-2 text-xs font-semibold text-[#00f0ff]"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  <span>{lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New Chat'}</span>
                </button>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
                {sessions.map((sess) => (
                  <div
                    key={sess.id}
                    onClick={() => {
                      setActiveId(sess.id);
                      setShowSessionsMobile(false);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setActiveId(sess.id);
                        setShowSessionsMobile(false);
                      }
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                      sess.id === activeSession?.id
                        ? 'border-[#00f0ff]/35 bg-[#080D22] text-white'
                        : 'border-transparent text-slate-400'
                    }`}
                  >
                    <span className="truncate text-xs">{sess.title}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSession(sess.id);
                      }}
                      className="rounded p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Save as Lead Modal */}
      <AnimatePresence>
        {leadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLeadModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#080D22] p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {lang === 'vi' ? 'Lưu khách hàng tiềm năng' : 'Save as Lead'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {lang === 'vi'
                      ? 'Ghi nhận trực tiếp vào Leads CRM của GP DIGITAL'
                      : 'Record directly into GP DIGITAL Leads CRM'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLeadModalOpen(false)}
                  className="rounded-lg border border-white/[0.08] p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={(e) => void handleLeadSubmit(e)} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {lang === 'vi' ? 'Họ tên *' : 'Full name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={leadForm.name}
                    onChange={(e) => setLeadForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder={lang === 'vi' ? 'Nguyễn Văn A' : 'Alex Nguyen'}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {lang === 'vi' ? 'SĐT / Email *' : 'Phone / Email *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={leadForm.contact}
                      onChange={(e) => setLeadForm((p) => ({ ...p, contact: e.target.value }))}
                      placeholder="0915 xxx xxx"
                      className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-[#00f0ff]/50 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {lang === 'vi' ? 'Kênh' : 'Channel'}
                    </label>
                    <select
                      value={leadForm.channel}
                      onChange={(e) => setLeadForm((p) => ({ ...p, channel: e.target.value }))}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white focus:border-[#00f0ff]/50 focus:outline-none"
                    >
                      <option value="Zalo">Zalo</option>
                      <option value="Chat Hub">Chat Hub</option>
                      <option value="Email">Email</option>
                      <option value="Hotline">Hotline</option>
                      <option value="Facebook">Facebook</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {lang === 'vi' ? 'Chủ đề quan tâm' : 'Topic'}
                  </label>
                  <input
                    type="text"
                    value={leadForm.topic}
                    onChange={(e) => setLeadForm((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {lang === 'vi' ? 'Ghi chú' : 'Note'}
                  </label>
                  <textarea
                    rows={3}
                    value={leadForm.note}
                    onChange={(e) => setLeadForm((p) => ({ ...p, note: e.target.value }))}
                    className="w-full rounded-xl border border-white/[0.1] bg-[#030712] px-3 py-2 text-sm text-white focus:border-[#00f0ff]/50 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setLeadModalOpen(false)}
                    className="rounded-xl border border-white/[0.08] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.05]"
                  >
                    {lang === 'vi' ? 'Hủy' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={leadSaving}
                    className="rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-bold text-[#030712] transition hover:bg-[#5cf6ff] disabled:opacity-50"
                  >
                    {leadSaving
                      ? lang === 'vi'
                        ? 'Đang lưu…'
                        : 'Saving…'
                      : lang === 'vi'
                        ? 'Lưu vào CRM'
                        : 'Save to CRM'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {leadToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-20 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#080D22] px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-2xl"
          >
            <Check className="h-4 w-4" />
            <span>{leadToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
