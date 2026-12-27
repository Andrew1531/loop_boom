import { useMemo } from 'react';
import { useListProducts, type Product } from '@workspace/api-client-react';
import { ChainOnHook, LineSpan, Peg, RoundChart, StitchSymbol } from '@/components/art';
import { BlanketHero } from '@/components/blanket-hero';
import { SectionLink } from '@/components/layout';
import { DollCard, PeggedCard } from '@/components/product';
import { usePageTitle } from '@/lib/shop';

const MOVES = [
  { kind: 'ring', name: 'Ring', text: 'A loop pulled snug. Round shapes begin here, so most heads do too.' },
  { kind: 'chain', name: 'Chain', text: 'Yarn over, pull through, repeat. A row of these is a place to start.' },
  { kind: 'single', name: 'Single crochet', text: 'Small and tight, which is what keeps the stuffing on the inside.' },
  { kind: 'decrease', name: 'Decrease', text: 'Two stitches become one, and a flat circle turns into a shape you can hold.' },
] as const;

const availableFirst = (items: Product[]) =>
  [...items].sort((a, b) => Number(b.available) - Number(a.available));

function LoadError({ onRetry, testId }: { onRetry: () => void; testId: string }) {
  return (
    <div role="alert" className="py-10">
      <p className="font-display text-3xl">The shelf did not load.</p>
      <p className="mt-2 text-lg">Check your connection, then try once more.</p>
      <button type="button" className="btn btn-berry mt-5" onClick={onRetry} data-testid={testId}>
        Try again
      </button>
    </div>
  );
}

// A big pair, then a trio with the middle one dropped, and round again.
const SPANS = [
  'md:col-span-7',
  'md:col-span-5 md:mt-28',
  'md:col-span-4',
  'md:col-span-4 md:mt-20',
  'md:col-span-4 md:-mt-4',
];

function Dolls({ items }: { items: Product[] }) {
  if (items.length === 0) {
    return (
      <div className="grid items-center gap-6 py-6 md:grid-cols-[1.2fr_1fr] md:gap-12" data-testid="status-empty-crochet">
        <ChainOnHook className="w-full" />
        <div>
          <h3 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            Still on the hook.
          </h3>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
            No dolls or figures are out on the shelf right now. When one is finished, this is
            where it will sit.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="grid gap-x-8 gap-y-14 md:grid-cols-12 lg:gap-x-12">
      {items.map((product, i) => (
        <DollCard
          key={product.id}
          product={product}
          wide={i % 5 === 0}
          className={items.length === 1 ? 'md:col-span-8 md:col-start-3' : SPANS[i % 5]}
        />
      ))}
    </div>
  );
}

function Crafts({ items }: { items: Product[] }) {
  if (items.length === 0) {
    return (
      <div data-testid="status-empty-other">
        <div className="flex" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`relative h-20 flex-1 pt-3 ${i > 1 ? 'hidden sm:block' : ''}`}>
              <LineSpan />
              <Peg className="relative mx-auto h-11 w-4" />
            </div>
          ))}
        </div>
        <div className="mx-auto max-w-xl px-4 pb-6 pt-6 text-center">
          <h3 className="font-display text-4xl leading-tight tracking-tight">The line is free.</h3>
          <p className="mt-3 text-lg leading-relaxed">
            Anything made without a crochet hook gets pegged up here once it is ready.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap">
      {items.map((product, i) => (
        <PeggedCard key={product.id} product={product} index={i} />
      ))}
    </div>
  );
}

export default function Home() {
  usePageTitle();
  const { data, isLoading, isError, refetch } = useListProducts();
  const dolls = useMemo(
    () => availableFirst((data ?? []).filter((p) => p.category === 'crochet')),
    [data],
  );
  const crafts = useMemo(
    () => availableFirst((data ?? []).filter((p) => p.category === 'other')),
    [data],
  );
  const failed = isError && !data;

  return (
    <>
      <BlanketHero />

      <section id="dolls" className="mx-auto max-w-[88rem] px-4 pb-24 pt-20 sm:px-8 lg:pb-32 lg:pt-28">
        <h2 className="max-w-4xl font-display text-5xl leading-none tracking-[-0.02em] sm:text-7xl">
          Dolls and figures
        </h2>
        <p className="mb-12 mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
          The heart of the shop. Each one is crocheted, stuffed and sewn together by hand.
        </p>
        {isLoading && (
          <div className="grid gap-12 md:grid-cols-12" role="status" aria-label="Loading dolls and figures">
            <div className="skeleton scallop aspect-[5/4] bg-rose md:col-span-7" />
            <div className="skeleton scallop aspect-[4/5] bg-lilac md:col-span-5 md:mt-28" />
          </div>
        )}
        {failed && <LoadError onRetry={() => void refetch()} testId="button-retry-crochet" />}
        {data && <Dolls items={dolls} />}
      </section>

      <section id="crafts" className="overflow-x-clip bg-sky pb-16 pt-20 lg:pb-20">
        <div className="mx-auto mb-10 flex max-w-[88rem] flex-col gap-3 px-4 sm:px-8 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-4xl leading-none tracking-tight sm:text-6xl">Other crafts</h2>
          <p className="max-w-sm text-lg leading-relaxed">
            Not every idea starts with a crochet hook. The rest hang out on this line.
          </p>
        </div>
        {isLoading && (
          <div className="flex flex-wrap" role="status" aria-label="Loading other crafts">
            {[0, 1, 2].map((i) => (
              <div key={i} className="relative flex-[1_1_17rem] px-5 pt-8">
                <LineSpan />
                <div className="skeleton mx-auto aspect-[4/5] max-w-[19rem] rounded-lg bg-card" />
              </div>
            ))}
          </div>
        )}
        {failed && (
          <div className="mx-auto max-w-[88rem] px-4 sm:px-8">
            <LoadError onRetry={() => void refetch()} testId="button-retry-other" />
          </div>
        )}
        {data && <Crafts items={crafts} />}
      </section>

      <section className="relative overflow-hidden bg-rose">
        <RoundChart className="absolute -right-32 -top-36 w-[36rem] text-foreground/10" />
        <div className="relative mx-auto grid max-w-[88rem] gap-12 px-4 py-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:py-28">
          <div className="scallop self-center bg-card p-6">
            <img
              src={`${import.meta.env.BASE_URL}images/craft-corner.jpg`}
              alt="Painting of a craft corner by a window, with baskets of yarn and a jar of crochet hooks"
              loading="lazy"
              className="aspect-[4/5] w-full rounded-[1.75rem] bg-lilac object-cover sm:aspect-square lg:aspect-[4/5]"
            />
          </div>
          <div className="self-center">
            <h2 className="font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">
              Four small moves, then a face.
            </h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed">
              Crochet patterns have their own alphabet. These four symbols can take a strand of
              yarn most of the way to a doll.
            </p>
            <dl className="mt-9 space-y-7">
              {MOVES.map((move) => (
                <div key={move.kind} className="flex gap-5">
                  <StitchSymbol kind={move.kind} />
                  <div>
                    <dt className="font-display text-2xl">{move.name}</dt>
                    <dd className="mt-1 max-w-md leading-relaxed">{move.text}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="how" className="bg-butter">
        <div className="mx-auto max-w-[88rem] px-4 py-20 sm:px-8 lg:py-28">
          <h2 className="text-lg font-semibold">How to bring one home</h2>
          <p className="mt-5 max-w-6xl font-display text-[clamp(2.2rem,5.6vw,5rem)] leading-[1.06] tracking-[-0.02em]">
            Fill your basket, send a request, and a grown-up will email you back.
          </p>
          <div className="mt-9 flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <p className="max-w-2xl text-lg leading-relaxed">
              There is no online payment here, so nothing is charged when you send it. Payment and
              pickup or delivery are arranged by email. If you are a kid, ask a grown-up to send
              the request for you.
            </p>
            <SectionLink section="dolls" className="btn btn-berry shrink-0" testId="link-back-to-dolls">
              Choose a favorite
            </SectionLink>
          </div>
        </div>
      </section>
    </>
  );
}
