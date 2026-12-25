import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Database,
  Mail,
  MessageSquareText,
  Phone,
  Settings,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BRAND, HUB_COPY } from '../../data/brand';
import type { HealthStatus, HubView, Language } from '../../types/hub';

export interface SidebarProps {
  activeView: HubView;
  onSelectView: (view: HubView) => void;
  lang: Language;
  health: HealthStatus | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: HubView; icon: typeof MessageSquareText }> = [
  { id: 'chat', icon: MessageSquareText },
  { id: 'knowledge', icon: Database },
  { id: 'leads', icon: Users },
  { id: 'analytics', icon: BarChart3 },
  { id: 'settings', icon: Settings },
];

function StatusBadgeContent({ health, lang, collapsed }: { health: HealthStatus | null; lang: Language; collapsed: boolean }) {
  const copy = HUB_COPY[lang];
  const isRag = health?.mode === 'rag' && !health.offline;
  const isDirect = health?.mode === 'direct' && !health.offline;
  const isLocalOnline = health?.mode === 'local' && !health.offline;

  const dotClass = isRag
    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
    : isDirect
      ? 'bg-[#00f0ff] shadow-[0_0_10px_rgba(0,240,255,0.8)]'
      : isLocalOnline
        ? 'bg-[#d9a466] shadow-[0_0_10px_rgba(217,164,102,0.8)]'
        : 'bg-slate-400';

  const label = isRag
    ? copy.status.rag
    : isDirect
      ? copy.status.direct
      : isLocalOnline
        ? copy.status.local
        : copy.status.offline;

  const sub = isRag
    ? lang === 'vi'
      ? 'Vector DB đã kết nối'
      : 'Vector DB connected'
    : isDirect
      ? lang === 'vi'
        ? 'Gemini trực tiếp'
        : 'Direct Gemini API'
      : isLocalOnline
        ? lang === 'vi'
          ? 'API nội bộ hoạt động'
          : 'Local engine active'
        : lang === 'vi'
          ? 'Chế độ tĩnh dự phòng'
          : 'Static fallback active';

  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] ${
        collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5'
      }`}
      title={`${label} — ${sub}`}
    >
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full animate-pulse ${dotClass}`} />
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-white">{label}</div>
          <div className="truncate text-[11px] text-slate-400">{sub}</div>
        </div>
      )}
    </div>
  );
}

function SidebarBody({
  activeView,
  onSelectView,
  lang,
  health,
  collapsed,
  onToggleCollapse,
  isMobile = false,
  onCloseMobile,
}: SidebarProps & { isMobile?: boolean }) {
  const copy = HUB_COPY[lang];
  const compact = !isMobile && collapsed;

  return (
    <div className="flex h-full flex-col bg-[#070C1E] text-slate-100">
      {/* Brand Header */}
      <div
        className={`flex h-16 items-center border-b border-white/[0.08] ${
          compact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            if (isMobile) onCloseMobile();
          }}
          className="flex min-w-0 items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00f0ff]/30 bg-[#080D22] p-1 shadow-[0_0_20px_rgba(0,240,255,0.12)]">
            <img
              src={BRAND.assets.logoMark}
              alt={BRAND.name}
              className="h-full w-full object-contain"
            />
          </div>
          {!compact && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-wide text-white">
                {BRAND.name}
              </div>
              <div className="truncate text-[11px] font-medium text-[#00f0ff]">
                {copy.brandSubtitle}
              </div>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : !compact ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={copy.collapseSidebar}
            title={copy.collapseSidebar}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:border-[#00f0ff]/40 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Expand Button when collapsed */}
      {compact && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={copy.expandSidebar}
            title={copy.expandSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-slate-400 transition hover:border-[#00f0ff]/40 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className={`flex-1 space-y-1.5 overflow-y-auto py-4 ${compact ? 'px-2' : 'px-3'}`}>
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const active = activeView === id;
          const item = copy.nav[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectView(id);
                if (isMobile) onCloseMobile();
              }}
              title={compact ? item.label : undefined}
              className={`group relative flex w-full items-center rounded-xl transition-all duration-200 ${
                compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
              } ${
                active
                  ? 'border border-[#00f0ff]/35 bg-[#00f0ff]/10 text-white shadow-[0_0_24px_rgba(0,240,255,0.08)]'
                  : 'border border-transparent text-slate-400 hover:border-white/[0.08] hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'}
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#00f0ff]"
                />
              )}
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition ${
                  active ? 'text-[#00f0ff]' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              {!compact && (
                <span className="truncate text-sm font-medium">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Status & Quick Links */}
      <div className={`space-y-3 border-t border-white/[0.08] py-4 ${compact ? 'px-2' : 'px-3'}`}>
        <StatusBadgeContent health={health} lang={lang} collapsed={compact} />

        {!compact ? (
          <div className="space-y-2">
            <div className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {copy.quickLinks}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 transition hover:border-[#00f0ff]/40 hover:bg-[#00f0ff]/10 hover:text-[#00f0ff]"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Zalo</span>
              </a>
              <a
                href={BRAND.phoneHref}
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 transition hover:border-[#d9a466]/40 hover:bg-[#d9a466]/10 hover:text-[#d9a466]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Hotline</span>
              </a>
              <a
                href={BRAND.emailHref}
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email</span>
              </a>
            </div>
            <a
              href={BRAND.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-[#00f0ff]/35 hover:text-[#00f0ff]"
            >
              <span className="font-mono">github.com/GiaPhat2104</span>
              <span className="text-[10px] text-slate-500">{BRAND.activeSince}</span>
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noreferrer"
              title="Zalo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:border-[#00f0ff]/40 hover:text-[#00f0ff]"
            >
              <Zap className="h-3.5 w-3.5" />
            </a>
            <a
              href={BRAND.phoneHref}
              title={`Hotline ${BRAND.phoneDisplay}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:border-[#d9a466]/40 hover:text-[#d9a466]"
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
            <a
              href={BRAND.emailHref}
              title={BRAND.email}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 transition hover:border-white/25 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-white/[0.08] transition-[width] duration-300 ease-out lg:block ${
          props.collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarBody {...props} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {props.mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.button
              type="button"
              aria-label="Close navigation backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={props.onCloseMobile}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[272px] max-w-[85vw] border-r border-white/[0.08] shadow-2xl"
            >
              <SidebarBody {...props} isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
