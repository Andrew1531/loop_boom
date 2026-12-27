import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { ShoppingBasket } from 'lucide-react';
import { LogoMark } from '@/components/art';
import { useBasket } from '@/lib/basket';
import { SHOP_NAME } from '@/lib/shop';

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/** Links to a part of the home page from anywhere. */
export function SectionLink({
  section,
  className,
  testId,
  children,
}: {
  section: string;
  className?: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/#${section}`}
      className={className}
      data-testid={testId}
      onClick={() =>
        document.getElementById(section)?.scrollIntoView({ behavior: scrollBehavior() })
      }
    >
      {children}
    </Link>
  );
}

export function ScrollManager() {
  const [location] = useLocation();
  useEffect(() => {
    const target = window.location.hash.slice(1);
    const element = target ? document.getElementById(target) : null;
    if (element) element.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function Header() {
  const { count } = useBasket();
  const link = 'text-link inline-flex min-h-11 items-center decoration-transparent hover:decoration-current';
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto flex max-w-[88rem] flex-wrap items-center gap-x-8 px-4 py-2 sm:px-8 md:py-3">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2.5" data-testid="link-home">
          <LogoMark className="size-10" />
          <span className="font-display text-2xl leading-none tracking-tight">{SHOP_NAME}</span>
        </Link>
        <nav aria-label="Shop" className="order-last flex w-full gap-6 text-[0.95rem] md:order-none md:w-auto md:gap-8 md:text-base">
          <SectionLink section="dolls" className={link} testId="link-nav-dolls">
            Dolls and figures
          </SectionLink>
          <SectionLink section="crafts" className={link} testId="link-nav-crafts">
            Other crafts
          </SectionLink>
        </nav>
        <Link
          href="/basket"
          className="btn btn-butter btn-small"
          data-testid="link-basket"
          aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}
        >
          <ShoppingBasket className="size-5" aria-hidden="true" />
          Basket
          <span className="min-w-4 tabular-nums" data-testid="text-basket-count">
            {count}
          </span>
        </Link>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="stitches mt-auto bg-lilac">
      <div className="mx-auto flex max-w-[88rem] flex-col gap-8 px-4 py-12 sm:px-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-4xl tracking-tight sm:text-5xl">{SHOP_NAME}</p>
          <p className="mt-2 max-w-md">
            Handmade things, sold by request. Nothing is charged on this site.
          </p>
        </div>
        <Link
          href="/studio"
          className="text-link inline-flex min-h-11 items-center text-sm"
          data-testid="link-studio"
        >
          Studio
        </Link>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main"
        className="btn btn-berry sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to the page
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
    </div>
  );
}

/** A friendly full-width message for empty, missing and error states. */
export function Notice({
  title,
  children,
  art,
  action,
  as: Heading = 'h2',
}: {
  title: string;
  children: ReactNode;
  art?: ReactNode;
  action?: ReactNode;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-14 text-center">
      {art}
      <Heading className="mt-6 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
        {title}
      </Heading>
      <div className="mt-4 text-lg leading-relaxed text-muted-foreground">{children}</div>
      {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
