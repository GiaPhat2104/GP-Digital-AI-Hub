import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Download,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { BRAND } from '../../data/brand';
import { createLead, fetchLeads, updateLeadStatus } from '../../lib/api';
import type { Language, LeadItem, LeadStatus } from '../../types/hub';

export interface LeadsViewProps {
  lang: Language;
  refreshToken?: number;
}

const STATUS_OPTIONS: LeadStatus[] = ['new', 'contacted', 'qualified', 'closed'];

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff]',
  contacted: 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]',
  qualified: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
  closed: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
};

const COPY = {
  vi: {
    all: 'Tất cả',
    statusLabels: {
      new: 'Mới',
      contacted: 'Đã liên hệ',
      qualified: 'Tiềm năng',
      closed: 'Đã chốt / Đóng',
    } as Record<LeadStatus, string>,
    totalKpi: 'Tổng Leads',
    searchPlaceholder: 'Tìm theo tên, SĐT/email, chủ đề...',
    addLead: 'Thêm Lead',
    exportCsv: 'Xuất CSV',
    refresh: 'Làm mới',
    loading: 'Đang tải danh sách khách hàng...',
    emptyTitle: 'Chưa có khách hàng phù hợp',
    emptyDesc: 'Khách hàng được lưu từ Chat Hub hoặc nút Thêm Lead sẽ hiển thị tại đây.',
    colName: 'Khách hàng',
    colContact: 'Liên hệ',
    colTopic: 'Nhu cầu / Chủ đề',
    colStatus: 'Trạng thái',
    colDate: 'Ngày tạo',
    colActions: 'Hành động',
    modalTitle: 'Thêm khách hàng tiềm năng mới',
    labelName: 'Họ và tên',
    placeholderName: 'VD: Nguyễn Minh Anh',
    labelContact: 'SĐT / Zalo / Email',
    placeholderContact: 'VD: 0912345678 hoặc email@domain.com',
    labelChannel: 'Kênh tiếp nhận',
    labelTopic: 'Dịch vụ quan tâm',
    placeholderTopic: 'VD: Thiết kế website bán hàng + AI Chatbot',
    labelNote: 'Ghi chú',
    placeholderNote: 'Ngân sách dự kiến, timeline hoặc yêu cầu cụ thể...',
    cancel: 'Hủy',
    save: 'Lưu Lead',
    saving: 'Đang lưu...',
    formError: 'Vui lòng nhập họ tên và thông tin liên hệ.',
    toastCreated: 'Đã thêm khách hàng mới.',
    toastUpdated: 'Đã cập nhật trạng thái.',
    toastExported: 'Đã xuất file CSV.',
    zalo: 'Zalo',
    call: 'Gọi',
    email: 'Email',
  },
  en: {
    all: 'All',
    statusLabels: {
      new: 'New',
      contacted: 'Contacted',
      qualified: 'Qualified',
      closed: 'Closed',
    } as Record<LeadStatus, string>,
    totalKpi: 'Total Leads',
    searchPlaceholder: 'Search by name, phone/email, topic...',
    addLead: 'Add Lead',
    exportCsv: 'Export CSV',
    refresh: 'Refresh',
    loading: 'Loading leads...',
    emptyTitle: 'No matching leads found',
    emptyDesc: 'Leads captured from Chat Hub or added manually will appear here.',
    colName: 'Lead Name',
    colContact: 'Contact',
    colTopic: 'Topic / Need',
    colStatus: 'Status',
    colDate: 'Created',
    colActions: 'Quick Actions',
    modalTitle: 'Add New Lead',
    labelName: 'Full Name',
    placeholderName: 'e.g. Alex Nguyen',
    labelContact: 'Phone / Zalo / Email',
    placeholderContact: 'e.g. 0912345678 or alex@company.com',
    labelChannel: 'Channel',
    labelTopic: 'Interested Service',
    placeholderTopic: 'e.g. Business Website + RAG AI Chatbot',
    labelNote: 'Notes',
    placeholderNote: 'Estimated budget, timeline, or special requests...',
    cancel: 'Cancel',
    save: 'Save Lead',
    saving: 'Saving...',
    formError: 'Please enter both name and contact info.',
    toastCreated: 'New lead added successfully.',
    toastUpdated: 'Lead status updated.',
    toastExported: 'CSV exported.',
    zalo: 'Zalo',
    call: 'Call',
    email: 'Email',
  },
} as const;

function extractPhoneDigits(contact: string): string | null {
  const digits = contact.replace(/[^\d]/g, '');
  if (digits.length >= 9 && digits.length <= 12) return digits;
  return null;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function formatDate(iso: string, lang: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function LeadsView({ lang, refreshToken = 0 }: LeadsViewProps) {
  const t = COPY[lang];

  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [query, setQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [channel, setChannel] = useState('Zalo');
  const [topic, setTopic] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  };

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await fetchLeads();
      setLeads(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeads();
  }, [refreshToken]);

  const counts = useMemo(() => {
    const result: Record<LeadStatus, number> = {
      new: 0,
      contacted: 0,
      qualified: 0,
      closed: 0,
    };
    for (const lead of leads) {
      result[lead.status] += 1;
    }
    return result;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.contact.toLowerCase().includes(q) ||
        lead.topic.toLowerCase().includes(q) ||
        lead.note.toLowerCase().includes(q) ||
        lead.channel.toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, query]);

  const handleStatusChange = async (id: string, nextStatus: LeadStatus) => {
    setUpdatingId(id);
    try {
      const updated = await updateLeadStatus(id, nextStatus);
      setLeads((prev) => prev.map((item) => (item.id === id ? updated : item)));
      showToast(t.toastUpdated);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddLead = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !contact.trim()) {
      setFormError(t.formError);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const created = await createLead({
        name: name.trim(),
        contact: contact.trim(),
        channel,
        topic: topic.trim() || 'Tư vấn giải pháp',
        note: note.trim(),
      });
      setLeads((prev) => [created, ...prev]);
      setAddOpen(false);
      setName('');
      setContact('');
      setChannel('Zalo');
      setTopic('');
      setNote('');
      showToast(t.toastCreated);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Name', 'Contact', 'Channel', 'Topic', 'Status', 'Note', 'CreatedAt'];
    const rows = filteredLeads.map((lead) =>
      [
        lead.id,
        lead.name,
        lead.contact,
        lead.channel,
        lead.topic,
        lead.status,
        lead.note,
        lead.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `gp-digital-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast(t.toastExported);
  };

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

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/80 p-4 backdrop-blur-xl">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{t.totalKpi}</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{leads.length}</span>
            <Users className="h-4 w-4 text-[#00f0ff]" />
          </div>
        </div>
        {STATUS_OPTIONS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
            className={`rounded-2xl border p-4 text-left backdrop-blur-xl transition cursor-pointer ${
              statusFilter === status
                ? 'border-[#00f0ff]/45 bg-[#00f0ff]/[0.08]'
                : 'border-white/[0.08] bg-[#080D22]/80 hover:border-white/[0.16]'
            }`}
          >
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {t.statusLabels[status]}
            </div>
            <div className="mt-2 text-2xl font-bold text-white">{counts[status]}</div>
          </button>
        ))}
      </div>

      {/* Filters & Toolbar */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/35'
                : 'border border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
            }`}
          >
            {t.all} ({leads.length})
          </button>
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                statusFilter === status
                  ? `${STATUS_STYLES[status]} border`
                  : 'border border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {t.statusLabels[status]} ({counts[status]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-white/[0.08] bg-[#080D22]/85 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#00f0ff]/50"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadLeads()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] cursor-pointer"
            title={t.refresh}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-[#d9a466]/35 bg-[#d9a466]/10 px-3.5 py-2 text-xs font-semibold text-[#d9a466] transition hover:bg-[#d9a466]/20 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-sky-400 px-4 py-2 text-xs font-semibold text-[#030712] shadow-[0_0_20px_rgba(0,240,255,0.22)] transition hover:brightness-110 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.addLead}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080D22]/80 backdrop-blur-xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-[#00f0ff]" />
            <p className="mt-3 text-sm">{t.loading}</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <UserPlus className="h-9 w-9 text-slate-500" />
            <h3 className="mt-3 text-base font-semibold text-white">{t.emptyTitle}</h3>
            <p className="mt-1 text-sm text-slate-400">{t.emptyDesc}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">{t.colName}</th>
                  <th className="px-5 py-3.5">{t.colContact}</th>
                  <th className="px-5 py-3.5">{t.colTopic}</th>
                  <th className="px-5 py-3.5">{t.colStatus}</th>
                  <th className="px-5 py-3.5">{t.colDate}</th>
                  <th className="px-5 py-3.5 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredLeads.map((lead) => {
                  const phoneDigits = extractPhoneDigits(lead.contact);
                  const isEmail = lead.contact.includes('@');
                  const zaloHref = phoneDigits ? `https://zalo.me/${phoneDigits}` : BRAND.zaloUrl;
                  const telHref = phoneDigits ? `tel:${phoneDigits}` : BRAND.phoneHref;
                  const mailHref = isEmail ? `mailto:${lead.contact}` : BRAND.emailHref;

                  return (
                    <tr key={lead.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-white">{lead.name}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{lead.channel}</div>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="font-mono text-xs text-slate-200">{lead.contact}</div>
                      </td>
                      <td className="px-5 py-4 align-top max-w-xs">
                        <div className="text-xs font-medium text-white">{lead.topic}</div>
                        {lead.note && (
                          <div className="mt-1 text-[11px] text-slate-400 line-clamp-2">{lead.note}</div>
                        )}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <select
                          value={lead.status}
                          disabled={updatingId === lead.id}
                          onChange={(e) => void handleStatusChange(lead.id, e.target.value as LeadStatus)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none transition cursor-pointer disabled:opacity-60 ${STATUS_STYLES[lead.status]}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className="bg-[#080D22] text-slate-100">
                              {t.statusLabels[opt]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap text-xs text-slate-400">
                        {formatDate(lead.createdAt, lang)}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={zaloHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-300 transition hover:bg-sky-400/20"
                            title={t.zalo}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{t.zalo}</span>
                          </a>
                          <a
                            href={telHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-400/20"
                            title={t.call}
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                          <a
                            href={mailHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#d9a466]/30 bg-[#d9a466]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#d9a466] transition hover:bg-[#d9a466]/20"
                            title={t.email}
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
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
              onSubmit={(e) => void handleAddLead(e)}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-[#080D22] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                <h3 className="text-base font-semibold text-white">{t.modalTitle}</h3>
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 px-6 py-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelName}</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.placeholderName}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#00f0ff]/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelChannel}</label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#00f0ff]/50"
                    >
                      <option value="Chat Hub" className="bg-[#080D22]">Chat Hub</option>
                      <option value="Zalo" className="bg-[#080D22]">Zalo</option>
                      <option value="Website" className="bg-[#080D22]">Website</option>
                      <option value="Facebook" className="bg-[#080D22]">Facebook</option>
                      <option value="Email" className="bg-[#080D22]">Email</option>
                      <option value="Hotline" className="bg-[#080D22]">Hotline</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelContact}</label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t.placeholderContact}
                    className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#00f0ff]/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelTopic}</label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={t.placeholderTopic}
                    className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#00f0ff]/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.labelNote}</label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.placeholderNote}
                    className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#00f0ff]/50"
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
    </div>
  );
}

export default LeadsView;
