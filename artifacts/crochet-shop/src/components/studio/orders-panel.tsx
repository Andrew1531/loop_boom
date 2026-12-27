import { useState } from 'react';
import { format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListOrdersQueryKey,
  useListOrders,
  useUpdateOrder,
  type Order,
  type OrderStatus,
} from '@workspace/api-client-react';
import { LogoMark } from '@/components/art';
import { Notice } from '@/components/layout';
import { useToast } from '@/hooks/use-toast';
import { SHOP_NAME, errorMessage, formatMoney } from '@/lib/shop';

const STATUSES: { value: OrderStatus; label: string; tone: string }[] = [
  { value: 'new', label: 'New', tone: 'bg-butter' },
  { value: 'contacted', label: 'Emailed', tone: 'bg-sky' },
  { value: 'completed', label: 'Completed', tone: 'bg-mint' },
  { value: 'cancelled', label: 'Cancelled', tone: 'bg-muted' },
];

function OrderCard({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateOrder = useUpdateOrder();
  const status = STATUSES.find((s) => s.value === order.status) ?? STATUSES[0];
  const subject = encodeURIComponent(`${SHOP_NAME}: your request number ${order.id}`);

  return (
    <article className="overflow-hidden rounded-[2rem] bg-card" data-testid={`card-order-${order.id}`}>
      <header className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${status.tone}`}>
        <div>
          <h3 className="font-display text-2xl">Request {order.id}</h3>
          <p className="text-sm">
            <time dateTime={order.createdAt}>{format(new Date(order.createdAt), "MMMM d, yyyy 'at' h:mm a")}</time>
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Status
          <select
            className="field !w-auto"
            value={order.status}
            disabled={updateOrder.isPending}
            data-testid={`select-status-${order.id}`}
            onChange={(event) =>
              updateOrder.mutate(
                { id: order.id, data: { status: event.target.value as OrderStatus } },
                {
                  onSuccess: (saved) =>
                    queryClient.setQueryData<Order[]>(getListOrdersQueryKey(), (old) =>
                      old?.map((item) => (item.id === saved.id ? saved : item)),
                    ),
                  onError: (error) =>
                    toast({
                      variant: 'destructive',
                      title: 'The status did not change',
                      description: errorMessage(error, 'Please try again.'),
                    }),
                },
              )
            }
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
      </header>
      <div className="grid gap-7 px-6 py-6 md:grid-cols-2">
        <div className="min-w-0">
          <p className="break-words text-lg font-semibold">{order.customerName}</p>
          <a
            href={`mailto:${encodeURIComponent(order.email)}?subject=${subject}`}
            className="text-link inline-flex min-h-11 max-w-full items-center break-all"
            data-testid={`link-email-${order.id}`}
          >
            {order.email}
          </a>
          {order.note && (
            <p className="mt-2 whitespace-pre-line break-words rounded-2xl bg-muted px-5 py-4 leading-relaxed">
              {order.note}
            </p>
          )}
        </div>
        <div>
          <ul className="space-y-2">
            {order.items.map((line) => (
              <li key={line.productId} className="flex justify-between gap-4">
                <span className="min-w-0 break-words">{line.quantity} x {line.name}</span>
                <span className="tabular-nums">{formatMoney(line.priceCents * line.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t-2 border-dashed border-border pt-3 text-lg font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatMoney(order.totalCents)}</span>
          </p>
        </div>
      </div>
    </article>
  );
}

export function OrdersPanel() {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const { data: orders, isLoading, isError, isFetching, refetch } = useListOrders({
    query: { queryKey: getListOrdersQueryKey(), refetchInterval: 60_000 },
  });
  const shown = orders?.filter((order) => filter === 'all' || order.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl">Order requests</h2>
          <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
            Requests are not emailed to you. New ones appear here, so check back often. A grown-up
            should write to each shopper to arrange payment and pickup or delivery.
          </p>
        </div>
        <button type="button" className="btn btn-small btn-lilac" disabled={isFetching} onClick={() => void refetch()} data-testid="button-refresh-orders">
          {isFetching ? 'Checking' : 'Check for new'}
        </button>
      </div>

      {isLoading && (
        <div role="status" aria-label="Loading requests" className="skeleton mt-7 space-y-4">
          {[0, 1].map((i) => <div key={i} className="h-52 rounded-[2rem] bg-lilac" />)}
        </div>
      )}
      {isError && !orders && (
        <Notice
          title="The requests did not load."
          action={<button type="button" className="btn btn-berry" onClick={() => void refetch()} data-testid="button-retry-orders">Try again</button>}
        >
          <p>Check your connection, then try once more.</p>
        </Notice>
      )}
      {orders?.length === 0 && (
        <Notice title="No requests yet." art={<LogoMark className="size-24" />}>
          <p>When someone sends their basket, it lands on this page with their name and email.</p>
        </Notice>
      )}
      {orders && orders.length > 0 && (
        <>
          <div role="group" aria-label="Show requests by status" className="my-6 flex flex-wrap gap-2">
            {[{ value: 'all' as const, label: 'All' }, ...STATUSES].map((option) => {
              const count = option.value === 'all'
                ? orders.length
                : orders.filter((order) => order.status === option.value).length;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className={`min-h-11 rounded-full px-5 font-semibold ${
                    filter === option.value ? 'bg-foreground text-background' : 'bg-card hover:bg-lilac'
                  }`}
                  data-testid={`button-filter-${option.value}`}
                >
                  {option.label} <span className="tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
          {shown?.length === 0 && <p className="py-8 text-lg text-muted-foreground">No requests with this status.</p>}
          <div className="space-y-5">
            {shown?.map((order) => <OrderCard key={order.id} order={order} />)}
          </div>
        </>
      )}
    </div>
  );
}
