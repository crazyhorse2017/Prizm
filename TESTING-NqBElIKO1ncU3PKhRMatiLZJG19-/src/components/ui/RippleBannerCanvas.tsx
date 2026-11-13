import React, { useEffect, useRef } from 'react';
import { computePerspectiveRippleRings } from '../../utils/rippleMath';

interface PulseWave {
  x: number;
  y: number;
  bornAt: number;
}

export const RippleBannerCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; targetX: number; targetY: number }>({
    x: 0.5,
    y: 0.62,
    targetX: 0.5,
    targetY: 0.62,
  });
  const pulsesRef = useRef<PulseWave[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let lastFrameMs = 0;

    const drawFrame = (nowMs: number) => {
      if (!prefersReducedMotion && nowMs - lastFrameMs < 32) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastFrameMs = nowMs;
      const t = prefersReducedMotion ? 0 : nowMs / 1000;

      // Smoothly damp pointer offset so center gently responds to cursor
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * 0.05;
      p.y += (p.targetY - p.y) * 0.05;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Atmospheric refraction gradient backdrop (warm plum left -> deep slate -> cool teal right)
      const bgGrad = ctx.createLinearGradient(0, 0, width, height * 0.85);
      bgGrad.addColorStop(0, '#36273B');
      bgGrad.addColorStop(0.32, '#222334');
      bgGrad.addColorStop(0.68, '#172936');
      bgGrad.addColorStop(1, '#1B3A3F');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle dark radial vignette at edges for text legibility
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        width * 0.08,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.82
      );
      vignette.addColorStop(0, 'rgba(11, 15, 25, 0.05)');
      vignette.addColorStop(0.7, 'rgba(11, 15, 25, 0.34)');
      vignette.addColorStop(1, 'rgba(11, 15, 25, 0.68)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // 2. Concentric perspective ripple rings
      const originX = width * (0.5 + (p.x - 0.5) * 0.08);
      const originY = height * (0.64 + (p.y - 0.62) * 0.06);
      const maxRadiusX = Math.max(width * 0.88, 720);
      const phase = (t * 0.22) % 1;

      const rings = computePerspectiveRippleRings({
        ringCount: 38,
        phase,
        maxRadiusX,
        aspectRatio: 0.44,
      });

      const strokeGrad = ctx.createLinearGradient(
        originX - maxRadiusX * 0.72,
        originY,
        originX + maxRadiusX * 0.72,
        originY
      );
      strokeGrad.addColorStop(0, '#E58B72');
      strokeGrad.addColorStop(0.32, '#8B75C9');
      strokeGrad.addColorStop(0.68, '#75A9D6');
      strokeGrad.addColorStop(1, '#65BFA5');
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = 1.15;

      for (const ring of rings) {
        if (ring.rx < 8 || ring.alpha <= 0.004) continue;

        // Subtle wave modulation along rings
        const wave = 1 + Math.sin(ring.progress * Math.PI * 4 - t * 1.4) * 0.012;
        const rx = ring.rx * wave;
        const ry = ring.ry * wave;

        ctx.globalAlpha = Math.min(1, ring.alpha * 1.15);
        ctx.beginPath();
        ctx.ellipse(originX, originY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3. Interactive click ripple pulses
      const activePulses: PulseWave[] = [];
      for (const pulse of pulsesRef.current) {
        const age = (nowMs - pulse.bornAt) / 1000;
        if (age < 1.8) {
          activePulses.push(pulse);
          const pr = age / 1.8;
          const radius = 24 + pr * Math.max(width * 0.45, 360);
          const alpha = (1 - pr) * 0.42;
          ctx.beginPath();
          ctx.ellipse(pulse.x * width, pulse.y * height, radius, radius * 0.46, 0, 0, Math.PI * 2);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = `rgba(224, 175, 104, ${alpha})`;
          ctx.stroke();
        }
      }
      pulsesRef.current = activePulses;

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerRef.current.targetX = (e.clientX - rect.left) / rect.width;
      pointerRef.current.targetY = (e.clientY - rect.top) / rect.height;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pulsesRef.current.push({
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        bornAt: performance.now(),
      });
    };

    const parent = canvas.parentElement;
    parent?.addEventListener('pointermove', handlePointerMove);
    parent?.addEventListener('pointerdown', handlePointerDown);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      parent?.removeEventListener('pointermove', handlePointerMove);
      parent?.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="ripple-banner-canvas"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
    />
  );
};
