'use client';

import { FC, useEffect, useRef } from 'react';

import useChristmasSeason from '@/hooks/use-christmas-season';

const FestiveTree: FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useChristmasSeason();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;

    let dispose: (() => void) | undefined;
    let cancelled = false;

    import('./tree-scene')
      .then(({ default: mountTree }) => {
        if (!cancelled) dispose = mountTree(canvas);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute bottom-3 left-1/2 aspect-[4/5] h-[min(20svh,14rem)] -translate-x-1/2 landscape:bottom-4 landscape:left-auto landscape:right-[max(6vw,5.5rem)] landscape:h-[min(60svh,36vw)] landscape:translate-x-0"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

export default FestiveTree;
