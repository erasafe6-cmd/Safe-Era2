import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  loading?: boolean;
  triggerOnView?: boolean;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function AnimatedCounter({
  value,
  durationMs = 1350,
  loading = false,
  triggerOnView = true,
  prefix = '',
  suffix = '',
  className = '',
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const shouldAnimate = triggerOnView ? isInView : true;

  const [displayValue, setDisplayValue] = useState<number>(0);
  const prevValueRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (loading) return;

    const target = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
    if (!shouldAnimate) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || target === 0) {
      prevValueRef.current = target;
      setDisplayValue(target);
      return;
    }

    const startValue = prevValueRef.current;
    if (startValue === target) {
      setDisplayValue(target);
      return;
    }

    let startTimestamp: number | null = null;

    const step = (timestamp: number) => {
      if (startTimestamp === null) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out quartic curve for crisp deceleration
      const eased = 1 - Math.pow(1 - progress, 4);
      const nextValue = Math.round(startValue + (target - startValue) * eased);

      setDisplayValue(nextValue);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevValueRef.current = target;
        setDisplayValue(target);
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      prevValueRef.current = target;
    };
  }, [value, durationMs, loading, shouldAnimate]);

  return (
    <span ref={ref} className={`tabular-nums inline-block ${className}`}>
      {loading ? '—' : `${prefix}${displayValue.toLocaleString('en-US')}${suffix}`}
    </span>
  );
}
