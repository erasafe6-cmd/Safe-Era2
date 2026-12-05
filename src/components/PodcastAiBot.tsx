import { useState, type FormEvent } from 'react';
import { Bot, Loader2, LogIn, Send, Sparkles } from 'lucide-react';
import { getCategoryLabel, type CatalogItem } from '../data/seedCatalog';
import type { PodcastQaMessage } from '../types/platform';
import type { User } from '../lib/firebase';

interface PodcastAiBotProps {
  item: CatalogItem;
  user: User | null;
  onSignInPrompt: () => void;
}

const QUICK_QUESTIONS = [
  'ما أهم تطبيق عملي لهذه الحلقة في موقع العمل؟',
  'ما المواصفة القياسية المرجعية المطلوب الالتزام بها؟',
  'ما أبرز الأخطاء الشائعة التي يجب تجنبها؟',
];

export function PodcastAiBot({ item, user, onSignInPrompt }: PodcastAiBotProps) {
  const [threadsByEpisode, setThreadsByEpisode] = useState<Record<string, PodcastQaMessage[]>>({});
  const [questionInput, setQuestionInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messages = threadsByEpisode[item.id] || [];

  async function submitQuestion(textToAsk: string) {
    const clean = textToAsk.trim();
    if (!clean || asking) return;
    if (!user) {
      onSignInPrompt();
      return;
    }

    setErrorMsg(null);
    const userMsg: PodcastQaMessage = {
      id: `q-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    const nextMessages = [...messages, userMsg];
    setThreadsByEpisode((prev) => ({ ...prev, [item.id]: nextMessages }));
    setQuestionInput('');
    setAsking(true);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/podcast/ask-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          episodeId: item.id,
          title: item.title,
          categoryTitle: getCategoryLabel(item.category),
          standardRef: item.standardRef,
          description: item.description,
          script: item.script,
          question: clean,
          history: messages.slice(-6),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'تعذر الحصول على إجابة من مساعد البودكاست.');
      }
      const botMsg: PodcastQaMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
      };
      setThreadsByEpisode((prev) => ({
        ...prev,
        [item.id]: [...nextMessages, botMsg],
      }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر الاتصال بمساعد البودكاست الذكي.',
      );
    } finally {
      setAsking(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(questionInput);
  }

  return (
    <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#0F172A] text-[#E5C158] flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              بوت البودكاست الذكي — اسأل عن محتوى الحلقة
            </h4>
            <p className="text-[11px] text-slate-600">
              إجابات فورية مستندة إلى حلقة «{item.title}» ومعايير {item.standardRef}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-[#064E3B] flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>مساعد تفاعلي فوري</span>
        </span>
      </div>

      {/* Quick Starter Questions */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={asking}
            onClick={() => void submitQuestion(q)}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#064E3B] text-xs font-medium text-slate-700 hover:text-[#064E3B] transition-colors text-right"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation History */}
      {messages.length > 0 && (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-3.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-[#064E3B] text-white mr-6'
                  : 'bg-white border border-slate-200 text-slate-800 ml-6'
              }`}
            >
              <div
                className={`text-[10px] font-bold mb-1 ${
                  m.role === 'user' ? 'text-emerald-100' : 'text-[#064E3B]'
                }`}
              >
                {m.role === 'user' ? 'سؤالك' : 'إجابة مساعد Safe Era'}
              </div>
              {m.text}
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {!user ? (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <span className="text-xs text-slate-600">
            سجّل الدخول لطرح أسئلتك على البوت الذكي والحصول على استشارات مرتبطة بالحلقة.
          </span>
          <button
            type="button"
            onClick={onSignInPrompt}
            className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1.5 shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>دخول الأعضاء</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            maxLength={600}
            placeholder="اكتب سؤالك حول أي نقطة وردت في الحلقة..."
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
          />
          <button
            type="submit"
            disabled={asking || questionInput.trim().length < 2}
            className="px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {asking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جارٍ الإجابة...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>اسأل البوت</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
