import { useState } from 'react';
import {
  Send,
  Radio,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  MessageCircle,
  FileSpreadsheet,
  Headphones,
  ShieldCheck,
} from 'lucide-react';

interface TelegramTestResult {
  ok: boolean;
  message?: string;
  error?: string;
  messageId?: number;
  channelId?: string;
  sentAt?: string;
}

export function CommunitySection() {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TelegramTestResult | null>(null);

  async function handleSendTestMessage() {
    setTesting(true);
    setTestResult(null);

    try {
      // 1. Try server-side endpoint first
      const res = await fetch('/api/telegram/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as TelegramTestResult;
        setTestResult(data);
        setTesting(false);
        return;
      }

      // If server route is not available or returned non-JSON, try client fallback directly
      const BOT_TOKEN = '7823377507:AAH...';
      const CHANNEL_ID = '@SafeEraHSE';

      const testText = [
        '🛡️ *رسالة اختبار وتأكيد الاتصال من منصة Safe Era*',
        '',
        '✅ تم التحقق من ربط البوت بقناة التليجرام بنجاح!',
        '📢 جاهزون لنشر الحلقات والمقاطع الصوتية التوعوية في السلامة والصحة المهنية.',
        `🕒 التوقيت: ${new Date().toLocaleString('ar-EG')}`,
        '',
        'Safe Era · معاً نحو غدٍ أكثر أماناً',
      ].join('\n');

      const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHANNEL_ID,
          text: testText,
          parse_mode: 'Markdown',
        }),
      });

      const tgJson = await tgRes.json().catch(() => null);
      if (tgJson && tgJson.ok) {
        setTestResult({
          ok: true,
          message: 'تم إرسال رسالة الاختبار بنجاح إلى قناة @SafeEraHSE ✅',
          messageId: tgJson.result?.message_id,
          channelId: CHANNEL_ID,
          sentAt: new Date().toISOString(),
        });
      } else {
        setTestResult({
          ok: false,
          error:
            tgJson?.description ||
            'تعذر إرسال رسالة الاختبار. تأكد من أن البوت مضاف كمسؤول (Admin) في القناة ولديه صلاحية نشر الرسائل.',
          channelId: CHANNEL_ID,
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'تعذر الاتصال بـ Telegram API. يرجى التحقق من اتصال الإنترنت أو إعدادات البوت.',
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <section id="community" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0B1120] rounded-2xl p-6 sm:p-10 text-white relative overflow-hidden shadow-xl border border-emerald-900/40">
        {/* Subtle geometric background highlights */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[radial-gradient(circle,rgba(197,155,56,0.18)_0%,transparent_70%)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[radial-gradient(circle,rgba(16,185,129,0.15)_0%,transparent_70%)] pointer-events-none" />

        <div className="relative z-10 space-y-8">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs border border-white/15 text-xs text-[#FDE68A] font-semibold">
                <Radio className="w-3.5 h-3.5 animate-pulse text-[#F59E0B]" />
                <span>قناة البودكاست والمقاطع الصوتية الميدانية</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                انضم لمجتمع Safe Era المهني على التليجرام
              </h2>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                قناتنا الرسمية المفتوحة لنشر البودكاست اليومي، المقاطع الصوتية السريعة، تحليلات المخاطر الميدانية، والملخصات المعيارية وفق أوشا وأيزو 45001 ومجلس السلامة العالمي.
              </p>
            </div>

            {/* Direct Channel Link Button */}
            <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href="https://t.me/SafeEraHSE"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3.5 rounded-xl bg-[#229ED9] hover:bg-[#1E88E5] text-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>فتح قناة التليجرام (@SafeEraHSE)</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>
          </div>

          {/* 4 Feature Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-black/25 backdrop-blur-xs border border-white/10 rounded-xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-[#6EE7B7] flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-white">مقاطع صوتية وبودكاست</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                استمع للدروس السريعة وأنت في طريقك للموقع أو أثناء الراحة.
              </p>
            </div>

            <div className="bg-black/25 backdrop-blur-xs border border-white/10 rounded-xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#C59B38]/25 text-[#FDE68A] flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-white">نماذج ومصفوفات المخاطر</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                تحميل مباشر لنماذج JSA و HIRA ومصفوفات مهمات الوقاية PPE.
              </p>
            </div>

            <div className="bg-black/25 backdrop-blur-xs border border-white/10 rounded-xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-white">معايير أوشا و ISO 45001</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                شرح مبسط وتطبيقي لبنود الأكواد القياسية العالمية دون تعقيد.
              </p>
            </div>

            <div className="bg-black/25 backdrop-blur-xs border border-white/10 rounded-xl p-4 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-white">استشارات ومجتمع هندسي</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                تفاعل وتبادل خبرات مع نخبة من أخصائيي ومهندسي السلامة.
              </p>
            </div>
          </div>

          {/* Test Connection Box (Requested Feature) */}
          <div className="bg-black/35 backdrop-blur-xs border border-white/15 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    فحص واختبار ربط القناة والبوت المباشر (Telegram Channel Ping)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-white/15 text-[#FDE68A] font-mono-num">
                    @SafeEraHSE
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  اضغط لإرسال رسالة اختبار فورية من البوت إلى القناة للتأكد 100% من جاهزية الربط ونشر الدروس الصوتية.
                </p>
              </div>

              <button
                type="button"
                disabled={testing}
                onClick={handleSendTestMessage}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 shrink-0 self-start sm:self-center"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارٍ الإرسال والاختبار...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>إرسال رسالة اختبار للقناة 📡</span>
                  </>
                )}
              </button>
            </div>

            {/* Test Feedback Notice */}
            {testResult && (
              <div
                className={`p-4 rounded-xl border text-xs sm:text-sm font-medium transition-all ${
                  testResult.ok
                    ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                    : 'bg-red-950/70 border-red-500/50 text-red-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {testResult.ok ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="font-bold text-white">
                      {testResult.ok
                        ? 'تم التحقق من ربط قناة التليجرام بنجاح! ✅'
                        : 'تنبيه الاتصال بالقناة:'}
                    </div>
                    <div>{testResult.ok ? testResult.message : testResult.error}</div>
                    {testResult.messageId && (
                      <div className="text-xs text-slate-300 pt-1 font-mono-num">
                        Message ID: #{testResult.messageId} · Channel: {testResult.channelId || '@SafeEraHSE'} · {new Date().toLocaleTimeString('ar-EG')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
