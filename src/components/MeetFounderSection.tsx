import { Award, BookOpenCheck, ShieldCheck } from 'lucide-react';

export function MeetFounderSection() {
  return (
    <section
      id="founder"
      className="border-t border-slate-200 bg-white py-14 lg:py-20 no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Right Column in RTL: Founder Profile, Story, Vision & 3 Stat Cards */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-bold tracking-wide text-[#064E3B] flex items-center gap-2">
                <span>تعرّف على المؤسس</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="text-[#C59B38] font-mono-num uppercase">
                  Meet the Founder
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                محمد زين العابدين
              </h2>
              <div dir="ltr" className="text-base font-semibold text-[#0F172A] tracking-tight">
                Mohamed Zain El Abdeen
              </div>
              <p className="text-sm font-semibold text-[#064E3B]">
                متخصص ومدرب في السلامة والصحة المهنية ·{' '}
                <span dir="ltr" className="text-slate-600 font-medium">
                  Occupational Safety and Health Professional and Trainer
                </span>
              </p>
            </div>

            {/* Founder Story (Verbatim User Narrative) */}
            <div className="bg-[#F6F7F8] border border-slate-200 rounded-2xl p-6 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                بدأت رحلتي في مجال السلامة والصحة المهنية من مواقع العمل الحقيقية، حيث رأيت كيف يمكن
                لمعلومة بسيطة أن تمنع حادثًا خطيرًا أو تنقذ حياة شخص.
              </p>
              <p>
                خلال سنوات عملي كمتخصص ومدرب في السلامة والصحة المهنية، لاحظت وجود فجوة كبيرة بين
                المعلومات النظرية التي يحصل عليها الكثير من العاملين وبين الواقع العملي داخل مواقع
                العمل والمصانع والمشروعات.
              </p>
              <p className="font-bold text-slate-900">من هنا جاءت فكرة Safe Era.</p>
              <p>
                لم أكن أريد إنشاء منصة لبيع الكورسات فقط، بل أردت بناء مجتمع مهني يساعد الجميع على
                تعلم السلامة بطريقة سهلة وعملية من خلال البودكاست، الفيديوهات التوعوية، الدورات
                التدريبية، والاختبارات التفاعلية.
              </p>
              <p>رسالتي هي جعل ثقافة السلامة متاحة لكل شخص، في أي مكان، وفي أي وقت.</p>
              <p className="font-semibold text-[#064E3B]">
                لأن السلامة ليست مجرد لوائح وإجراءات، بل أسلوب حياة ومسؤولية مشتركة.
              </p>
              <div className="pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                محمد زين العابدين
              </div>
            </div>

            {/* 3 Highlight Stat Cards */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">Years of Experience</span>
                  <Award className="w-4 h-4" />
                </div>
                <div className="text-xl font-bold font-mono-num">+١٠ سنوات</div>
                <div className="text-xs text-slate-300">خبرة ميدانية وتدريبية في المواقع والمصانع</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">Training Programs</span>
                  <BookOpenCheck className="w-4 h-4" />
                </div>
                <div dir="ltr" className="text-lg font-bold font-mono-num text-right">
                  OSHA · ISO 45001
                </div>
                <div className="text-xs text-slate-300">برامج تطبيقية ومسارات اعتماد متكاملة</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">Safety Mission</span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-lg font-bold">ثقافة حياة</div>
                <div className="text-xs text-slate-300">نشر الوعي العملي والوقاية قبل وقوع الخطر</div>
              </div>
            </div>
          </div>

          {/* Left Column in RTL: Official Founder Portrait */}
          <div className="lg:col-span-5">
            <div className="relative bg-[#0B1120] border-2 border-[#C59B38]/70 rounded-2xl p-4 sm:p-5 text-white shadow-lg overflow-hidden">
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden border border-[#C59B38]/40 bg-[#0F172A]">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-21_at_2.19.34_PM_4018ed57.jpeg"
                  alt="م. محمد زين العابدين — مؤسس منصة Safe Era"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1120]/95 via-[#0B1120]/70 to-transparent p-4 pt-10 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-white">م. محمد زين العابدين</div>
                    <div className="text-xs text-[#E5C158]">
                      مؤسس منصة Safe Era للسلامة والصحة المهنية
                    </div>
                  </div>
                  <img
                    src="/assets/aistudio/logo_b3db4c48.png"
                    alt="Safe Era"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded object-contain bg-[#0B1120]/90 p-0.5 border border-[#C59B38]/50 shrink-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
