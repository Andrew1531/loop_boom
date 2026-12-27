import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListProductsQueryKey,
  useCreateOrder,
  useListProducts,
} from '@workspace/api-client-react';
import { ChainOnHook, LogoMark } from '@/components/art';
import { FormField } from '@/components/form-field';
import { Notice, SectionLink } from '@/components/layout';
import { ProductPhoto } from '@/components/product';
import { Quantity } from '@/components/quantity';
import { useBasket } from '@/lib/basket';
import { errorMessage, errorStatus, formatMoney, usePageTitle } from '@/lib/shop';
import { cn } from '@/lib/utils';

interface RequestForm {
  customerName: string;
  email: string;
  note: string;
}

interface Sent {
  id: number;
  totalCents: number;
  email: string;
}

function ThankYou({ sent }: { sent: Sent }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8 lg:py-20">
      <div className="sewn stitches rounded-[2.5rem] bg-mint px-8 py-14 text-center sm:px-16" role="status">
        <LogoMark className="mx-auto size-24" />
        <h1 className="mt-6 font-display text-5xl leading-none tracking-tight sm:text-7xl">Thank you!</h1>
        <p className="mt-6 text-lg">Your request number is</p>
        <p className="font-display text-6xl tabular-nums text-primary sm:text-7xl" data-testid="text-request-number">
          {sent.id}
        </p>
        <p className="mx-auto mt-6 max-w-md break-words text-lg leading-relaxed">
          Nothing has been charged. The items come to {formatMoney(sent.totalCents)}, and a grown-up
          will email <strong>{sent.email}</strong> to arrange payment and pickup or delivery.
        </p>
        <Link href="/" className="btn btn-berry mt-8" data-testid="link-keep-looking">
          Back to the shop
        </Link>
      </div>
    </div>
  );
}

export default function BasketPage() {
  usePageTitle('Basket');
  const queryClient = useQueryClient();
  const { lines, setQuantity, remove, clear } = useBasket();
  const { data: products } = useListProducts();
  const createOrder = useCreateOrder();
  const [sent, setSent] = useState<Sent | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RequestForm>({ defaultValues: { customerName: '', email: '', note: '' } });

  // Names, prices and availability come from the shop, not from what was saved.
  const rows = useMemo(
    () =>
      lines.map((line) => {
        const live = products?.find((product) => product.id === line.productId);
        return {
          ...line,
          name: live?.name ?? line.name,
          priceCents: live?.priceCents ?? line.priceCents,
          imagePath: live ? live.imagePath : line.imagePath,
          gone: products !== undefined && !live?.available,
        };
      }),
    [lines, products],
  );
  const gone = rows.filter((row) => row.gone);
  const total = rows
    .filter((row) => !row.gone)
    .reduce((sum, row) => sum + row.priceCents * row.quantity, 0);

  if (sent) return <ThankYou sent={sent} />;

  if (rows.length === 0) {
    return (
      <Notice
        as="h1"
        title="Your basket is empty."
        art={<ChainOnHook className="w-full max-w-md" />}
        action={
          <SectionLink section="dolls" className="btn btn-berry" testId="link-empty-shop">
            See the dolls
          </SectionLink>
        }
      >
        <p>Add something you like and it will wait here for you.</p>
      </Notice>
    );
  }

  const submit = (form: RequestForm) => {
    if (createOrder.isPending || gone.length > 0) return;
    const email = form.email.trim();
    createOrder.mutate(
      {
        data: {
          customerName: form.customerName.trim(),
          email,
          note: form.note.trim(),
          items: rows.map(({ productId, quantity }) => ({ productId, quantity })),
        },
      },
      {
        onSuccess: (receipt) => {
          setSent({ id: receipt.id, totalCents: receipt.totalCents, email });
          clear();
          window.scrollTo(0, 0);
        },
        onError: (error) => {
          if (errorStatus(error) === 409) {
            void queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          }
        },
      },
    );
  };

  const soldOut = errorStatus(createOrder.error) === 409;

  return (
    <div className="mx-auto max-w-[80rem] px-4 pb-24 pt-10 sm:px-8 lg:pt-14">
      <h1 className="font-display text-5xl leading-none tracking-[-0.02em] sm:text-7xl">Your basket</h1>

      <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          {gone.length > 0 && (
            <div role="alert" className="mb-6 rounded-3xl bg-peach px-6 py-5" data-testid="status-unavailable">
              <p className="font-semibold">
                {gone.length === 1
                  ? `${gone[0].name} is no longer available.`
                  : 'Some items are no longer available.'}
              </p>
              <p className="mt-1">Take {gone.length === 1 ? 'it' : 'them'} out and you can still send the rest.</p>
              <button
                type="button"
                className="btn btn-small btn-berry mt-4"
                onClick={() => {
                  remove(gone.map((row) => row.productId));
                  createOrder.reset();
                }}
                data-testid="button-remove-unavailable"
              >
                Take {gone.length === 1 ? 'it' : 'them'} out
              </button>
            </div>
          )}

          <ul className="divide-y-2 divide-dashed divide-border border-y-2 border-dashed border-border">
            {rows.map((row) => (
              <li key={row.productId} className="flex gap-5 py-6" data-testid={`row-basket-${row.productId}`}>
                <ProductPhoto
                  imagePath={row.imagePath}
                  name={row.name}
                  id={row.productId}
                  className={cn('size-24 shrink-0 rounded-2xl sm:size-32', row.gone && 'opacity-50')}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap justify-between gap-x-4">
                    <h2 className="break-words font-display text-2xl leading-tight">
                      <Link href={`/item/${row.productId}`} className="hover:text-primary" data-testid={`link-basket-item-${row.productId}`}>
                        {row.name}
                      </Link>
                    </h2>
                    <p className="text-lg font-semibold tabular-nums">
                      {row.gone ? 'Sold' : formatMoney(row.priceCents * row.quantity)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                    {!row.gone && (
                      <Quantity
                        value={row.quantity}
                        onChange={(value) => setQuantity(row.productId, value)}
                        label={row.name}
                        id={row.productId}
                      />
                    )}
                    <button
                      type="button"
                      className="text-link min-h-11"
                      onClick={() => {
                        remove([row.productId]);
                        createOrder.reset();
                      }}
                      aria-label={`Remove ${row.name}`}
                      data-testid={`button-remove-${row.productId}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-baseline justify-between gap-4">
            <p className="text-lg font-semibold">Items total</p>
            <p className="font-display text-4xl tabular-nums" data-testid="text-basket-total">{formatMoney(total)}</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="rounded-[2rem] bg-lilac px-6 py-8 sm:px-10 sm:py-10"
          aria-labelledby="request-title"
        >
          <h2 id="request-title" className="font-display text-4xl leading-tight tracking-tight">Send your request</h2>
          <p className="mt-3 leading-relaxed">
            <strong>Nothing is charged here.</strong> A grown-up will email you to arrange payment and
            pickup or delivery.
          </p>
          <p className="mt-4 rounded-2xl bg-butter px-5 py-4 font-semibold">
            Are you a kid? Please ask a grown-up to fill this in and send it with their own email.
          </p>

          <div className="mt-7 space-y-5">
            <FormField id="customerName" label="Name" error={errors.customerName?.message}>
              <input
                id="customerName"
                autoComplete="name"
                maxLength={80}
                className="field"
                aria-invalid={!!errors.customerName}
                aria-describedby={errors.customerName ? 'customerName-help' : undefined}
                data-testid="input-name"
                {...register('customerName', {
                  validate: (value) => value.trim() !== '' || 'Please add a name.',
                })}
              />
            </FormField>
            <FormField id="email" label="Grown-up's email" error={errors.email?.message}>
              <input
                id="email"
                type="email"
                autoComplete="email"
                maxLength={160}
                className="field"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-help' : undefined}
                data-testid="input-email"
                {...register('email', {
                  validate: (value) =>
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
                    'Please check the email address. It is how we reply.',
                })}
              />
            </FormField>
            <FormField
              id="note"
              label="Note (optional)"
              error={errors.note?.message}
              hint={`${watch('note').length} of 500 characters`}
            >
              <textarea
                id="note"
                rows={4}
                maxLength={500}
                className="field resize-y"
                aria-describedby="note-help"
                placeholder="Is it a gift? Any questions?"
                data-testid="input-note"
                {...register('note', { maxLength: { value: 500, message: 'Please keep it under 500 characters.' } })}
              />
            </FormField>
          </div>

          {createOrder.isError && (
            <p role="alert" className="mt-5 rounded-2xl bg-card px-5 py-4 font-semibold text-destructive" data-testid="status-order-error">
              {errorMessage(
                createOrder.error,
                soldOut
                  ? 'Something in your basket is no longer available.'
                  : 'Your request was not sent. Please try again.',
              )}
              {soldOut && ' Remove it from your basket, then send again.'}
            </p>
          )}
          {gone.length > 0 && (
            <p className="mt-5 font-semibold">Take out the sold items above before sending.</p>
          )}
          <button
            type="submit"
            className="btn btn-berry mt-6 w-full"
            disabled={createOrder.isPending || gone.length > 0}
            data-testid="button-send-request"
          >
            {createOrder.isPending ? 'Sending' : 'Send request'}
          </button>
        </form>
      </div>
    </div>
  );
}
