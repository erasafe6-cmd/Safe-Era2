import {
  Award,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  Headphones,
  Smartphone,
} from 'lucide-react';

const WHY_CARDS = [
  {
    icon: Smartphone,
    titleAr: 'التعلّم من أي مكان',
    titleEn: 'Learn Anywhere',
    desc: 'وصول مرن من هاتفك أو حاسوبك أثناء العمل أو التنقل أو في المنزل دون قيود زمنية.',
  },
  {
    icon: Headphones,
    titleAr: 'بودكاست السلامة العملي',
    titleEn: 'Practical Safety Podcasts',
    desc: 'أول بودكاست عربي متخصص يحوّل معقدات اللوائح إلى حلقات سمعية تطبيقية واضحة.',
  },
  {
    icon: Compass,
    titleAr: 'مسارات تعلّم مهنية',
    titleEn: 'Professional Learning Paths',
    desc: 'محتوى منهجي مبني وفق معايير OSHA و ISO 45001 و NFPA ومتطلبات المواقع الحديثة.',
  },
  {
    icon: ClipboardCheck,
    titleAr: 'اختبارات تفاعلية',
    titleEn: 'Interactive Assessments',
    desc: 'اختبار مجاني فوري يحدد نقاط الخطأ بدقة مع إتاحة تصحيحها لاحقاً لترسيخ الكفاءة.',
  },
  {
    icon: Award,
    titleAr: 'شهادات واعتمادات رقمية',
    titleEn: 'Digital Certificates',
    desc: 'إصدار تلقائي موحد للشهادة المعتمدة وكارنيه Safe Era واستيكر الخوذة برمز تحقق QR.',
  },
  {
    icon: BriefcaseBusiness,
    titleAr: 'دراسات حالة من مواقع العمل',
    titleEn: 'Real Workplace Case Studies',
    desc: 'تحليلات واقعية ومولدات مخاطر مستمدة من تحديات المصانع ومواقع الإنشاءات والمستودعات.',
  },
];

export function WhyChooseSection() {
  return (
    <section
      id="why-safe-era"
      className="border-t border-slate-200 bg-[#F6F7F8] py-14 lg:py-20 no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="text-xs font-bold text-[#C59B38] font-mono-num uppercase tracking-wider">
            WHY CHOOSE SAFE ERA?
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            لماذا تختار منصة <span dir="ltr">Safe Era</span>؟
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            منظومة تعليمية وتطبيقية متكاملة تجمع بين الوعي السمعي والتأهيل العملي والاعتماد المهني
            الموثق.
          </p>
        </div>

        {/* 6 Responsive Navy & Gold Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.titleEn}
                className="group bg-[#0F172A] border border-[#C59B38]/35 hover:border-[#C59B38] rounded-2xl p-6 text-white transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-[#C59B38]/15 border border-[#C59B38]/50 flex items-center justify-center text-[#E5C158] transition-colors group-hover:bg-[#C59B38] group-hover:text-[#0F172A]">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      dir="ltr"
                      className="text-[11px] font-mono-num text-[#C59B38] uppercase tracking-wide"
                    >
                      {card.titleEn}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{card.titleAr}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Call-to-Action Button */}
        <div className="flex justify-center pt-2">
          <a
            href="#catalog"
            className="px-7 py-3.5 rounded-xl bg-[#0F172A] border border-[#C59B38] text-[#E5C158] hover:bg-[#1E293B] text-sm font-bold transition-colors flex items-center gap-2 shadow-sm"
          >
            <span>ابدأ التعلّم اليوم</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr">Start Learning Today</span>
          </a>
        </div>
      </div>
    </section>
  );
}
