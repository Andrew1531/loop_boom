import { useState } from 'react';
import { Link } from 'wouter';
import type { Product } from '@workspace/api-client-react';
import { LineSpan, Peg, YarnBall } from '@/components/art';
import { useBasket } from '@/lib/basket';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { MAX_LINES, MAX_QUANTITY, formatMoney, imageSrc, toneFor } from '@/lib/shop';

export function ProductPhoto({
  imagePath,
  name,
  id,
  className,
  eager,
}: {
  imagePath: string | null;
  name: string;
  id: number;
  className?: string;
  eager?: boolean;
}) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  if (!imagePath || failedPath === imagePath) {
    return (
      <div className={cn('stitches grid place-items-center', toneFor(id + 1), className)}>
        <YarnBall color="hsl(var(--card))" className="w-1/3 max-w-28" />
      </div>
    );
  }
  return (
    <img
      src={imageSrc(imagePath)}
      alt={name}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailedPath(imagePath)}
      data-testid={`img-product-${id}`}
      className={cn('object-cover', toneFor(id + 1), className)}
    />
  );
}

export function useAddToBasket() {
  const { add, lines } = useBasket();
  const { toast } = useToast();
  return (product: Product, quantity: number) => {
    const already = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
    if (already >= MAX_QUANTITY) {
      toast({
        title: 'That is the most we can take',
        description: `Your basket already holds ${MAX_QUANTITY} of ${product.name}.`,
      });
      return;
    }
    if (add(product, quantity)) {
      toast({ title: 'In your basket', description: product.name });
    } else {
      toast({
        title: 'Your basket is full',
        description: `One request can hold ${MAX_LINES} different items.`,
      });
    }
  };
}

function AddButton({ product, className }: { product: Product; className?: string }) {
  const addToBasket = useAddToBasket();
  if (!product.available) {
    return (
      <span className={cn('inline-flex min-h-11 items-center font-semibold text-muted-foreground', className)}>
        Found a home
      </span>
    );
  }
  return (
    <button
      type="button"
      className={cn('btn btn-small btn-butter', className)}
      onClick={() => addToBasket(product, 1)}
      aria-label={`Add ${product.name} to basket`}
      data-testid={`button-add-${product.id}`}
    >
      Add to basket
    </button>
  );
}

export function SoldTag() {
  return (
    <span className="absolute left-7 top-7 -rotate-6 rounded-md bg-card px-4 py-2 font-display text-xl shadow-md">
      Sold
    </span>
  );
}

/** Dolls get a big shell-stitch frame. */
export function DollCard({ product, className, wide }: { product: Product; className?: string; wide?: boolean }) {
  return (
    <article className={className} data-testid={`card-product-${product.id}`}>
      <Link
        href={`/item/${product.id}`}
        className="group block"
        aria-label={`${product.name}${product.available ? '' : ', sold'}`}
        data-testid={`link-product-${product.id}`}
      >
        <div className={cn('scallop relative p-7 transition-transform duration-500 group-hover:-rotate-1', toneFor(product.id))}>
          <ProductPhoto
            imagePath={product.imagePath}
            name={product.name}
            id={product.id}
            className={cn('w-full rounded-[1.75rem]', wide ? 'aspect-[5/4]' : 'aspect-[4/5]', !product.available && 'opacity-65')}
          />
          {!product.available && <SoldTag />}
        </div>
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-5 gap-y-3 px-3">
        <div className="min-w-0 flex-1 basis-40">
          <h3 className={cn('break-words font-display leading-tight tracking-tight', wide ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl')}>
            {product.name}
          </h3>
          <p className="mt-1 text-lg font-semibold tabular-nums" data-testid={`text-price-${product.id}`}>
            {formatMoney(product.priceCents)}
          </p>
        </div>
        <AddButton product={product} />
      </div>
    </article>
  );
}

/** Other crafts hang from a clothesline that runs through the whole row. */
export function PeggedCard({ product, index }: { product: Product; index: number }) {
  const tilt = [-2.2, 1.6, -1, 2.4][index % 4];
  return (
    <article className="relative flex-[1_1_17rem] px-5 pb-10 pt-3" data-testid={`card-product-${product.id}`}>
      <LineSpan />
      <div className="sway relative mx-auto max-w-[19rem]" style={{ transform: `rotate(${tilt}deg)` }}>
        <Peg className="relative z-10 mx-auto -mb-6 h-11 w-4" />
        <div className="rounded-lg bg-card p-3 pb-5 shadow-[0_14px_26px_-16px_hsl(310_36%_22%/0.5)]">
          <Link
            href={`/item/${product.id}`}
            className="relative block"
            aria-label={`${product.name}${product.available ? '' : ', sold'}`}
            data-testid={`link-product-${product.id}`}
          >
            <ProductPhoto
              imagePath={product.imagePath}
              name={product.name}
              id={product.id}
              className={cn('aspect-square w-full rounded', !product.available && 'opacity-65')}
            />
            {!product.available && <SoldTag />}
          </Link>
          <h3 className="mt-4 break-words px-1 font-display text-2xl leading-tight">{product.name}</h3>
          <p className="mt-1 px-1 font-semibold tabular-nums" data-testid={`text-price-${product.id}`}>
            {formatMoney(product.priceCents)}
          </p>
          <AddButton product={product} className="mt-3" />
        </div>
      </div>
    </article>
  );
}
