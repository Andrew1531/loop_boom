import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { SectionLink } from '@/components/layout';
import { YarnBall } from '@/components/art';

const YARNS = [
  { name: 'Rose', h: 342, s: 78, l: 84 },
  { name: 'Butter', h: 47, s: 92, l: 78 },
  { name: 'Lilac', h: 266, s: 60, l: 85 },
  { name: 'Sky', h: 202, s: 72, l: 80 },
  { name: 'Peach', h: 18, s: 88, l: 81 },
  { name: 'Berry', h: 322, s: 46, l: 52 },
  { name: 'Mint', h: 155, s: 44, l: 82 },
];
const MINT = 6;
const BUTTER = 1;

const FLOWER = ['.##.##.', '#######', '###o###', '.#ooo#.', '###o###', '#######', '.##.##.'];
const BUD = ['.#.', '#o#', '.#.'];
const POP_MS = 340;

interface Stitch {
  yarn: number;
  born: number;
}

interface Scene {
  cols: number;
  rows: number;
  w: number;
  h: number;
  dpr: number;
  pattern: Map<number, Stitch>;
  sprites: HTMLCanvasElement[];
}

const keyOf = (row: number, col: number) => row * 1000 + col;

function stamp(
  map: Map<number, Stitch>,
  motif: string[],
  row: number,
  col: number,
  yarn: number,
  bornAt: (dr: number, dc: number) => number,
) {
  motif.forEach((line, dr) => {
    [...line].forEach((mark, dc) => {
      if (mark === '.' || col + dc < 0 || row + dr < 0) return;
      const middle = yarn === BUTTER ? 5 : BUTTER;
      map.set(keyOf(row + dr, col + dc), {
        yarn: mark === 'o' ? middle : yarn,
        born: bornAt(dr, dc),
      });
    });
  });
}

/** One V stitch, drawn once per yarn and then reused for the whole blanket. */
function makeSprite(yarn: (typeof YARNS)[number], w: number, h: number, dpr: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * 1.9 * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(dpr, dpr);
  const tone = (dl: number) => `hsl(${yarn.h} ${yarn.s * 0.85}% ${yarn.l + dl}%)`;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(w / 2 + side * w * 0.225, h * 0.95);
    ctx.rotate(side * 0.44);
    ctx.fillStyle = tone(-17);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.05, w * 0.225, h * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    const fill = ctx.createLinearGradient(-w * 0.2, -h * 0.4, w * 0.2, h * 0.4);
    fill.addColorStop(0, tone(7));
    fill.addColorStop(0.55, tone(0));
    fill.addColorStop(1, tone(-7));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.195, h * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(0.7, w * 0.045);
    ctx.strokeStyle = tone(-11);
    for (const twist of [-0.38, 0.02, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.13, h * (twist + 0.1));
      ctx.quadraticCurveTo(0, h * (twist + 0.05), w * 0.13, h * (twist - 0.14));
      ctx.stroke();
    }
    ctx.restore();
  }
  return canvas;
}

function buildPattern(cols: number, rows: number, start: number | null) {
  const map = new Map<number, Stitch>();
  const born = (row: number, col: number) =>
    start === null ? -POP_MS : start + row * 16 + col * 9;
  let band = 0;
  for (let row = 2; row < rows - 9; row += 11) {
    let step = band;
    for (let col = band % 2 ? -5 : 2; col < cols; col += 13) {
      const yarn = [0, 2, 4, 3, 1][step % 5];
      stamp(map, FLOWER, row, col, yarn, (dr, dc) => born(row + dr, col + dc));
      const budRow = row + 2;
      const budCol = col + 9;
      stamp(map, BUD, budRow, budCol, [5, 0, 2][step % 3], (dr, dc) =>
        born(budRow + dr, budCol + dc),
      );
      step += 1;
    }
    band += 1;
  }
  [0, 0, 1, 2, 2].forEach((yarn, i) => {
    const row = rows - 7 + i;
    for (let col = 0; col < cols; col++) map.set(keyOf(row, col), { yarn, born: born(row, col) });
  });
  return map;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function BlanketHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const mineRef = useRef(new Map<number, Stitch>());
  const frameRef = useRef(0);
  const dragRef = useRef<{ row: number; col: number; moved: boolean } | null>(null);
  const [yarn, setYarn] = useState(0);
  const [touched, setTouched] = useState(false);

  const draw = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    const paint = () => {
      const scene = sceneRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      if (!scene || !ctx) return;
      const { cols, rows, w, h, dpr, pattern, sprites } = scene;
      const now = performance.now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = 'hsl(158 28% 62%)';
      ctx.fillRect(0, 0, cols * w, rows * h + h);
      const popping: [number, number, number, number][] = [];
      let busy = false;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const key = keyOf(row, col);
          const stitch = mineRef.current.get(key) ?? pattern.get(key);
          let color = MINT;
          if (stitch) {
            const age = (now - stitch.born) / POP_MS;
            if (age < 0) busy = true;
            else {
              color = stitch.yarn;
              if (age < 1) {
                busy = true;
                popping.push([row, col, color, 1 + Math.sin(age * Math.PI) * 0.55]);
              }
            }
          }
          ctx.drawImage(sprites[color], col * w, (row - 0.45) * h, w, h * 1.9);
        }
      }
      for (const [row, col, color, scale] of popping) {
        const width = w * scale;
        const height = h * 1.9 * scale;
        ctx.drawImage(
          sprites[color],
          (col + 0.5) * w - width / 2,
          (row + 0.5) * h - height / 2,
          width,
          height,
        );
      }
      if (busy) frameRef.current = requestAnimationFrame(paint);
    };
    frameRef.current = requestAnimationFrame(paint);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let first = true;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const target = width < 640 ? 15 : 20;
      const cols = Math.ceil(width / target);
      const w = width / cols;
      const h = w * 0.8;
      const rows = Math.ceil(height / h);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sceneRef.current = {
        cols,
        rows,
        w,
        h,
        dpr,
        pattern: buildPattern(cols, rows, first && !prefersStill() ? performance.now() + 120 : null),
        sprites: YARNS.map((y) => makeSprite(y, w, h, dpr)),
      };
      first = false;
      draw();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [draw]);

  const cellAt = (event: PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current;
    if (!scene) return null;
    const box = event.currentTarget.getBoundingClientRect();
    return {
      row: Math.floor((event.clientY - box.top) / scene.h),
      col: Math.floor((event.clientX - box.left) / scene.w),
    };
  };

  const bloom = (row: number, col: number, color = yarn) => {
    const still = prefersStill();
    const now = performance.now();
    stamp(mineRef.current, FLOWER, row - 3, col - 3, color, (dr, dc) =>
      still ? -POP_MS : now + Math.hypot(dr - 3, dc - 3) * 70,
    );
    setTouched(true);
    draw();
  };

  const stitchLine = (from: { row: number; col: number }, to: { row: number; col: number }) => {
    const steps = Math.max(Math.abs(to.row - from.row), Math.abs(to.col - from.col), 1);
    const born = prefersStill() ? -POP_MS : performance.now();
    for (let i = 0; i <= steps; i++) {
      const row = Math.round(from.row + ((to.row - from.row) * i) / steps);
      const col = Math.round(from.col + ((to.col - from.col) * i) / steps);
      if (row < 0 || col < 0) continue;
      const key = keyOf(row, col);
      if (mineRef.current.get(key)?.yarn !== yarn) mineRef.current.set(key, { yarn, born });
    }
    setTouched(true);
    draw();
  };

  const bloomSomewhere = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    const wide = scene.cols * scene.w >= 1024;
    // Keep it clear of the label so it can be seen.
    const minCol = wide ? Math.floor(scene.cols * 0.62) : 4;
    const minRow = wide ? 4 : Math.floor(scene.rows * 0.66);
    const maxRow = scene.rows - (wide ? 14 : 12);
    bloom(
      minRow + Math.floor(Math.random() * Math.max(1, maxRow - minRow)),
      minCol + Math.floor(Math.random() * Math.max(1, scene.cols - 4 - minCol)),
    );
  };

  const unravel = () => {
    mineRef.current.clear();
    setTouched(false);
    draw();
  };

  return (
    <section className="relative" aria-labelledby="hero-title">
      <div className="scallop-bottom absolute inset-0 bg-mint">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-testid="canvas-blanket"
          className="size-full cursor-crosshair touch-pan-y"
          onPointerDown={(event) => {
            const cell = cellAt(event);
            if (!cell || event.button !== 0) return;
            dragRef.current = { ...cell, moved: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const last = dragRef.current;
            const cell = cellAt(event);
            if (!last || !cell || (cell.row === last.row && cell.col === last.col)) return;
            stitchLine(last, cell);
            dragRef.current = { ...cell, moved: true };
          }}
          onPointerUp={() => {
            const last = dragRef.current;
            dragRef.current = null;
            if (last && !last.moved) bloom(last.row, last.col);
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
        />
      </div>

      <div className="pointer-events-none relative mx-auto flex min-h-[max(43rem,calc(100dvh-6rem))] max-w-[88rem] flex-col justify-between gap-48 px-4 pb-16 pt-8 sm:px-8 lg:min-h-[max(40rem,min(52rem,calc(100dvh-5rem)))] lg:justify-end lg:gap-6 lg:pb-20">
        {/* The woven label, sewn on by its two short ends. */}
        <div className="pointer-events-auto relative max-w-[42rem] rounded-md bg-card px-9 py-10 shadow-[0_3px_0_hsl(310_36%_22%/0.16),0_18px_34px_-14px_hsl(310_36%_22%/0.42)] sm:px-16 sm:py-14 lg:-rotate-[1.4deg]">
          <span className="absolute inset-y-4 left-3 border-l-[3px] border-dashed border-primary/60 sm:left-6" />
          <span className="absolute inset-y-4 right-3 border-l-[3px] border-dashed border-primary/60 sm:right-6" />
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.7rem,7vw,5.4rem)] leading-[0.98] tracking-[-0.02em]"
          >
            Soft little someones, one loop at a time.
          </h1>
          <p className="mt-5 max-w-[30rem] text-lg leading-relaxed text-muted-foreground">
            Crocheted dolls and figures, made by hand with a hook, some yarn and a good
            deal of counting.
          </p>
          <SectionLink section="dolls" className="btn btn-berry mt-7" testId="link-see-dolls">
            Meet the dolls
          </SectionLink>
        </div>

        <div
          role="group"
          aria-label="Stitch on the blanket"
          className="pointer-events-auto self-start rounded-[1.75rem] bg-card p-4 shadow-[0_12px_28px_-14px_hsl(310_36%_22%/0.45)] lg:absolute lg:bottom-20 lg:right-8 lg:max-w-[21rem]"
        >
          <p className="px-1 text-sm font-semibold">
            This blanket is yours to stitch. Pick a yarn, then tap or drag.
          </p>
          <div className="mt-2 flex flex-wrap">
            {YARNS.map((y, i) => (
              <button
                key={y.name}
                type="button"
                aria-label={`${y.name} yarn`}
                aria-pressed={yarn === i}
                data-testid={`button-yarn-${y.name.toLowerCase()}`}
                onClick={() => setYarn(i)}
                className={`grid size-11 place-items-center rounded-full transition-transform ${
                  yarn === i ? 'scale-105 ring-[3px] ring-inset ring-primary' : 'hover:-rotate-12'
                }`}
              >
                <YarnBall color={`hsl(${y.h} ${y.s}% ${y.l}%)`} className="size-8" />
              </button>
            ))}
          </div>
          <div className="mt-1 flex gap-5 px-1 text-sm">
            <button type="button" className="text-link min-h-11" onClick={bloomSomewhere} data-testid="button-bloom">
              Bloom a flower
            </button>
            {touched && (
              <button type="button" className="text-link min-h-11" onClick={unravel} data-testid="button-unravel">
                Unravel mine
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
