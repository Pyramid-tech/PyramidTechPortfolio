'use client';

import { FC, useEffect, useRef } from 'react';

import useChristmasSeason from '@/hooks/use-christmas-season';

import mountSnowfall from './snowfall';

const Snow: FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useChristmasSeason();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return mountSnowfall(canvas);
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-snow h-lvh w-full print:hidden"
    />
  );
};

export default Snow;
