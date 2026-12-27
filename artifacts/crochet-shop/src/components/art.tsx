/* Decorative line art. Yarn, hooks and stitch symbols only, never anything that looks for sale. */

const PETALS = ['--rose', '--lilac', '--sky', '--mint', '--peach'];
const INK = 'hsl(var(--foreground))';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {PETALS.map((petal, i) => (
        <path
          key={petal}
          d="M32 32C20 22 20 5 32 5s12 17 0 27Z"
          transform={`rotate(${i * 72} 32 32)`}
          fill={`hsl(var(${petal}))`}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ))}
      <circle cx="32" cy="32" r="7" fill="hsl(var(--butter))" stroke={INK} strokeWidth="3" />
    </svg>
  );
}

export function YarnBall({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={color} />
      <g fill="none" stroke={INK} strokeOpacity="0.42" strokeWidth="1.8" strokeLinecap="round">
        <path d="M6 18c10-8 24-8 35-2M5 25c11-9 26-9 38-1M7 32c10-8 22-9 34-3" />
        <path d="M17 42c-4-9-2-17 5-22M25 44c-3-9-1-17 7-22M33 42c-2-7 0-13 6-17" />
      </g>
    </svg>
  );
}

/** A chain growing off a crochet hook: the empty state for dolls. */
export function ChainOnHook({ className }: { className?: string }) {
  const links = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 520 240" className={className} aria-hidden="true" fill="none">
      <path
        d="M22 214c60 22 104-20 74-46-26-22-62 10-34 34 34 28 96 14 118-34"
        stroke="hsl(342 62% 76%)"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {links.map((i) => (
        <g key={i} transform={`translate(${174 + i * 25} ${166 - i * 9 + Math.sin(i) * 3}) rotate(-19)`}>
          <path
            d="M-6 0C2-17 26-17 32 0 26 17 2 17-6 0Z"
            stroke="hsl(342 62% 76%)"
            strokeWidth="9"
            strokeLinejoin="round"
          />
          <path d="M1-6C8-12 20-12 26-5" stroke="hsl(342 80% 92%)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <path
        d="M392 104c-8 3-14-4-10-11 5-9 17-10 27-14L488 40"
        stroke={INK}
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d="M392 104c-8 3-14-4-10-11 5-9 17-10 27-14L488 40"
        stroke="hsl(var(--lilac))"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path d="M432 68l26-12" stroke="hsl(var(--butter))" strokeWidth="11" />
    </svg>
  );
}

/** One span of the clothesline; neighbours join end to end. */
export function LineSpan() {
  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className="absolute inset-x-0 top-0 h-10 w-full"
      aria-hidden="true"
    >
      <path
        d="M0 5Q50 35 100 5"
        fill="none"
        stroke="hsl(322 46% 50%)"
        strokeWidth="4"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function Peg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 44" className={className} aria-hidden="true">
      <path
        d="M3 2h10l1 25-2 15H9.500V26h-3v16H4L2 27Z"
        fill="hsl(var(--butter))"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M2.500 17h11" stroke={INK} strokeWidth="2.600" />
    </svg>
  );
}

/** Pattern symbols, as they appear on a real crochet chart. */
export function StitchSymbol({ kind }: { kind: 'ring' | 'chain' | 'single' | 'decrease' }) {
  return (
    <svg
      viewBox="0 0 56 56"
      className="size-14 shrink-0"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'ring' && (
        <path d="M38 41a18 18 0 1 1 7-12c-1 9-13 15-24 9M38 41l8 7" />
      )}
      {kind === 'chain' && (
        <>
          <ellipse cx="14" cy="28" rx="9" ry="6" />
          <ellipse cx="42" cy="28" rx="9" ry="6" />
        </>
      )}
      {kind === 'single' && <path d="M14 14l28 28M42 14L14 42" />}
      {kind === 'decrease' && <path d="M28 10L10 46M28 10l18 36M13 32l12 5M43 32l-12 5" />}
    </svg>
  );
}

/** A flat circle worked in rounds: 6, 12, 18, 24, 30, 36 stitches. */
export function RoundChart({ className }: { className?: string }) {
  const marks: { x: number; y: number; a: number; inc: boolean }[] = [];
  for (let round = 1; round <= 6; round++) {
    const total = round * 6;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2 + round * 0.09;
      const radius = 18 + round * 28;
      marks.push({
        x: Math.round((200 + Math.cos(angle) * radius) * 10) / 10,
        y: Math.round((200 + Math.sin(angle) * radius) * 10) / 10,
        a: Math.round((angle * 180) / Math.PI + 90),
        inc: i % round === 0,
      });
    }
  }
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <circle cx="200" cy="200" r="16" />
      {marks.map((m, i) => (
        <path
          key={i}
          transform={`translate(${m.x} ${m.y}) rotate(${m.a})`}
          d={m.inc ? 'M0 8L-7-8M0 8L7-8M-7-1l5-3M7-1L2-4' : 'M-5-5L5 5M5-5L-5 5'}
        />
      ))}
    </svg>
  );
}
