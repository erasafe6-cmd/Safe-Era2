import { Award, BookOpen, Clock, Users } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';
import { AnimatedCounter } from './AnimatedCounter';

interface PlatformStatsSectionProps {
  subscribersCount: number;
  coursesCount: number;
  trainingHours: number;
  certificatesCount: number;
  loading?: boolean;
  lang?: AppLang;
}

export function PlatformStatsSection({
  subscribersCount,
  coursesCount,
  trainingHours,
  certificatesCount,
  loading = false,
  lang = 'ar',
}: PlatformStatsSectionProps) {
  const t = UI_STRINGS[lang]?.stats || UI_STRINGS.ar.stats;

  const stats = [
    {
      id: 'subscribers',
      label: t.items[0].label,
      sublabel: t.items[0].sublabel,
      value: subscribersCount,
      icon: Users,
      accent: 'text-[#E5C158]',
    },
    {
      id: 'courses',
      label: t.items[1].label,
      sublabel: t.items[1].sublabel,
      value: coursesCount,
      icon: BookOpen,
      accent: 'text-emerald-400',
    },
    {
      id: 'hours',
      label: t.items[2].label,
      sublabel: t.items[2].sublabel,
      value: trainingHours,
      icon: Clock,
      accent: 'text-[#E5C158]',
    },
    {
      id: 'certificates',
      label: t.items[3].label,
      sublabel: t.items[3].sublabel,
      value: certificatesCount,
      icon: Award,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <section
      id="platform-stats"
      aria-label={t.title}
      className="bg-[#0F172A] text-white border-y border-[#C59B38]/30 py-10 no-print overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#E5C158]">
              {t.kicker}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {t.title}
            </h2>
          </div>
          <p className="text-xs text-slate-300 max-w-md">
            {t.subtitle}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -3 }}
                className="bg-slate-900/70 border border-slate-700/80 hover:border-[#C59B38]/60 rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">{item.label}</span>
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.4,
                      delay: idx * 0.09 + 0.15,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="w-9 h-9 rounded-lg bg-slate-800 border border-[#C59B38]/30 flex items-center justify-center shrink-0"
                  >
                    <Icon className={`w-4 h-4 ${item.accent}`} />
                  </motion.div>
                </div>

                <div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono-num tabular-nums text-white">
                    <AnimatedCounter
                      value={item.value}
                      loading={loading}
                      triggerOnView
                      durationMs={1400}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{item.sublabel}</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
