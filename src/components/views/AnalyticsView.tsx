import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  Flame,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAnalytics } from '../../lib/api';
import type { AnalyticsSummary, Language } from '../../types/hub';

export interface AnalyticsViewProps {
  lang: Language;
}

const COPY = {
  vi: {
    loading: 'Đang tải dữ liệu phân tích...',
    refresh: 'Làm mới dữ liệu',
    totalChats: 'Tổng lượt hội thoại',
    totalChatsSub: 'Tích lũy trên Hub & Widget',
    avgLatency: 'Độ trễ trung bình',
    avgLatencySub: 'Thời gian phản hồi AI',
    ragHitRate: 'Tỷ lệ RAG Hit',
    ragHitRateSub: 'Trích dẫn từ kho tri thức',
    totalLeads: 'Tổng Leads thu thập',
    totalLeadsSub: 'Từ hội thoại tư vấn',
    dailyTitle: 'Hội thoại theo ngày',
    dailySub: 'So sánh tổng lượt chat và truy xuất RAG',
    totalSeries: 'Tổng chat',
    ragSeries: 'Qdrant RAG',
    modesTitle: 'Phân bổ AI Engine',
    modesSub: 'Tỷ trọng phản hồi theo 3 tầng xử lý',
    modeRag: 'Qdrant RAG',
    modeDirect: 'Gemini Direct',
    modeLocal: 'Local Engine',
    topicsTitle: 'Chủ đề được hỏi nhiều nhất',
    topicsSub: 'Xếp hạng theo số lượt quan tâm',
    docsBadge: 'tài liệu tri thức',
    chatsUnit: 'lượt',
    updatedAt: 'Cập nhật lúc',
  },
  en: {
    loading: 'Loading analytics...',
    refresh: 'Refresh Data',
    totalChats: 'Total Chats',
    totalChatsSub: 'Across Hub & Embed Widget',
    avgLatency: 'Avg Latency',
    avgLatencySub: 'AI response turnaround',
    ragHitRate: 'RAG Hit Rate',
    ragHitRateSub: 'Answers grounded in docs',
    totalLeads: 'Total Leads',
    totalLeadsSub: 'Captured from AI chats',
    dailyTitle: 'Daily Conversations',
    dailySub: 'Total chat volume vs. RAG-powered responses',
    totalSeries: 'Total Chats',
    ragSeries: 'Qdrant RAG',
    modesTitle: 'AI Engine Breakdown',
    modesSub: 'Response share across the 3-tier pipeline',
    modeRag: 'Qdrant RAG',
    modeDirect: 'Gemini Direct',
    modeLocal: 'Local Engine',
    topicsTitle: 'Top Conversation Topics',
    topicsSub: 'Ranked by customer inquiry volume',
    docsBadge: 'knowledge docs',
    chatsUnit: 'chats',
    updatedAt: 'Updated at',
  },
} as const;

export function AnalyticsView({ lang }: AnalyticsViewProps) {
  const t = COPY[lang];
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const summary = await fetchAnalytics();
      setData(summary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-[#00f0ff]" />
        <p className="mt-3 text-sm">{t.loading}</p>
      </div>
    );
  }

  if (!data) return null;

  const maxDaily = Math.max(1, ...data.dailyChats.map((d) => d.count));
  const modeTotal = Math.max(
    1,
    data.modeBreakdown.rag + data.modeBreakdown.direct + data.modeBreakdown.local
  );
  const maxTopic = Math.max(1, ...data.topTopics.map((topic) => topic.count));

  const kpis = [
    {
      label: t.totalChats,
      value: data.totalChats.toLocaleString(),
      sub: t.totalChatsSub,
      icon: MessageSquareText,
      accent: 'text-[#00f0ff]',
      ring: 'border-[#00f0ff]/25 bg-[#00f0ff]/10',
    },
    {
      label: t.avgLatency,
      value: `${data.avgLatencyMs}ms`,
      sub: t.avgLatencySub,
      icon: Zap,
      accent: 'text-emerald-300',
      ring: 'border-emerald-400/25 bg-emerald-400/10',
    },
    {
      label: t.ragHitRate,
      value: `${data.ragHitRate}%`,
      sub: t.ragHitRateSub,
      icon: Sparkles,
      accent: 'text-violet-300',
      ring: 'border-violet-400/25 bg-violet-400/10',
    },
    {
      label: t.totalLeads,
      value: data.totalLeads.toLocaleString(),
      sub: t.totalLeadsSub,
      icon: Users,
      accent: 'text-[#d9a466]',
      ring: 'border-[#d9a466]/25 bg-[#d9a466]/10',
    },
  ];

  const modeRows = [
    {
      key: 'rag',
      label: t.modeRag,
      count: data.modeBreakdown.rag,
      pct: Math.round((data.modeBreakdown.rag / modeTotal) * 100),
      barClass: 'from-emerald-400 to-[#00f0ff]',
      textClass: 'text-emerald-300',
    },
    {
      key: 'direct',
      label: t.modeDirect,
      count: data.modeBreakdown.direct,
      pct: Math.round((data.modeBreakdown.direct / modeTotal) * 100),
      barClass: 'from-[#00f0ff] to-sky-500',
      textClass: 'text-[#00f0ff]',
    },
    {
      key: 'local',
      label: t.modeLocal,
      count: data.modeBreakdown.local,
      pct: Math.round((data.modeBreakdown.local / modeTotal) * 100),
      barClass: 'from-[#d9a466] to-amber-500',
      textClass: 'text-[#d9a466]',
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00f0ff]/25 bg-[#00f0ff]/10 px-3 py-1 font-medium text-[#00f0ff]">
            <Activity className="h-3.5 w-3.5" />
            {data.totalKnowledgeDocs} {t.docsBadge}
          </span>
          {data.updatedAt && (
            <span>
              {t.updatedAt}:{' '}
              {new Date(data.updatedAt).toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.refresh}
        </button>
      </div>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-5 backdrop-blur-xl transition hover:border-white/[0.16]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{kpi.label}</p>
                  <p className="mt-2.5 text-3xl font-bold tracking-tight text-white">{kpi.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${kpi.ring} ${kpi.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Daily conversations bar chart */}
        <div className="xl:col-span-2 rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">{t.dailyTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t.dailySub}</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-t from-sky-600 to-[#00f0ff]" />
                {t.totalSeries}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                {t.ragSeries}
              </span>
            </div>
          </div>

          <div className="mt-8 flex h-60 items-end justify-between gap-2 sm:gap-4 border-b border-white/[0.08] pb-3">
            {data.dailyChats.map((day) => {
              const totalHeightPct = Math.max(6, Math.round((day.count / maxDaily) * 100));
              const ragCount = day.ragCount ?? Math.round(day.count * (data.ragHitRate / 100));
              const ragHeightPct = Math.min(totalHeightPct, Math.max(4, Math.round((ragCount / maxDaily) * 100)));
              const label = day.label || day.date.slice(-5);

              return (
                <div key={day.date || label} className="group flex flex-1 flex-col items-center justify-end h-full">
                  <div className="mb-1.5 text-[11px] font-mono text-slate-300 opacity-80 transition group-hover:text-[#00f0ff] group-hover:opacity-100">
                    {day.count}
                  </div>
                  <div className="relative flex w-full max-w-[44px] flex-1 items-end justify-center">
                    <div
                      style={{ height: `${totalHeightPct}%` }}
                      className="relative w-full rounded-t-xl bg-gradient-to-t from-sky-600/70 to-[#00f0ff]/85 transition-all duration-500 group-hover:brightness-125"
                      title={`${label}: ${day.count} ${t.chatsUnit} (RAG: ${ragCount})`}
                    >
                      <div
                        style={{ height: `${Math.min(100, Math.round((ragHeightPct / totalHeightPct) * 100))}%` }}
                        className="absolute inset-x-0 bottom-0 rounded-t-lg bg-emerald-400/70"
                      />
                    </div>
                  </div>
                  <div className="mt-2.5 text-[11px] font-medium text-slate-400">{label}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Modes Breakdown */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-white">{t.modesTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-400">{t.modesSub}</p>
            </div>
            <Cpu className="h-5 w-5 text-[#00f0ff]" />
          </div>

          <div className="mt-7 space-y-5">
            {modeRows.map((row) => (
              <div key={row.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${row.textClass}`}>{row.label}</span>
                  <span className="font-mono text-slate-300">
                    {row.count} <span className="text-slate-500">({row.pct}%)</span>
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${row.pct}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full bg-gradient-to-r ${row.barClass}`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-white/[0.06] bg-black/30 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{t.ragHitRate}</span>
              <span className="font-mono text-sm font-bold text-emerald-300">{data.ragHitRate}%</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">{t.avgLatency}</span>
              <span className="font-mono text-sm font-bold text-[#00f0ff]">{data.avgLatencyMs}ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Topics Ranking */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#080D22]/85 p-6 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">{t.topicsTitle}</h3>
            <p className="mt-0.5 text-xs text-slate-400">{t.topicsSub}</p>
          </div>
          <Flame className="h-5 w-5 text-[#d9a466]" />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.topTopics.map((item, idx) => {
            const widthPct = Math.max(8, Math.round((item.count / maxTopic) * 100));
            return (
              <div
                key={item.topic}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-white/[0.12]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        idx === 0
                          ? 'bg-[#d9a466]/20 text-[#d9a466] border border-[#d9a466]/35'
                          : idx === 1
                            ? 'bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/30'
                            : 'bg-white/[0.05] text-slate-300 border border-white/[0.08]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="truncate text-sm font-medium text-white">{item.topic}</span>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-slate-300">
                    {item.count} {t.chatsUnit}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${widthPct}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.04 }}
                    className={`h-full rounded-full ${
                      idx === 0
                        ? 'bg-gradient-to-r from-[#d9a466] to-amber-300'
                        : 'bg-gradient-to-r from-[#00f0ff] to-sky-400'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsView;
