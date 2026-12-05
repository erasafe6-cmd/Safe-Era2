import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from '../lib/firebase';

interface HeroPromoPlayerProps {
  user: User | null;
  onSignInPrompt: () => void;
}

interface PromoScene {
  id: number;
  startSec: number;
  endSec: number;
  labelAr: string;
  badgeAr: string;
  narrationAr: string;
}

const TOTAL_DURATION = 60;

const PROMO_SCENES: PromoScene[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 15,
    labelAr: '١. مخاطر المواقع',
    badgeAr: 'المشهد ١ · مواقع الإنشاءات والمصانع والمستودعات',
    narrationAr:
      'كل يوم، آلاف العمال والموظفين بيواجهوا مخاطر في الشغل كان ممكن تتمنع بسهولة لو عندهم المعلومة الصح.',
  },
  {
    id: 2,
    startSec: 15,
    endSec: 30,
    labelAr: '٢. البودكاست العملي',
    badgeAr: 'المشهد ٢ · بودكاست التوعية في كل مكان',
    narrationAr:
      'منصة Safe Era بتخلي تعلم السلامة المهنية بسيط وعملي ومعاك في كل مكان، وانت في المواصلات، في البيت، أو في بريك الشغل.',
  },
  {
    id: 3,
    startSec: 30,
    endSec: 48,
    labelAr: '٣. المنصة والشهادات',
    badgeAr: 'المشهد ٣ · كورسات · اختبارات · شهادات OSHA و ISO 45001 و NFPA',
    narrationAr:
      'من حلقات التوعية السريعة لحد الشهادات المهنية في OSHA و ISO 45001 و NFPA، Safe Era بتساعدك تبني كفاءة سلامة حقيقية في موقعك.',
  },
  {
    id: 4,
    startSec: 48,
    endSec: 60,
    labelAr: '٤. Safe Era',
    badgeAr: 'SAFE ERA · معاً نحو غدٍ أكثر أماناً',
    narrationAr: 'سيف إيرا — مع بعض لبكرة أكثر أماناً.',
  },
];

function getSceneAt(t: number): PromoScene {
  for (const s of PROMO_SCENES) {
    if (t >= s.startSec && t < s.endSec) return s;
  }
  return PROMO_SCENES[PROMO_SCENES.length - 1];
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.min(TOTAL_DURATION, Math.floor(sec)));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function HeroPromoPlayer({ user, onSignInPrompt }: HeroPromoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioUrls, setAudioUrls] = useState<Record<number, string>>({});
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const lastSpokenSceneRef = useRef<number | null>(null);

  const activeScene = getSceneAt(currentTime);

  // Load persisted promo narration index + official logo image
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/logo_b3db4c48.png';
    img.onload = () => {
      logoRef.current = img;
    };

    fetch('/api/promo/status')
      .then((r) => r.json())
      .then((d: { audioUrls?: Record<number, string> }) => {
        if (d.audioUrls) setAudioUrls(d.audioUrls);
      })
      .catch(() => {});
  }, []);

  // Playback loop (60-second deterministic timeline)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let prevTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - prevTs) / 1000);
      prevTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION) {
          setIsPlaying(false);
          lastSpokenSceneRef.current = null;
          return TOTAL_DURATION;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Sync Arabic voiceover playback with active scene
  useEffect(() => {
    if (!isPlaying || muted) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (lastSpokenSceneRef.current === activeScene.id) return;
    lastSpokenSceneRef.current = activeScene.id;

    const url = audioUrls[activeScene.id];
    if (url && audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {});
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(activeScene.narrationAr);
      utter.lang = 'ar-EG';
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    }
  }, [isPlaying, muted, activeScene.id, activeScene.narrationAr, audioUrls]);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Draw current Arabic frame onto HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const t = currentTime;

    ctx.clearRect(0, 0, w, h);

    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#09111E');
    bgGrad.addColorStop(0.55, '#0F1C33');
    bgGrad.addColorStop(1, '#071219');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(197, 155, 56, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (t < 15) {
      // SCENE 1: Construction site, factory, warehouse & hazard scan (Arabic)
      const local = t / 15;
      const pan = (local - 0.5) * 40;

      const glow = ctx.createRadialGradient(w * 0.5 + pan, h * 0.55, 40, w * 0.5, h * 0.55, 520);
      glow.addColorStop(0, 'rgba(197, 155, 56, 0.22)');
      glow.addColorStop(1, 'rgba(9, 17, 30, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#162338';
      ctx.fillRect(80 - pan * 0.4, 340, 320, 220);
      for (let i = 0; i < 4; i++) {
        const rx = 80 - pan * 0.4 + i * 80;
        ctx.beginPath();
        ctx.moveTo(rx, 340);
        ctx.lineTo(rx + 55, 290);
        ctx.lineTo(rx + 80, 340);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#111C2E';
      ctx.fillRect(760 - pan * 0.3, 310, 420, 250);
      ctx.strokeStyle = 'rgba(197, 155, 56, 0.28)';
      ctx.strokeRect(760 - pan * 0.3, 310, 420, 250);

      const craneX = 520 + pan * 0.6;
      ctx.strokeStyle = '#C59B38';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(craneX, 560);
      ctx.lineTo(craneX, 130);
      ctx.lineTo(craneX + 260, 145);
      ctx.moveTo(craneX - 90, 145);
      ctx.lineTo(craneX + 260, 145);
      ctx.stroke();

      const loadX = craneX + 190 + Math.sin(t * 1.4) * 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(loadX, 145);
      ctx.lineTo(loadX, 245);
      ctx.stroke();
      ctx.fillStyle = '#C59B38';
      ctx.fillRect(loadX - 28, 245, 56, 36);

      const hazards = [
        { x: loadX, y: 263, label: 'أحمال معلقة · منطقة خطر' },
        { x: 240 - pan * 0.4, y: 380, label: 'منطقة تشغيل ماكينات' },
        { x: 960 - pan * 0.3, y: 375, label: 'ممرات الرافعات والشوكة' },
      ];
      hazards.forEach((hz, idx) => {
        const pulse = 18 + Math.sin(t * 4 + idx) * 6;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(11, 17, 32, 0.9)';
        ctx.fillRect(hz.x - 105, hz.y - 54, 210, 28);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.strokeRect(hz.x - 105, hz.y - 54, 210, 28);
        ctx.fillStyle = '#FCD34D';
        ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hz.label, hz.x, hz.y - 35);
      });

      ctx.fillStyle = '#0A121F';
      ctx.fillRect(0, 555, w, 165);
    } else if (t < 30) {
      // SCENE 2: Mobile podcasts while commuting, at home, during break (Arabic)
      const local = (t - 15) / 15;

      const studioGlow = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.45, 420);
      studioGlow.addColorStop(0, 'rgba(6, 78, 59, 0.42)');
      studioGlow.addColorStop(1, 'rgba(9, 17, 30, 0)');
      ctx.fillStyle = studioGlow;
      ctx.fillRect(0, 0, w, h);

      const contexts = [
        { x: 155, y: 205, title: 'وانت في الطريق', sub: 'في المواصلات' },
        { x: 155, y: 375, title: 'وانت في البيت', sub: 'مذاكرة مرنة' },
        { x: 895, y: 290, title: 'في بريك الشغل', sub: 'توعية سريعة' },
      ];
      contexts.forEach((c, i) => {
        const floatY = Math.sin(t * 2 + i * 1.3) * 6;
        ctx.fillStyle = 'rgba(17, 28, 46, 0.92)';
        ctx.strokeStyle = 'rgba(197, 155, 56, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(c.x, c.y + floatY, 230, 88, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 18px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.title, c.x + 115, c.y + 38 + floatY);
        ctx.fillStyle = '#C59B38';
        ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(c.sub, c.x + 115, c.y + 64 + floatY);
      });

      const phoneX = w / 2 - 150;
      const phoneY = 120;
      ctx.fillStyle = '#070B12';
      ctx.strokeStyle = '#C59B38';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(phoneX, phoneY, 300, 440, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F1C33';
      ctx.beginPath();
      ctx.roundRect(phoneX + 14, phoneY + 26, 272, 388, 18);
      ctx.fill();

      ctx.fillStyle = '#C59B38';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SAFE ERA PODCAST', w / 2, phoneY + 75);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 19px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('بودكاست السلامة المهنية', w / 2, phoneY + 112);

      for (let i = -10; i <= 10; i++) {
        const bx = w / 2 + i * 10;
        const bh = 18 + Math.abs(Math.sin(t * 7 + i * 0.65)) * 68;
        ctx.fillStyle = Math.abs(i) < 4 ? '#C59B38' : '#10B981';
        ctx.beginPath();
        ctx.roundRect(bx - 3, phoneY + 220 - bh / 2, 6, bh, 3);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(phoneX + 36, phoneY + 320, 228, 6);
      ctx.fillStyle = '#C59B38';
      ctx.fillRect(phoneX + 36, phoneY + 320, 228 * Math.min(1, local * 0.9 + 0.1), 6);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('اسمع وجرّب الاختبار مجاناً في أي وقت', w / 2, phoneY + 362);
    } else if (t < 48) {
      // SCENE 3: Platform screens & standards (Arabic)
      const local = (t - 30) / 18;
      const cards = [
        { title: 'كورسات سلامة تفاعلية', sub: 'تدريب عملي تطبيقي', tag: 'OSHA · ISO 45001 · NFPA' },
        { title: 'بودكاست توعية سريع', sub: 'حلقات صوتية من أرض الموقع', tag: 'مجاني ومدفوع' },
        { title: 'اختبارات وتصحيح فوري', sub: 'اعرف غلطتك وصلّحها بسهولة', tag: 'تقييم مجاني ١٠٠٪' },
        { title: 'اعتماد ثلاثي متكامل', sub: 'شهادة + كارنيه + استيكر خوذة', tag: 'تحقق فوري QR' },
        { title: 'تفتيش ومهمات الوقاية', sub: 'فحص الموقع وحماية العاملين', tag: 'JSA / HIRA' },
        { title: 'طوارئ ومحاضرات الموقع', sub: 'خطة سلامة وطوارئ جاهزة', tag: 'اجتماعات ذكاء اصطناعي' },
      ];

      ctx.fillStyle = '#C59B38';
      ctx.font = '700 18px "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('منظومة Safe Era المتكاملة للتدريب والاعتماد المهني', w / 2, 95);

      const cols = 3;
      const cardW = 340;
      const cardH = 165;
      const startX = (w - (cols * cardW + 2 * 28)) / 2;
      const startY = 135;

      cards.forEach((card, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = startX + col * (cardW + 28);
        const cy = startY + row * (cardH + 26);
        const reveal = Math.max(0, Math.min(1, local * 3 - idx * 0.25));
        const offset = (1 - reveal) * 18;

        ctx.save();
        ctx.globalAlpha = Math.max(0.25, reveal);
        ctx.fillStyle = '#111D32';
        ctx.strokeStyle = reveal > 0.85 ? '#C59B38' : 'rgba(197, 155, 56, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cy + offset, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#064E3B';
        ctx.fillRect(cx + cardW - 118, cy + 24 + offset, 96, 6);

        ctx.fillStyle = '#C59B38';
        ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(card.tag, cx + cardW - 22, cy + 56 + offset);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 19px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(card.title, cx + cardW - 22, cy + 92 + offset);

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 14px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(card.sub, cx + cardW - 22, cy + 126 + offset);
        ctx.restore();
      });
    } else {
      // SCENE 4: Ending Logo Reveal (Navy & Gold Identity + Arabic Tagline)
      const local = (t - 48) / 12;
      const fade = Math.min(1, local * 2.2);

      const aura = ctx.createRadialGradient(w / 2, h * 0.39, 10, w / 2, h * 0.39, 340);
      aura.addColorStop(0, `rgba(197, 155, 56, ${0.3 * fade})`);
      aura.addColorStop(0.6, `rgba(6, 78, 59, ${0.15 * fade})`);
      aura.addColorStop(1, 'rgba(9, 17, 30, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = fade;

      if (logoRef.current) {
        const img = logoRef.current;
        const targetH = 240;
        const ratio = img.width / (img.height || 1);
        const targetW = targetH * ratio;
        ctx.drawImage(img, (w - targetW) / 2, h * 0.14, targetW, targetH);
      }

      const ruleW = 260 * Math.min(1, local * 1.8);
      ctx.fillStyle = '#C59B38';
      ctx.fillRect((w - ruleW) / 2, h * 0.56, ruleW, 3);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 50px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SAFE ERA', w / 2, h * 0.67);

      ctx.fillStyle = '#E5C158';
      ctx.font = '700 24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('معاً نحو غدٍ أكثر أماناً', w / 2, h * 0.75);

      ctx.restore();
    }

    // Top-right Arabic cinema scene badge
    ctx.fillStyle = 'rgba(7, 11, 18, 0.82)';
    ctx.beginPath();
    ctx.roundRect(w - 500, 22, 476, 34, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(197, 155, 56, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#E5C158';
    ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(activeScene.badgeAr, w - 36, 44);
  }, [currentTime, activeScene.badgeAr]);

  async function handleGeneratePermanentVoiceover() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setGeneratingVoice(true);
    setVoiceError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/promo/generate-narration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioUrls?: Record<number, string>;
        error?: string;
      };
      if (!res.ok || !data.audioUrls) {
        throw new Error(data.error || 'تعذر توليد التعليق الصوتي.');
      }
      setAudioUrls(data.audioUrls);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'تعذر توليد الصوت.');
    } finally {
      setGeneratingVoice(false);
    }
  }

  function handlePlayPause() {
    if (currentTime >= TOTAL_DURATION) {
      setCurrentTime(0);
      lastSpokenSceneRef.current = null;
      setIsPlaying(true);
      return;
    }
    if (!isPlaying) {
      lastSpokenSceneRef.current = null;
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }

  function handleJumpScene(sec: number) {
    lastSpokenSceneRef.current = null;
    setCurrentTime(sec);
    setIsPlaying(true);
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }

  const readyAudioCount = Object.keys(audioUrls).length;

  return (
    <div
      ref={containerRef}
      className="bg-[#0B1120] rounded-2xl border border-[#C59B38]/40 overflow-hidden shadow-lg flex flex-col justify-between"
    >
      <audio ref={audioRef} className="hidden" />

      {/* 16:9 Cinematic Canvas Viewport */}
      <div className="relative aspect-video bg-[#070B12] w-full group">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={handlePlayPause}
          className="w-full h-full object-cover cursor-pointer block"
        />

        {/* Big Play Overlay when paused at start */}
        {!isPlaying && currentTime === 0 && (
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label="تشغيل الفيديو التعريفي ٦٠ ثانية"
            className="absolute inset-0 bg-slate-950/35 flex flex-col items-center justify-center gap-3 transition-opacity hover:bg-slate-950/25"
          >
            <span className="w-16 h-16 rounded-full bg-[#C59B38] text-[#0B1120] flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105">
              <Play className="w-7 h-7 fill-current ml-0.5" />
            </span>
            <span className="px-4 py-1.5 rounded-lg bg-[#0B1120]/90 border border-[#C59B38]/50 text-white text-xs font-semibold">
              شاهد الفيلم التعريفي لمنصة Safe Era (٦٠ ثانية)
            </span>
          </button>
        )}

        {/* Egyptian Colloquial Arabic Subtitles Overlay */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 bg-[#070B12]/85 backdrop-blur-xs border border-slate-700/70 rounded-xl px-4 py-2.5 text-center">
          <div className="text-xs sm:text-sm font-semibold text-white leading-snug">
            {activeScene.narrationAr}
          </div>
        </div>
      </div>

      {/* Controls & 4-Scene Timeline */}
      <div className="p-3.5 bg-[#0F172A] border-t border-slate-800 space-y-2.5 text-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePlayPause}
            className="p-2 rounded-lg bg-[#C59B38] text-[#0B1120] hover:bg-[#D9B14E] transition-colors shrink-0"
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <input
            type="range"
            min={0}
            max={TOTAL_DURATION}
            step={0.5}
            value={currentTime}
            onChange={(e) => {
              lastSpokenSceneRef.current = null;
              setCurrentTime(Number(e.target.value));
            }}
            aria-label="شريط وقت الفيديو"
            className="flex-1 accent-[#C59B38] cursor-pointer"
          />

          <span dir="ltr" className="text-xs font-mono-num text-slate-300 shrink-0">
            {formatClock(currentTime)} / 01:00
          </span>

          <button
            type="button"
            onClick={() => {
              lastSpokenSceneRef.current = null;
              setCurrentTime(0);
              setIsPlaying(true);
            }}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            title="إعادة التشغيل"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            title="ملء الشاشة"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* 4 Scene Selector Tabs + Permanent Arabic AI Voiceover Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {PROMO_SCENES.map((scene) => {
              const active = scene.id === activeScene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleJumpScene(scene.startSec)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#C59B38]/20 text-[#FDE68A] border border-[#C59B38]/60'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {scene.labelAr}
                </button>
              );
            })}
          </div>

          {readyAudioCount < 4 && (
            <button
              type="button"
              disabled={generatingVoice}
              onClick={() => void handleGeneratePermanentVoiceover()}
              className="text-[11px] font-semibold text-[#C59B38] hover:text-[#FDE68A] flex items-center gap-1 disabled:opacity-60"
            >
              {generatingVoice ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>جارٍ حفظ الصوت بالعامية...</span>
                </>
              ) : (
                <span>حفظ التعليق الصوتي بالعامية المصرية</span>
              )}
            </button>
          )}
        </div>

        {voiceError && (
          <div className="text-[11px] text-amber-300 bg-amber-950/50 border border-amber-800/60 rounded px-2.5 py-1.5">
            {voiceError}
          </div>
        )}
      </div>
    </div>
  );
}
