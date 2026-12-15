import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { ResearchAnalyticsSummary, SafetyResearchRecord } from '../types/platform';

interface SafetyResearchLibraryPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function SafetyResearchLibraryPage({
  user: _user,
  onNavigate,
}: SafetyResearchLibraryPageProps) {
  const [records, setRecords] = useState<SafetyResearchRecord[]>([]);
  const [analytics, setAnalytics] = useState<ResearchAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selected, setSelected] = useState<SafetyResearchRecord | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch('/api/research/library');
        const data = (await res.json()) as {
          ok?: boolean;
          records?: SafetyResearchRecord[];
          analytics?: ResearchAnalyticsSummary;
        };
        if (data.ok && Array.isArray(data.records)) {
          setRecords(data.records);
          setSelected(data.records[0] || null);
        }
        if (data.ok && data.analytics) {
          setAnalytics(data.analytics);
        }
      } catch {
        // ignore load error
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function selectRecord(rec: SafetyResearchRecord) {
    setSelected(rec);
    try {
      await fetch(`/api/research/${encodeURIComponent(rec.researchId)}/view`, {
        method: 'POST',
      });
    } catch {
      // ignore view counter error
    }
  }

  const filtered = records.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      r.extracted.title,
      r.extracted.summary,
      r.extracted.industry,
      r.extracted.country,
      r.extracted.organization,
      ...r.analysis.rootCauseCategories,
    ]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('/news')}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Safe Era Safety Research Library</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Safety Intelligence
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/careers')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Career Center
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/#catalog')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/#standards')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Standards
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai-research')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              AI Research Console
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
              <BookOpen className="w-4 h-4" />
              <span>Safe Era Technical Research Repository</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white text-balance">
              Safety Research Library, Root Causes &amp; Lessons Learned
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Verified safety dossiers linking original regulatory sources, systemic root causes, engineering controls, and Safe Era competency courses.
            </p>
          </div>

          {analytics && (
            <div className="grid grid-cols-2 gap-4 shrink-0 text-xs">
              <div>
                <div className="text-slate-400">Validated Dossiers</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                  {analytics.sourcesAnalyzed}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Lessons Captured</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                  {analytics.lessonsLearnedGenerated}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            aria-label="Search research library"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search research dossiers, root causes, OSHA, ISO, NFPA..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F172A] border border-slate-700 text-xs text-white"
          />
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading Safety Research Library...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3">
              {filtered.map((rec) => (
                <button
                  key={rec.researchId}
                  type="button"
                  data-testid="research-library-card"
                  onClick={() => void selectRecord(rec)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer space-y-2 ${
                    selected?.researchId === rec.researchId
                      ? 'bg-[#0F172A] border-emerald-500'
                      : 'bg-[#0F172A] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-emerald-400 font-bold">{rec.contentType}</span>
                    <span>
                      {rec.sourceValidation.tier} · {rec.extracted.country}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-white line-clamp-2">
                    {rec.extracted.title}
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{rec.extracted.summary}</p>
                </button>
              ))}
            </div>

            {selected && (
              <article
                data-testid="research-library-detail"
                className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5 text-xs"
              >
                <div className="space-y-2 border-b border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      {selected.extracted.organization} · {selected.extracted.industry}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{selected.sourceValidation.tier} Source</span>
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white">{selected.extracted.title}</h2>
                  <p className="text-sm text-slate-300 leading-relaxed">{selected.extracted.summary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Root Causes</span>
                    </div>
                    <ul className="list-disc pl-4 text-slate-300 space-y-1">
                      {selected.analysis.rootCauses.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-extrabold text-emerald-300">Lessons Learned</div>
                    <ul className="list-disc pl-4 text-slate-300 space-y-1">
                      {selected.lessonsEngine.lessonsLearned.map((l, i) => (
                        <li key={i}>{l}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-4">
                  <div className="font-extrabold text-white">Related Safe Era Training &amp; Standards</div>
                  <div className="space-y-2">
                    {selected.knowledgeEnrichment.linkedCourses.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onNavigate(c.route)}
                        className="w-full text-left p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-white font-semibold flex items-center justify-between cursor-pointer"
                      >
                        <span>{c.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400 pt-1">
                    Standards: {selected.knowledgeEnrichment.relatedStandards.map((s) => s.title).join(' · ')}
                  </div>
                </div>
              </article>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
