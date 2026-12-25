import { motion } from 'framer-motion';
import {
  Check,
  Code2,
  Copy,
  Globe,
  Loader2,
  Rocket,
  Save,
  Settings2,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { BRAND } from '../../data/brand';
import { fetchSettings, saveSettings } from '../../lib/api';
import type { HubSettings, Language } from '../../types/hub';

export interface SettingsViewProps {
  lang: Language;
  settings: HubSettings | null;
  onSettingsUpdated: (settings: HubSettings) => void;
}

const DEFAULT_FORM: HubSettings = {
  assistantName: 'GP Digital AI Assistant',
  greetingVi:
    'Xin chào! Tôi là trợ lý AI của GP DIGITAL. Tôi có thể tư vấn dịch vụ thiết kế website, AI Chatbot RAG và báo giá cho bạn.',
  greetingEn:
    'Hello! I am the GP DIGITAL AI Assistant. I can help with web engineering, RAG AI chatbots, pricing, and project consultation.',
  hotline: BRAND.phoneDisplay,
  zaloUrl: BRAND.zaloUrl,
  email: BRAND.email,
  brandTagline: BRAND.taglineVi,
  defaultLanguage: 'vi',
};

const COPY = {
  vi: {
    formTitle: 'Cấu hình Trợ lý AI & Thương hiệu',
    formSub: 'Các thay đổi được lưu vào backend và đồng bộ ngay sang Chat Hub.',
    assistantName: 'Tên trợ lý AI',
    defaultLanguage: 'Ngôn ngữ mặc định',
    langVi: 'Tiếng Việt (VI)',
    langEn: 'English (EN)',
    tagline: 'Brand Tagline',
    hotline: 'Hotline',
    zaloUrl: 'Link Zalo',
    email: 'Email liên hệ',
    greetingVi: 'Lời chào (Tiếng Việt)',
    greetingEn: 'Lời chào (English)',
    saveBtn: 'Lưu cài đặt',
    saving: 'Đang lưu...',
    savedToast: 'Đã lưu cấu hình thành công!',
    embedTitle: 'Mã nhúng Widget Website',
    embedSub: 'Sao chép đoạn mã bên dưới và dán vào bất kỳ website nào (WordPress, Next.js, HTML thuần...).',
    tabIframe: 'Iframe trực tiếp',
    tabFloating: 'Nút chat nổi',
    copySnippet: 'Sao chép mã',
    copied: 'Đã sao chép',
    deployTitle: 'Checklist triển khai Production',
    deploySub: '3 cách chạy GP Digital AI Assistant Hub nhanh nhất trên hạ tầng riêng hoặc cloud.',
    deployVercel: 'Vercel (Frontend + Serverless API)',
    deployDocker: 'Docker Compose (Hub + Qdrant local)',
    deployNode: 'Node.js VPS / PM2',
  },
  en: {
    formTitle: 'AI Assistant & Brand Settings',
    formSub: 'Changes are persisted to the backend and applied immediately in Chat Hub.',
    assistantName: 'Assistant Name',
    defaultLanguage: 'Default Language',
    langVi: 'Vietnamese (VI)',
    langEn: 'English (EN)',
    tagline: 'Brand Tagline',
    hotline: 'Hotline',
    zaloUrl: 'Zalo URL',
    email: 'Contact Email',
    greetingVi: 'Greeting Message (Vietnamese)',
    greetingEn: 'Greeting Message (English)',
    saveBtn: 'Save Settings',
    saving: 'Saving...',
    savedToast: 'Settings saved successfully!',
    embedTitle: 'Website Embed Widget Generator',
    embedSub: 'Copy and paste this snippet into any website (WordPress, Next.js, static HTML, etc.).',
    tabIframe: 'Direct Iframe',
    tabFloating: 'Floating Widget',
    copySnippet: 'Copy Snippet',
    copied: 'Copied',
    deployTitle: 'Production Deployment Checklist',
    deploySub: 'Three quick ways to deploy GP Digital AI Assistant Hub.',
    deployVercel: 'Vercel (Frontend + Serverless API)',
    deployDocker: 'Docker Compose (Hub + local Qdrant)',
    deployNode: 'Node.js VPS / PM2',
  },
} as const;

export function SettingsView({ lang, settings, onSettingsUpdated }: SettingsViewProps) {
  const t = COPY[lang];

  const [form, setForm] = useState<HubSettings>(settings ?? DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [embedTab, setEmbedTab] = useState<'iframe' | 'floating'>('iframe');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setForm(settings);
      return;
    }
    void fetchSettings().then((loaded) => {
      setForm(loaded);
      onSettingsUpdated(loaded);
    });
  }, [settings, onSettingsUpdated]);

  const origin = useMemo(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      return window.location.origin;
    }
    return 'https://ai.gpdigital.vn';
  }, []);

  const iframeSnippet = useMemo(
    () =>
      `<iframe\n  src="${origin}"\n  title="${form.assistantName}"\n  width="420"\n  height="680"\n  style="border:1px solid rgba(0,240,255,0.25);border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,0.45);"\n  allow="clipboard-write"\n></iframe>`,
    [origin, form.assistantName]
  );

  const floatingSnippet = useMemo(
    () =>
      `<!-- ${form.assistantName} Floating Widget -->\n<div id="gp-ai-root"></div>\n<script>\n(function () {\n  var btn = document.createElement('button');\n  btn.innerText = 'AI Chat';\n  btn.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:9999;padding:12px 18px;border:0;border-radius:999px;background:linear-gradient(135deg,#00f0ff,#38bdf8);color:#030712;font-weight:700;cursor:pointer;box-shadow:0 10px 30px rgba(0,240,255,.35)';\n  var frame = document.createElement('iframe');\n  frame.src = '${origin}';\n  frame.title = '${form.assistantName.replace(/'/g, '')}';\n  frame.style.cssText = 'position:fixed;right:20px;bottom:78px;z-index:9999;width:390px;max-width:calc(100vw - 40px);height:620px;max-height:75vh;border:1px solid rgba(0,240,255,.3);border-radius:16px;display:none;background:#030712;box-shadow:0 24px 64px rgba(0,0,0,.6)';\n  btn.onclick = function () {\n    var open = frame.style.display === 'block';\n    frame.style.display = open ? 'none' : 'block';\n    btn.innerText = open ? 'AI Chat' : 'Close';\n  };\n  document.body.appendChild(frame);\n  document.body.appendChild(btn);\n})();\n</script>`,
    [origin, form.assistantName]
  );

  const activeSnippet = embedTab === 'iframe' ? iframeSnippet : floatingSnippet;

  const deployItems = [
    {
      key: 'vercel',
      title: t.deployVercel,
      cmd: 'npx vercel --prod',
    },
    {
      key: 'docker',
      title: t.deployDocker,
      cmd: 'docker compose up -d --build',
    },
    {
      key: 'node',
      title: t.deployNode,
      cmd: 'npm run build && npm run start',
    },
  ];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await saveSettings(form);
      setForm(saved);
      onSettingsUpdated(saved);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 xl:grid-cols-12">
      {/* Settings Form */}
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={(e) => void handleSubmit(e)}
        className="xl:col-span-7 rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00f0ff]/25 bg-[#00f0ff]/10 text-[#00f0ff]">
              <Settings2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{t.formTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t.formSub}</p>
            </div>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              {t.savedToast}
            </span>
          )}
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.assistantName}</label>
              <input
                type="text"
                value={form.assistantName}
                onChange={(e) => setForm((prev) => ({ ...prev, assistantName: e.target.value }))}
                className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.defaultLanguage}</label>
              <div className="relative">
                <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={form.defaultLanguage}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultLanguage: e.target.value === 'en' ? 'en' : 'vi',
                    }))
                  }
                  className="w-full rounded-xl border border-white/[0.1] bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
                >
                  <option value="vi" className="bg-[#080D22]">{t.langVi}</option>
                  <option value="en" className="bg-[#080D22]">{t.langEn}</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.tagline}</label>
            <input
              type="text"
              value={form.brandTagline}
              onChange={(e) => setForm((prev) => ({ ...prev, brandTagline: e.target.value }))}
              className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.hotline}</label>
              <input
                type="text"
                value={form.hotline}
                onChange={(e) => setForm((prev) => ({ ...prev, hotline: e.target.value }))}
                className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.zaloUrl}</label>
              <input
                type="url"
                value={form.zaloUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, zaloUrl: e.target.value }))}
                className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.email}</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#00f0ff]/50"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.greetingVi}</label>
            <textarea
              rows={3}
              value={form.greetingVi}
              onChange={(e) => setForm((prev) => ({ ...prev, greetingVi: e.target.value }))}
              className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm leading-relaxed text-white outline-none transition focus:border-[#00f0ff]/50"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">{t.greetingEn}</label>
            <textarea
              rows={3}
              value={form.greetingEn}
              onChange={(e) => setForm((prev) => ({ ...prev, greetingEn: e.target.value }))}
              className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-sm leading-relaxed text-white outline-none transition focus:border-[#00f0ff]/50"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-white/[0.08] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-sky-400 px-5 py-2.5 text-sm font-semibold text-[#030712] shadow-[0_0_24px_rgba(0,240,255,0.22)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? t.saving : t.saveBtn}
          </button>
        </div>
      </motion.form>

      {/* Embed Widget + Deployment Checklist */}
      <div className="xl:col-span-5 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d9a466]/30 bg-[#d9a466]/10 text-[#d9a466]">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{t.embedTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{t.embedSub}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEmbedTab('iframe')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                embedTab === 'iframe'
                  ? 'border border-[#00f0ff]/35 bg-[#00f0ff]/15 text-[#00f0ff]'
                  : 'border border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {t.tabIframe}
            </button>
            <button
              type="button"
              onClick={() => setEmbedTab('floating')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                embedTab === 'floating'
                  ? 'border border-[#00f0ff]/35 bg-[#00f0ff]/15 text-[#00f0ff]'
                  : 'border border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {t.tabFloating}
            </button>
          </div>

          <div className="relative mt-4">
            <pre className="max-h-64 overflow-auto rounded-xl border border-white/[0.08] bg-black/60 p-4 font-mono text-[11px] leading-relaxed text-[#00f0ff]/90">
              {activeSnippet}
            </pre>
            <button
              type="button"
              onClick={() => void handleCopy('embed', activeSnippet)}
              className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080D22]/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff] cursor-pointer"
            >
              {copiedKey === 'embed' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'embed' ? t.copied : t.copySnippet}
            </button>
          </div>
        </motion.div>

        {/* Deployment Checklist */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{t.deployTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t.deploySub}</p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {deployItems.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-white/[0.06] bg-black/40 p-3.5"
              >
                <div className="text-xs font-medium text-slate-200">{item.title}</div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-[11px] text-[#00f0ff]">
                    $ {item.cmd}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.key, item.cmd)}
                    className="shrink-0 rounded-lg border border-white/[0.1] bg-white/[0.04] p-1.5 text-slate-300 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff] cursor-pointer"
                    aria-label={t.copySnippet}
                  >
                    {copiedKey === item.key ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default SettingsView;
