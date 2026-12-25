import { Globe, Menu, Sparkles } from 'lucide-react';
import { HUB_COPY } from '../../data/brand';
import type { HealthStatus, HubView, Language } from '../../types/hub';

export interface TopbarProps {
  activeView: HubView;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  health: HealthStatus | null;
  onOpenMobileMenu: () => void;
  assistantName?: string;
}

export function Topbar({
  activeView,
  lang,
  onChangeLang,
  health,
  onOpenMobileMenu,
  assistantName,
}: TopbarProps) {
  const copy = HUB_COPY[lang];
  const meta = copy.nav[activeView];

  const mode = health?.mode ?? 'local';
  const isRag = mode === 'rag' && !health?.offline;
  const isDirect = mode === 'direct' && !health?.offline;

  const badgeLabel = isRag
    ? copy.status.rag
    : isDirect
      ? copy.status.direct
      : copy.status.local;

  const badgeClasses = isRag
    ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300'
    : isDirect
      ? 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff]'
      : 'border-[#d9a466]/35 bg-[#d9a466]/10 text-[#d9a466]';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#030712]/85 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-200 transition hover:border-[#00f0ff]/40 hover:text-white lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
              {activeView === 'chat' && assistantName ? assistantName : meta.label}
            </h1>
            {activeView === 'chat' && (
              <span className="hidden rounded-md border border-[#d9a466]/30 bg-[#d9a466]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d9a466] sm:inline-block">
                PRO
              </span>
            )}
          </div>
          <p className="truncate text-xs text-slate-400">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {/* Live Mode Badge */}
        <div
          className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold sm:inline-flex ${badgeClasses}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{badgeLabel}</span>
        </div>

        {/* VI / EN Language Switch */}
        <div
          className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#080D22] p-0.5"
          role="group"
          aria-label="Language switch"
        >
          <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-slate-500 sm:block" />
          {(['vi', 'en'] as const).map((code) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                  active
                    ? 'bg-[#00f0ff] text-[#030712] shadow-[0_0_16px_rgba(0,240,255,0.35)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
