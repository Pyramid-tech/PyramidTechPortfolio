interface Flake {
  x: number;
  y: number;
  depth: number;
  phase: number;
  sway: number;
}

const AREA_PER_FLAKE = 20000;
const MIN_FLAKES = 16;
const MAX_FLAKES = 90;
const MAX_GUST = 70;
const MARGIN = 8;
const FADE_IN = 1.5;
const SPRITE_SIZE = 32;
const FLAKE_COLORS = { dark: '255,255,255', light: '96,146,224' };

const createFlake = (width: number, height: number): Flake => ({
  x: Math.random() * width,
  y: Math.random() * height,
  depth: Math.random(),
  phase: Math.random() * Math.PI * 2,
  sway: 0.4 + Math.random() * 0.6,
});

const paintSprite = (sprite: HTMLCanvasElement) => {
  const context = sprite.getContext('2d');
  if (!context) return;
  const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const color = FLAKE_COLORS[theme];
  const center = SPRITE_SIZE / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, `rgba(${color},1)`);
  gradient.addColorStop(0.45, `rgba(${color},0.85)`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  context.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  context.fillStyle = gradient;
  context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
};

export default function mountSnowfall(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  paintSprite(sprite);

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const nextWidth = Math.max(1, canvas.clientWidth);
    const nextHeight = Math.max(1, canvas.clientHeight);
    const count = Math.round(
      Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, (nextWidth * nextHeight) / AREA_PER_FLAKE)),
    );

    flakes = Array.from({ length: count }, (_, i) => {
      const flake = flakes[i];
      if (!flake) return createFlake(nextWidth, nextHeight);
      return {
        ...flake,
        x: (flake.x / width) * nextWidth,
        y: (flake.y / height) * nextHeight,
      };
    });

    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  fit();
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(canvas);

  const themeObserver = new MutationObserver(() => paintSprite(sprite));
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  let gust = 0;
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    gust = Math.max(-MAX_GUST, Math.min(MAX_GUST, gust + event.movementX * 0.5));
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  let elapsed = 0;
  let last = 0;
  let frame = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    elapsed += dt;
    gust *= Math.exp(-dt * 1.4);
    const visibility = Math.min(1, elapsed / FADE_IN);

    context.clearRect(0, 0, width, height);
    flakes.forEach((flake) => {
      const { depth, phase, sway } = flake;
      const drift = Math.sin(elapsed * sway + phase) * (6 + depth * 10);
      flake.x += (drift + gust * (0.35 + depth * 0.65)) * dt;
      flake.y += (18 + depth * 34) * dt;

      if (flake.y > height + MARGIN) {
        flake.y = -MARGIN;
        flake.x = Math.random() * width;
      }
      if (flake.x > width + MARGIN) flake.x = -MARGIN;
      else if (flake.x < -MARGIN) flake.x = width + MARGIN;

      const size = 3 + depth * 5;
      context.globalAlpha = visibility * (0.35 + depth * 0.45);
      context.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
    });
  };
  frame = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    themeObserver.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
  };
}
