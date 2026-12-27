import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { getGetProductQueryKey, useGetProduct, type Product } from '@workspace/api-client-react';
import { ChainOnHook } from '@/components/art';
import { Notice, SectionLink } from '@/components/layout';
import { ProductPhoto, SoldTag, useAddToBasket } from '@/components/product';
import { Quantity } from '@/components/quantity';
import { useBasket } from '@/lib/basket';
import { errorStatus, formatMoney, toneFor, usePageTitle } from '@/lib/shop';
import { cn } from '@/lib/utils';

function ItemDetails({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const { lines } = useBasket();
  const addToBasket = useAddToBasket();
  const inBasket = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const crochet = product.category === 'crochet';

  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      <div className={cn('scallop relative self-start p-7', toneFor(product.id))}>
        <ProductPhoto
          imagePath={product.imagePath}
          name={product.name}
          id={product.id}
          eager
          className={cn('aspect-[4/5] w-full rounded-[1.75rem] sm:aspect-square', !product.available && 'opacity-65')}
        />
        {!product.available && <SoldTag />}
      </div>

      <div className="self-center">
        <p className="font-semibold text-muted-foreground">
          {crochet ? 'Crocheted by hand' : 'Made by hand'}
        </p>
        <h1 className="mt-2 break-words font-display text-5xl leading-none tracking-[-0.02em] sm:text-6xl" data-testid="text-product-name">
          {product.name}
        </h1>
        <p className="mt-4 text-3xl font-semibold tabular-nums" data-testid="text-product-price">
          {formatMoney(product.priceCents)}
        </p>
        {product.description && (
          <p className="mt-6 max-w-prose whitespace-pre-line break-words text-lg leading-relaxed" data-testid="text-product-description">
            {product.description}
          </p>
        )}

        {product.available ? (
          <>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Quantity value={quantity} onChange={setQuantity} label={product.name} id={product.id} />
              <button
                type="button"
                className="btn btn-berry"
                onClick={() => {
                  addToBasket(product, quantity);
                  setQuantity(1);
                }}
                data-testid="button-add-to-basket"
              >
                Add to basket
              </button>
            </div>
            {inBasket > 0 && (
              <p className="mt-4" role="status">
                {inBasket} in your basket.{' '}
                <Link href="/basket" className="text-link inline-flex min-h-11 items-center" data-testid="link-view-basket">
                  Go to basket
                </Link>
              </p>
            )}
            <p className="mt-6 max-w-md text-muted-foreground">
              Nothing is charged online. A grown-up will email you to arrange payment and pickup or
              delivery.
            </p>
          </>
        ) : (
          <div className="sewn mt-9 max-w-md rounded-3xl bg-lilac px-8 py-7">
            <p className="font-display text-2xl">Sold</p>
            <p className="mt-1">This one already has a home, so it cannot go in your basket.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ItemPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valid = Number.isInteger(id) && id > 0;
  const { data: product, isLoading, isError, error, refetch } = useGetProduct(id, {
    query: {
      enabled: valid,
      queryKey: getGetProductQueryKey(id),
      retry: (count, err) => errorStatus(err) !== 404 && count < 2,
    },
  });
  usePageTitle(product?.name ?? 'Item');
  const missing = !valid || errorStatus(error) === 404;

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-6 sm:px-8 lg:pt-10">
      <SectionLink
        section={product?.category === 'other' ? 'crafts' : 'dolls'}
        className="text-link mb-6 inline-flex min-h-11 items-center gap-2"
        testId="link-back-shop"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the shop
      </SectionLink>
      {isLoading && (
        <div role="status" aria-label="Loading item" className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
          <div className="skeleton scallop aspect-square bg-lilac" />
          <div className="skeleton space-y-5 self-center">
            <div className="h-16 w-4/5 rounded-2xl bg-lilac" />
            <div className="h-9 w-32 rounded-xl bg-butter" />
            <div className="h-28 rounded-2xl bg-muted" />
          </div>
        </div>
      )}
      {missing && (
        <Notice as="h1" title="This one is not on the shelf." art={<ChainOnHook className="w-full max-w-md" />}>
          <p>It may have been taken down. The rest of the shop is still open.</p>
        </Notice>
      )}
      {isError && !missing && !product && (
        <Notice
          as="h1"
          title="This item did not load."
          action={
            <button type="button" className="btn btn-berry" onClick={() => void refetch()} data-testid="button-retry-item">
              Try again
            </button>
          }
        >
          <p>Check your connection, then try once more.</p>
        </Notice>
      )}
      {product && !missing && <ItemDetails key={product.id} product={product} />}
    </div>
  );
}
