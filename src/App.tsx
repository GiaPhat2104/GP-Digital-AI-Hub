import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AnalyticsView } from './components/views/AnalyticsView';
import { ChatHubView } from './components/views/ChatHubView';
import { KnowledgeView } from './components/views/KnowledgeView';
import { LeadsView } from './components/views/LeadsView';
import { SettingsView } from './components/views/SettingsView';
import { fetchHealth, fetchSettings } from './lib/api';
import type { HealthStatus, HubSettings, HubView, Language } from './types/hub';

const LANG_STORAGE_KEY = 'gp_hub_lang_v1';

function getInitialLang(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'vi';
}

export function App() {
  const [activeView, setActiveView] = useState<HubView>('chat');
  const [lang, setLang] = useState<Language>(getInitialLang);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [settings, setSettings] = useState<HubSettings | null>(null);
  const [leadsRefreshToken, setLeadsRefreshToken] = useState(0);

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSettingsUpdated = useCallback((nextSettings: HubSettings) => {
    setSettings(nextSettings);
  }, []);

  const handleLeadSaved = useCallback(() => {
    setLeadsRefreshToken((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;

    void fetchHealth().then((status) => {
      if (active) setHealth(status);
    });

    void fetchSettings().then((loaded) => {
      if (!active) return;
      setSettings(loaded);
      try {
        const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (!stored) {
          setLang(loaded.defaultLanguage);
        }
      } catch {
        setLang(loaded.defaultLanguage);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ErrorBoundary>
      <div className="relative flex h-screen w-full overflow-hidden bg-[#030712] text-slate-100">
        {/* Ambient background glow */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#00f0ff]/[0.06] blur-[120px]" />
          <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#d9a466]/[0.05] blur-[120px]" />
        </div>

        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          lang={lang}
          health={health}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
          <Topbar
            activeView={activeView}
            lang={lang}
            onChangeLang={handleChangeLang}
            health={health}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            assistantName={settings?.assistantName}
          />

          <main className="relative flex-1 overflow-y-auto overflow-x-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={activeView === 'chat' ? 'h-full' : 'min-h-full'}
              >
                {activeView === 'chat' && (
                  <ChatHubView
                    lang={lang}
                    health={health}
                    settings={settings}
                    onLeadSaved={handleLeadSaved}
                  />
                )}
                {activeView === 'knowledge' && (
                  <KnowledgeView lang={lang} health={health} />
                )}
                {activeView === 'leads' && (
                  <LeadsView lang={lang} refreshToken={leadsRefreshToken} />
                )}
                {activeView === 'analytics' && <AnalyticsView lang={lang} />}
                {activeView === 'settings' && (
                  <SettingsView
                    lang={lang}
                    settings={settings}
                    onSettingsUpdated={handleSettingsUpdated}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
