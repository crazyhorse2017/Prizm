import { useEffect, useRef } from 'react';
import { usePrizm } from '../../context/PrizmContext.jsx';
import { computePerspectiveRippleRings } from '../../utils/rippleMath.js';

export function RippleBannerCanvas() {
  const { settings } = usePrizm();
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.42 });
  const pulsesRef = useRef([]);
  const startTimeRef = useRef(performance.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const elapsed = reducedMotion ? 1800 : now - startTimeRef.current;

      // Prune expired pulses after 2.1s
      if (pulsesRef.current.length > 0) {
        pulsesRef.current = pulsesRef.current.filter((p) => elapsed - p.createdAt <= 2100);
      }

      ctx.clearRect(0, 0, width, height);

      const isDark = settings.theme === 'dark';
      const rings = computePerspectiveRippleRings(
        width,
        height,
        elapsed,
        pointerRef.current,
        pulsesRef.current
      );

      for (const ring of rings) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ring.cx, ring.cy, ring.rx, ring.ry, 0, 0, Math.PI * 2);
        const alpha = isDark ? ring.alpha : ring.alpha * 0.85;
        ctx.strokeStyle = ring.isPulse
          ? `rgba(224, 175, 104, ${Math.min(0.65, alpha * 1.4)})`
          : isDark
            ? `rgba(148, 163, 184, ${alpha})`
            : `rgba(71, 85, 105, ${alpha})`;
        ctx.lineWidth = ring.lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    const parent = canvas.parentElement;
    const onPointerMove = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      pointerRef.current = {
        x: Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height))),
      };
    };

    const onPointerDown = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      pulsesRef.current.push({
        createdAt: performance.now() - startTimeRef.current,
        xRatio: (e.clientX - rect.left) / Math.max(1, rect.width),
        yRatio: (e.clientY - rect.top) / Math.max(1, rect.height),
      });
    };

    parent?.addEventListener('pointermove', onPointerMove);
    parent?.addEventListener('pointerdown', onPointerDown);

    return () => {
      window.removeEventListener('resize', resize);
      parent?.removeEventListener('pointermove', onPointerMove);
      parent?.removeEventListener('pointerdown', onPointerDown);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [settings.theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none"
    />
  );
}
