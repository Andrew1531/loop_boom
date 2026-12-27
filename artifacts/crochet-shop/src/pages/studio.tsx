import { useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { useClerk, useUser } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetOwnerStatusQueryKey,
  getListOrdersQueryKey,
  useClaimOwner,
  useGetOwnerStatus,
  useListOrders,
} from '@workspace/api-client-react';
import { ItemsPanel } from '@/components/studio/items-panel';
import { OrdersPanel } from '@/components/studio/orders-panel';
import { errorMessage, usePageTitle } from '@/lib/shop';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function SignOutButton() {
  const { signOut } = useClerk();
  return (
    <button
      type="button"
      className="btn btn-small btn-lilac"
      onClick={() => void signOut({ redirectUrl: basePath || '/' })}
      data-testid="button-sign-out"
    >
      Sign out
    </button>
  );
}

/** The door to the studio: a woven label lying on the yarn table. */
function Door({ title, children, actions }: { title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div
      className="grid min-h-[44rem] place-items-center bg-lilac bg-cover bg-center px-4 py-16"
      style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/yarn-table.jpg)` }}
    >
      <div className="sewn w-full max-w-lg rounded-[2rem] bg-card px-9 py-12 text-center shadow-[0_24px_48px_-20px_hsl(310_36%_22%/0.5)] sm:px-14">
        <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{title}</h1>
        <div className="mt-4 space-y-3 text-lg leading-relaxed text-muted-foreground">{children}</div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
      </div>
    </div>
  );
}

function StudioLoading() {
  return (
    <div role="status" aria-label="Opening the studio" className="mx-auto max-w-[76rem] px-4 py-14 sm:px-8">
      <div className="skeleton space-y-6">
        <div className="h-16 w-72 max-w-full rounded-2xl bg-lilac" />
        <div className="h-12 w-60 rounded-full bg-butter" />
        <div className="h-80 rounded-[2rem] bg-muted" />
      </div>
    </div>
  );
}

function Claim() {
  const queryClient = useQueryClient();
  const claim = useClaimOwner();
  return (
    <Door
      title="Claim this shop"
      actions={
        <>
          <button
            type="button"
            className="btn btn-berry"
            disabled={claim.isPending}
            onClick={() =>
              claim.mutate(undefined, {
                onSettled: () =>
                  queryClient.invalidateQueries({ queryKey: getGetOwnerStatusQueryKey() }),
              })
            }
            data-testid="button-claim"
          >
            {claim.isPending ? 'Claiming' : 'Claim this shop'}
          </button>
          <SignOutButton />
        </>
      }
    >
      <p>Nobody looks after this shop yet. The account that claims it can add items and read order requests.</p>
      <p className="font-semibold text-foreground">
        The grown-up managing the shop should do this, using their own account. Only one account can claim it.
      </p>
      {claim.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorMessage(claim.error, 'The shop was not claimed. Please try again.')}
        </p>
      )}
    </Door>
  );
}

function OwnerStudio() {
  const [tab, setTab] = useState<'items' | 'orders'>('items');
  const { data: orders } = useListOrders({
    query: { queryKey: getListOrdersQueryKey(), refetchInterval: 60_000 },
  });
  const fresh = orders?.filter((order) => order.status === 'new').length ?? 0;
  const tabs = [
    { value: 'items' as const, label: 'Items' },
    { value: 'orders' as const, label: fresh > 0 ? `Requests, ${fresh} new` : 'Requests' },
  ];
  return (
    <div className="min-h-full bg-muted">
      <div className="mx-auto max-w-[76rem] px-4 pb-24 pt-10 sm:px-8 lg:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-5xl tracking-tight sm:text-6xl">Studio</h1>
          <SignOutButton />
        </div>
        <div role="group" aria-label="Studio sections" className="mb-10 mt-7 flex flex-wrap gap-2">
          {tabs.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={tab === option.value}
              onClick={() => setTab(option.value)}
              className={`btn ${tab === option.value ? 'btn-berry' : 'btn-butter'}`}
              data-testid={`button-tab-${option.value}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        {tab === 'items' ? <ItemsPanel /> : <OrdersPanel />}
      </div>
    </div>
  );
}

export default function StudioPage() {
  usePageTitle('Studio');
  const { isLoaded, isSignedIn } = useUser();
  const { data: owner, isError, refetch } = useGetOwnerStatus({
    query: { queryKey: getGetOwnerStatusQueryKey(), enabled: isLoaded && !!isSignedIn },
  });

  if (!isLoaded) return <StudioLoading />;
  if (!isSignedIn || owner?.signedIn === false) {
    return (
      <Door
        title="The studio"
        actions={
          <>
            <Link href="/sign-in" className="btn btn-berry" data-testid="link-sign-in">Sign in</Link>
            <Link href="/sign-up" className="btn btn-butter" data-testid="link-sign-up">Create an account</Link>
          </>
        }
      >
        <p>This is where the shop is looked after. You only need to sign in if you run it. Shoppers can skip this.</p>
      </Door>
    );
  }
  if (owner?.isOwner) return <OwnerStudio />;
  if (owner && !owner.claimed) return <Claim />;
  if (owner) {
    return (
      <Door
        title="No access here"
        actions={
          <>
            <Link href="/" className="btn btn-berry" data-testid="link-studio-shop">Back to the shop</Link>
            <SignOutButton />
          </>
        }
      >
        <p>This account does not manage the shop. If yours does, sign out and use that one instead.</p>
      </Door>
    );
  }
  if (isError) {
    return (
      <Door
        title="The studio did not open"
        actions={
          <>
            <button type="button" className="btn btn-berry" onClick={() => void refetch()} data-testid="button-retry-studio">Try again</button>
            <SignOutButton />
          </>
        }
      >
        <p>Check your connection, then try once more.</p>
      </Door>
    );
  }
  return <StudioLoading />;
}
