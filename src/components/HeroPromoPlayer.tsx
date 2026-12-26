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
import scene1ImgUrl from '../assets/images/construction_site_hazards_1796465988790.jpg';
import scene2ImgUrl from '../assets/images/safety_podcast_mobile_1796465988287.jpg';
import scene3ImgUrl from '../assets/images/site_ppe_inspection_1796465989152.jpg';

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
    labelAr: '١. مواقع الإنشاءات',
    badgeAr: 'المشهد ١ · مواقع الإنشاءات والمصانع ومخاطر العمل',
    narrationAr:
      'في كل يومٍ، يواجه آلافُ العاملينَ في مواقع الإنشاءات والمصانع مخاطرَ جسيمةً كان من الممكن تفاديها بالمعرفةِ الصحيحةِ في الوقت المناسب.',
  },
  {
    id: 2,
    startSec: 15,
    endSec: 30,
    labelAr: '٢. البودكاست العملي',
    badgeAr: 'المشهد ٢ · تعلّم السلامة في كل مكان وزمان',
    narrationAr:
      'تُيسّر منصة Safe Era تعلّمَ السلامةِ والصحةِ المهنية بأسلوبٍ عمليٍّ ومبسّط، ليكونَ متاحاً لكَ في كل مكان؛ أثناء التنقل، أو في المنزل، أو خلال فترات الراحة.',
  },
  {
    id: 3,
    startSec: 30,
    endSec: 48,
    labelAr: '٣. التفتيش والشهادات',
    badgeAr: 'المشهد ٣ · التفتيش الميداني ومهمات الوقاية ومسارات الاعتماد',
    narrationAr:
      'من حلقات البودكاست التوعوية السريعة، إلى الدورات والشهادات المهنية المعتمدة وفق معايير OSHA و ISO 45001 و NFPA، تبني معكَ منصة Safe Era كفاءةً حقيقية في مواقع العمل.',
  },
  {
    id: 4,
    startSec: 48,
    endSec: 60,
    labelAr: '٤. شعار Safe Era',
    badgeAr: 'SAFE ERA · معاً نحو غدٍ أكثر أماناً',
    narrationAr: 'سيف إيرا.. معاً نحو غدٍ أكثرَ أماناً.',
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

function drawKenBurnsPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  w: number,
  h: number,
  progress: number,
  panSign: number,
  alpha = 1,
) {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const zoom = 1.02 + progress * 0.1;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;

  let baseW = w;
  let baseH = h;
  if (imgRatio > canvasRatio) {
    baseH = h;
    baseW = h * imgRatio;
  } else {
    baseW = w;
    baseH = w / imgRatio;
  }

  const drawW = baseW * zoom;
  const drawH = baseH * zoom;
  const panX = (w - drawW) / 2 + panSign * (progress - 0.5) * 38;
  const panY = (h - drawH) / 2;

  ctx.drawImage(img, panX, panY, drawW, drawH);

  // Documentary color grade vignette
  const vignette = ctx.createLinearGradient(0, 0, 0, h);
  vignette.addColorStop(0, 'rgba(7, 11, 18, 0.55)');
  vignette.addColorStop(0.35, 'rgba(7, 11, 18, 0.08)');
  vignette.addColorStop(0.7, 'rgba(7, 11, 18, 0.18)');
  vignette.addColorStop(1, 'rgba(7, 11, 18, 0.78)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function HeroPromoPlayer({ user, onSignInPrompt }: HeroPromoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const sceneImagesRef = useRef<Record<number, HTMLImageElement | null>>({
    1: null,
    2: null,
    3: null,
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioUrls, setAudioUrls] = useState<Record<number, string>>({});
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [imagesLoadedTick, setImagesLoadedTick] = useState(0);

  const lastSpokenSceneRef = useRef<number | null>(null);
  const activeScene = getSceneAt(currentTime);

  // Load AI-generated construction site imagery, official logo, and voiceover status
  useEffect(() => {
    const loadImg = (src: string, onDone: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        onDone(img);
        setImagesLoadedTick((n) => n + 1);
      };
    };

    loadImg('/assets/aistudio/logo_b3db4c48.png', (img) => {
      logoRef.current = img;
    });
    loadImg(scene1ImgUrl, (img) => {
      sceneImagesRef.current[1] = img;
    });
    loadImg(scene2ImgUrl, (img) => {
      sceneImagesRef.current[2] = img;
    });
    loadImg(scene3ImgUrl, (img) => {
      sceneImagesRef.current[3] = img;
    });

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

  // Sync Classical Arabic male voiceover playback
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
      utter.lang = 'ar-SA';
      utter.pitch = 0.85;
      utter.rate = 0.94;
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

  // Draw photorealistic AI construction scenes + motion overlays onto 16:9 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const t = currentTime;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#070B12';
    ctx.fillRect(0, 0, w, h);

    if (t < 15) {
      // Scene 1: AI-generated Construction Site Hazards Photo + Ken Burns + Callouts
      const progress = t / 15;
      drawKenBurnsPhoto(ctx, sceneImagesRef.current[1], w, h, progress, 1, 1);

      const tags = [
        { x: 250, y: 200, label: 'مراقبة الأوناش والأحمال المعلقة' },
        { x: 760, y: 310, label: 'تحليل مخاطر العمل على المرتفعات' },
        { x: 1000, y: 210, label: 'سلامة المعدات الثقيلة والمسارات' },
      ];
      tags.forEach((tag, idx) => {
        const show = Math.max(0, Math.min(1, progress * 3 - idx * 0.35));
        if (show <= 0.05) return;
        ctx.save();
        ctx.globalAlpha = show;
        ctx.fillStyle = 'rgba(11, 17, 32, 0.84)';
        ctx.strokeStyle = '#C59B38';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(tag.x - 135, tag.y - 20, 270, 36, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tag.label, tag.x, tag.y + 3);
        ctx.restore();
      });
    } else if (t < 30) {
      // Scene 2: AI-generated Safety Engineer Listening to Podcast + Cross-dissolve
      const progress = (t - 15) / 15;
      if (t < 15.8) {
        const blend = (t - 15) / 0.8;
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[1], w, h, 1, 1, 1 - blend);
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[2], w, h, progress, -1, blend);
      } else {
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[2], w, h, progress, -1, 1);
      }

      // Live Safe Era Podcast audio bar floating card on left
      ctx.save();
      ctx.fillStyle = 'rgba(11, 17, 32, 0.88)';
      ctx.strokeStyle = '#C59B38';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(36, 95, 360, 128, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E5C158';
      ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('بودكاست Safe Era للسلامة المهنية', 376, 126);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 12px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('استماع عملي أثناء التنقل والعمل وفي المنزل', 376, 150);

      for (let i = 0; i < 24; i++) {
        const bx = 56 + i * 13;
        const bh = 8 + Math.abs(Math.sin(t * 7 + i * 0.55)) * 28;
        ctx.fillStyle = i % 3 === 0 ? '#C59B38' : '#10B981';
        ctx.beginPath();
        ctx.roundRect(bx, 186 - bh / 2, 7, bh, 3);
        ctx.fill();
      }
      ctx.restore();
    } else if (t < 48) {
      // Scene 3: AI-generated Site PPE Inspection & Toolbox Talk + Platform Cards
      const progress = (t - 30) / 18;
      if (t < 30.8) {
        const blend = (t - 30) / 0.8;
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[2], w, h, 1, -1, 1 - blend);
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[3], w, h, progress, 1, blend);
      } else {
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[3], w, h, progress, 1, 1);
      }

      const modules = [
        { title: 'دورات مهنية تفاعلية', tag: 'OSHA · ISO 45001 · NFPA' },
        { title: 'اختبارات مجانية وتصحيح فوري', tag: 'تقييم الكفاءة الميدانية' },
        { title: 'شهادة + كارنيه + استيكر خوذة', tag: 'اعتماد ثلاثي موثق QR' },
      ];
      modules.forEach((mod, idx) => {
        const reveal = Math.max(0, Math.min(1, progress * 3 - idx * 0.25));
        if (reveal <= 0.05) return;
        const x = w - 340;
        const y = 94 + idx * 82;
        ctx.save();
        ctx.globalAlpha = reveal;
        ctx.fillStyle = 'rgba(11, 17, 32, 0.88)';
        ctx.strokeStyle = '#C59B38';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, 310, 68, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 15px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(mod.title, x + 292, y + 29);

        ctx.fillStyle = '#E5C158';
        ctx.font = '600 12px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(mod.tag, x + 292, y + 52);
        ctx.restore();
      });
    } else {
      // Scene 4: Navy & Gold Official Safe Era Logo Reveal
      const local = (t - 48) / 12;
      const fade = Math.min(1, local * 2.2);

      if (t < 48.8) {
        const blend = (t - 48) / 0.8;
        drawKenBurnsPhoto(ctx, sceneImagesRef.current[3], w, h, 1, 1, 1 - blend);
      }

      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, `rgba(9, 17, 30, ${fade})`);
      bgGrad.addColorStop(1, `rgba(7, 11, 18, ${fade})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const aura = ctx.createRadialGradient(w / 2, h * 0.39, 10, w / 2, h * 0.39, 340);
      aura.addColorStop(0, `rgba(197, 155, 56, ${0.3 * fade})`);
      aura.addColorStop(0.6, `rgba(6, 78, 59, ${0.18 * fade})`);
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

    // Top-right Classical Arabic scene indicator badge
    ctx.fillStyle = 'rgba(7, 11, 18, 0.84)';
    ctx.beginPath();
    ctx.roundRect(w - 510, 22, 486, 34, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(197, 155, 56, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#E5C158';
    ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(activeScene.badgeAr, w - 36, 44);
  }, [currentTime, activeScene.badgeAr, imagesLoadedTick]);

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
      className="bg-[#0B1120] rounded-2xl border border-[#C59B38]/45 overflow-hidden shadow-lg flex flex-col justify-between w-full min-w-0 max-w-full"
    >
      <audio ref={audioRef} className="hidden" />

      {/* 16:9 Photorealistic AI Construction Scenes Viewport */}
      <div className="relative aspect-video bg-[#070B12] w-full group">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={handlePlayPause}
          className="w-full h-full object-cover cursor-pointer block"
        />

        {!isPlaying && currentTime === 0 && (
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label="تشغيل الفيديو التعريفي ٦٠ ثانية"
            className="absolute inset-0 bg-slate-950/35 flex flex-col items-center justify-center gap-3 px-3 transition-opacity hover:bg-slate-950/25"
          >
            <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#C59B38] text-[#0B1120] flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105 shrink-0">
              <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
            </span>
            <span className="px-3 sm:px-4 py-1.5 rounded-lg bg-[#0B1120]/90 border border-[#C59B38]/50 text-white text-[11px] sm:text-xs font-semibold max-w-full text-center leading-snug">
              🎬 اكتشف لماذا ستكون Safe Era مستقبل تعليم السلامة المهنية
            </span>
          </button>
        )}

        {/* Modern Standard Arabic Documentary Subtitles */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 bg-[#070B12]/88 backdrop-blur-xs border border-slate-700/70 rounded-xl px-4 py-2.5 text-center">
          <div className="text-xs sm:text-sm font-semibold text-white leading-snug">
            {activeScene.narrationAr}
          </div>
        </div>
      </div>

      {/* Player Controls & 4-Scene Timeline */}
      <div className="p-3 sm:p-3.5 bg-[#0F172A] border-t border-slate-800 space-y-2.5 text-white min-w-0 w-full">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 w-full">
          <button
            type="button"
            onClick={handlePlayPause}
            className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#C59B38] text-[#0B1120] hover:bg-[#D9B14E] transition-colors shrink-0"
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
            className="flex-1 min-w-0 w-full accent-[#C59B38] cursor-pointer"
          />

          <span dir="ltr" className="text-[11px] sm:text-xs font-mono-num text-slate-300 shrink-0 whitespace-nowrap">
            {formatClock(currentTime)} / 01:00
          </span>

          <button
            type="button"
            onClick={() => {
              lastSpokenSceneRef.current = null;
              setCurrentTime(0);
              setIsPlaying(true);
            }}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 shrink-0"
            title="إعادة التشغيل"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 shrink-0"
            title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 shrink-0"
            title="ملء الشاشة"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 min-w-0">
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
                  <span>جارٍ حفظ الصوت الوثائقي بالفصحى...</span>
                </>
              ) : (
                <span>حفظ التعليق الصوتي الرجولي بالفصحى</span>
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
