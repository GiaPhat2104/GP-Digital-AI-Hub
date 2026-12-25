import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Database,
  Eye,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { addKnowledge, deleteKnowledge, fetchKnowledge } from '../../lib/api';
import type { HealthStatus, KnowledgeDoc, Language } from '../../types/hub';

export interface KnowledgeViewProps {
  lang: Language;
  health: HealthStatus | null;
}

const COPY = {
  vi: {
    searchPlaceholder: 'Tìm kiếm theo tiêu đề, tên file hoặc nội dung...',
    addBtn: 'Thêm tài liệu',
    refresh: 'Làm mới',
    cliTitle: 'Đồng bộ lên Qdrant Cloud',
    cliDesc: 'Sau khi thêm hoặc sửa tài liệu trong thư mục knowledge/, chạy lệnh bên dưới để tạo vector embeddings:',
    copied: 'Đã sao chép',
    copy: 'Sao chép',
    statsDocs: 'Tổng tài liệu',
    statsChunks: 'Tổng chunks (ước tính)',
    statsChars: 'Tổng ký tự',
    statsVector: 'Trạng thái Qdrant',
    connected: 'Đã cấu hình',
    notConfigured: 'Chế độ cục bộ',
    preview: 'Xem trước',
    delete: 'Xóa',
    builtinLocked: 'Tài liệu mặc định trong thư mục knowledge/ không thể xóa từ giao diện.',
    builtin: 'Mặc định',
    custom: 'Tùy chỉnh',
    chars: 'ký tự',
    chunks: 'chunks',
    emptyTitle: 'Không tìm thấy tài liệu phù hợp',
    emptyDesc: 'Hãy thử đổi từ khóa tìm kiếm hoặc thêm tài liệu Markdown/Text mới.',
    loading: 'Đang tải kho tri thức...',
    modalAddTitle: 'Thêm tài liệu tri thức mới',
    labelTitle: 'Tiêu đề tài liệu',
    placeholderTitle: 'VD: Chính sách bảo hành & hỗ trợ kỹ thuật',
    labelFilename: 'Tên file (.md hoặc .txt)',
    placeholderFilename: 'VD: bao-hanh-ho-tro.md',
    labelContent: 'Nội dung (hỗ trợ Markdown)',
    placeholderContent: '# Tiêu đề\n\nNhập nội dung kiến thức để AI Assistant có thể truy xuất...',
    uploadBtn: 'Tải file .md / .txt',
    uploadHint: 'Đọc nội dung tự động vào khung soạn thảo',
    cancel: 'Hủy',
    save: 'Lưu tài liệu',
    saving: 'Đang lưu...',
    formError: 'Vui lòng nhập đầy đủ tiêu đề và nội dung tài liệu.',
    confirmTitle: 'Xác nhận xóa tài liệu?',
    confirmDesc: 'Tài liệu này sẽ bị xóa khỏi kho tri thức của hệ thống.',
    confirmDelete: 'Xóa vĩnh viễn',
    deleting: 'Đang xóa...',
    previewClose: 'Đóng',
    updated: 'Cập nhật',
    toastAdded: 'Đã thêm tài liệu vào kho tri thức.',
    toastDeleted: 'Đã xóa tài liệu thành công.',
  },
  en: {
    searchPlaceholder: 'Search by title, filename, or content...',
    addBtn: 'Add Document',
    refresh: 'Refresh',
    cliTitle: 'Sync to Qdrant Cloud',
    cliDesc: 'After adding or updating docs in knowledge/, run this command to generate vector embeddings:',
    copied: 'Copied',
    copy: 'Copy',
    statsDocs: 'Total Documents',
    statsChunks: 'Est. Total Chunks',
    statsChars: 'Total Characters',
    statsVector: 'Qdrant Status',
    connected: 'Configured',
    notConfigured: 'Local Mode',
    preview: 'Preview',
    delete: 'Delete',
    builtinLocked: 'Built-in files inside knowledge/ cannot be deleted from the UI.',
    builtin: 'Built-in',
    custom: 'Custom',
    chars: 'chars',
    chunks: 'chunks',
    emptyTitle: 'No matching documents',
    emptyDesc: 'Try a different search keyword or upload a new Markdown/Text document.',
    loading: 'Loading knowledge base...',
    modalAddTitle: 'Add New Knowledge Document',
    labelTitle: 'Document Title',
    placeholderTitle: 'e.g. Warranty & Technical Support Policy',
    labelFilename: 'Filename (.md or .txt)',
    placeholderFilename: 'e.g. warranty-support.md',
    labelContent: 'Content (Markdown supported)',
    placeholderContent: '# Heading\n\nEnter knowledge content for the AI Assistant to retrieve...',
    uploadBtn: 'Upload .md / .txt',
    uploadHint: 'Reads file content directly into editor',
    cancel: 'Cancel',
    save: 'Save Document',
    saving: 'Saving...',
    formError: 'Please provide both a title and document content.',
    confirmTitle: 'Delete this document?',
    confirmDesc: 'This document will be removed from your knowledge base.',
    confirmDelete: 'Delete',
    deleting: 'Deleting...',
    previewClose: 'Close',
    updated: 'Updated',
    toastAdded: 'Document added to knowledge base.',
    toastDeleted: 'Document removed successfully.',
  },
} as const;

function formatDate(iso: string, lang: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || 'knowledge-doc'}.md`;
}

export function KnowledgeView({ lang, health }: KnowledgeViewProps) {
  const t = COPY[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<KnowledgeDoc | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [filename, setFilename] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((prev) => (prev === message ? null : prev)), 3200);
  };

  const loadDocs = async () => {
    setLoading(true);
    try {
      const data = await fetchKnowledge();
      setDocs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(q) ||
        doc.filename.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q)
    );
  }, [docs, query]);

  const totalChunks = useMemo(() => docs.reduce((sum, d) => sum + d.chunkCount, 0), [docs]);
  const totalChars = useMemo(() => docs.reduce((sum, d) => sum + d.charCount, 0), [docs]);

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd((prev) => (prev === cmd ? null : prev)), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleCopyPreview = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPreview(true);
      window.setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setContent(text);
      setFilename(file.name);
      if (!title.trim()) {
        const cleanTitle = file.name.replace(/\.(md|txt)$/i, '').replace(/[-_]+/g, ' ');
        setTitle(cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1));
      }
      setFormError('');
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  };

  const handleAddSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      setFormError(t.formError);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const targetFilename = filename.trim() || slugifyFilename(trimmedTitle);
      const created = await addKnowledge({
        title: trimmedTitle,
        content: trimmedContent,
        filename: targetFilename,
      });
      setDocs((prev) => [created, ...prev]);
      setAddOpen(false);
      setTitle('');
      setFilename('');
      setContent('');
      showToast(t.toastAdded);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteKnowledge(deleteTarget.id);
      setDocs((prev) => prev.filter((doc) => doc.id !== deleteTarget.id));
      if (previewDoc?.id === deleteTarget.id) {
        setPreviewDoc(null);
      }
      setDeleteTarget(null);
      showToast(t.toastDeleted);
    } finally {
      setDeleting(false);
    }
  };

  const qdrantActive = Boolean(health?.qdrantConfigured && !health.offline);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-[#080D22]/95 px-4 py-3 text-sm text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.2)] backdrop-blur-xl"
          >
            <Check className="h-4 w-4" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top stats row */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-4 backdrop-blur-xl">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.statsDocs}</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{docs.length}</span>
            <FileText className="h-4 w-4 text-[#00f0ff]" />
          </div>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-4 backdrop-blur-xl">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.statsChunks}</div>
          <div className="mt-2 text-2xl font-bold text-[#00f0ff]">{totalChunks}</div>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-4 backdrop-blur-xl">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.statsChars}</div>
          <div className="mt-2 text-2xl font-bold text-white">{totalChars.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-4 backdrop-blur-xl">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">{t.statsVector}</div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                qdrantActive ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-[#d9a466]'
              }`}
            />
            <span className={`text-sm font-semibold ${qdrantActive ? 'text-emerald-300' : 'text-[#d9a466]'}`}>
              {qdrantActive ? t.connected : t.notConfigured}
            </span>
          </div>
        </div>
      </div>

      {/* Qdrant CLI sync card */}
      <div className="rounded-2xl border border-[#00f0ff]/20 bg-gradient-to-r from-[#080D22]/90 via-[#0b132f]/90 to-[#080D22]/90 p-5 backdrop-blur-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00f0ff]/30 bg-[#00f0ff]/10 text-[#00f0ff]">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">{t.cliTitle}</h3>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{t.cliDesc}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['npm run ingest', 'npm run ingest:dry'] as const).map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => void handleCopyCommand(cmd)}
                className="group inline-flex items-center gap-2.5 rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2 font-mono text-xs text-[#00f0ff] transition hover:border-[#00f0ff]/45 hover:bg-black/70 cursor-pointer"
              >
                <span>$ {cmd}</span>
                {copiedCmd === cmd ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    {t.copied}
                  </span>
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-white/[0.08] bg-[#080D22]/85 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#00f0ff]/50"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDocs()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t.refresh}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-sky-400 px-4 py-2.5 text-sm font-semibold text-[#030712] shadow-[0_0_24px_rgba(0,240,255,0.22)] transition hover:brightness-110 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {t.addBtn}
          </button>
        </div>
      </div>

      {/* Document grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#080D22]/60 py-16 text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin text-[#00f0ff]" />
          <p className="mt-3 text-sm">{t.loading}</p>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-[#080D22]/50 py-16 text-center px-6">
          <Database className="h-9 w-9 text-slate-500" />
          <h3 className="mt-3 text-base font-semibold text-white">{t.emptyTitle}</h3>
          <p className="mt-1 text-sm text-slate-400">{t.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredDocs.map((doc) => (
            <motion.div
              key={doc.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-5 backdrop-blur-xl transition hover:border-[#00f0ff]/35"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00f0ff]/20 bg-[#00f0ff]/10 text-[#00f0ff]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      doc.isBuiltin
                        ? 'border border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]'
                        : 'border border-emerald-400/35 bg-emerald-400/10 text-emerald-300'
                    }`}
                  >
                    {doc.isBuiltin ? t.builtin : t.custom}
                  </span>
                </div>

                <h4 className="mt-4 text-base font-semibold text-white line-clamp-1">{doc.title}</h4>
                <p className="mt-1 font-mono text-xs text-slate-400 truncate">{doc.filename}</p>
                <p className="mt-3 text-xs leading-relaxed text-slate-400 line-clamp-3">
                  {doc.content.replace(/[#*_`>-]/g, ' ').replace(/\s+/g, ' ').trim()}
                </p>
              </div>

              <div className="mt-5 border-t border-white/[0.06] pt-3.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {doc.charCount.toLocaleString()} {t.chars} • {doc.chunkCount} {t.chunks}
                  </span>
                  <span>{formatDate(doc.updatedAt, lang)}</span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-[#00f0ff]/40 hover:bg-[#00f0ff]/10 hover:text-[#00f0ff] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t.preview}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(doc.isBuiltin)}
                    onClick={() => setDeleteTarget(doc)}
                    title={doc.isBuiltin ? t.builtinLocked : t.delete}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                    aria-label={doc.isBuiltin ? t.builtinLocked : t.delete}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only">{t.delete}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {previewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setPreviewDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-white/[0.1] bg-[#080D22] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-4">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-semibold text-white">{previewDoc.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="font-mono text-[#00f0ff]">{previewDoc.filename}</span>
                    <span>
                      {previewDoc.charCount.toLocaleString()} {t.chars}
                    </span>
                    <span>
                      {previewDoc.chunkCount} {t.chunks}
                    </span>
                    <span>
                      {t.updated}: {formatDate(previewDoc.updatedAt, lang)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5">
                <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-200">
                  {previewDoc.content}
                </pre>
              </div>
              <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] px-6 py-4">
                <button
                  type="button"
                  onClick={() => void handleCopyPreview(previewDoc.content)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] cursor-pointer"
                >
                  {copiedPreview ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedPreview ? t.copied : t.copy}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-xl bg-[#00f0ff]/15 border border-[#00f0ff]/35 px-4 py-2 text-xs font-semibold text-[#00f0ff] transition hover:bg-[#00f0ff]/25 cursor-pointer"
                >
                  {t.previewClose}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Document Modal */}
      <AnimatePresence>
        {addOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setAddOpen(false)}
          >
            <motion.form
              onSubmit={(e) => void handleAddSubmit(e)}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-white/[0.1] bg-[#080D22] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                <h3 className="text-lg font-semibold text-white">{t.modalAddTitle}</h3>
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#00f0ff]/35 bg-[#00f0ff]/[0.04] px-4 py-3">
                  <div>
                    <div className="text-xs font-semibold text-[#00f0ff]">{t.uploadBtn}</div>
                    <div className="text-[11px] text-slate-400">{t.uploadHint}</div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.txt,text/markdown,text/plain"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#00f0ff]/35 bg-[#00f0ff]/10 px-3.5 py-2 text-xs font-semibold text-[#00f0ff] transition hover:bg-[#00f0ff]/20 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t.uploadBtn}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelTitle}</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={t.placeholderTitle}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#00f0ff]/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelFilename}</label>
                    <input
                      type="text"
                      value={filename}
                      onChange={(e) => setFilename(e.target.value)}
                      placeholder={t.placeholderFilename}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#00f0ff]/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>{t.labelContent}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {content.length.toLocaleString()} {t.chars}
                    </span>
                  </label>
                  <textarea
                    rows={9}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={t.placeholderContent}
                    className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-3 font-mono text-xs leading-relaxed text-white placeholder-slate-500 outline-none transition focus:border-[#00f0ff]/50"
                  />
                </div>

                {formError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-sky-400 px-5 py-2 text-sm font-semibold text-[#030712] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? t.saving : t.save}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirm Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setDeleteTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#080D22] p-6 shadow-2xl"
            >
              <h3 className="text-base font-semibold text-white">{t.confirmTitle}</h3>
              <p className="mt-2 text-sm text-slate-400">
                {t.confirmDesc}{' '}
                <span className="font-mono text-xs text-[#00f0ff]">{deleteTarget.filename}</span>
              </p>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60 cursor-pointer"
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {deleting ? t.deleting : t.confirmDelete}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default KnowledgeView;
