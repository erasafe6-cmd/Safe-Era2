import { Award, BookOpen, Clock, Users } from 'lucide-react';

interface PlatformStatsSectionProps {
  subscribersCount: number;
  coursesCount: number;
  trainingHours: number;
  certificatesCount: number;
  loading?: boolean;
}

export function PlatformStatsSection({
  subscribersCount,
  coursesCount,
  trainingHours,
  certificatesCount,
  loading = false,
}: PlatformStatsSectionProps) {
  const stats = [
    {
      id: 'subscribers',
      label: 'عدد المشتركين',
      sublabel: 'عضو مسجل على المنصة',
      value: subscribersCount,
      icon: Users,
      accent: 'text-[#E5C158]',
    },
    {
      id: 'courses',
      label: 'الكورسات والبرامج المقدمة',
      sublabel: 'برنامج تدريبي وحلقة متخصصة',
      value: coursesCount,
      icon: BookOpen,
      accent: 'text-emerald-400',
    },
    {
      id: 'hours',
      label: 'عدد ساعات التدريب',
      sublabel: 'ساعة محتوى وتأهيل عملي',
      value: trainingHours,
      icon: Clock,
      accent: 'text-[#E5C158]',
    },
    {
      id: 'certificates',
      label: 'الشهادات الصادرة',
      sublabel: 'شهادة وكارنيه واستيكر معتمد',
      value: certificatesCount,
      icon: Award,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <section
      id="platform-stats"
      aria-label="إحصائيات منصة Safe Era"
      className="bg-[#0F172A] text-white border-y border-[#C59B38]/30 py-10 no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#E5C158]">
              أرقام وإنجازات منصة Safe Era
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              إحصائيات المنصة والتدريب المباشرة
            </h2>
          </div>
          <p className="text-xs text-slate-300 max-w-md">
            بيانات حية تعكس حجم المجتمع المهني والبرامج المقدمة وساعات التأهيل والاعتمادات
            الموثقة.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="bg-slate-900/70 border border-slate-700/80 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">{item.label}</span>
                  <div className="w-9 h-9 rounded-lg bg-slate-800 border border-[#C59B38]/30 flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${item.accent}`} />
                  </div>
                </div>

                <div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono-num tabular-nums text-white">
                    {loading ? '—' : item.value.toLocaleString('en-US')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{item.sublabel}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
