import { useEffect, useRef, type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Layout, ScrollManager } from '@/components/layout';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BasketProvider } from '@/lib/basket';
import { SHOP_NAME, usePageTitle } from '@/lib/shop';
import BasketPage from '@/pages/basket';
import Home from '@/pages/home';
import ItemPage from '@/pages/item';
import NotFound from '@/pages/not-found';
import StudioPage from '@/pages/studio';

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in development on purpose; filled in automatically when published.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

// Clerk passes full paths, but wouter's setLocation prepends the base.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: 'hsl(322 46% 36%)',
    colorForeground: 'hsl(310 36% 22%)',
    colorMutedForeground: 'hsl(310 17% 38%)',
    colorDanger: 'hsl(350 58% 42%)',
    colorBackground: 'hsl(330 60% 99%)',
    colorInput: 'hsl(330 60% 99%)',
    colorInputForeground: 'hsl(310 36% 22%)',
    colorNeutral: 'hsl(310 36% 22%)',
    fontFamily: "'Figtree', sans-serif",
    borderRadius: '1rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-card rounded-[2rem] w-[440px] max-w-full overflow-hidden shadow-xl',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-display text-3xl font-normal text-foreground',
    headerSubtitle: 'text-base text-muted-foreground',
    socialButtonsBlockButtonText: 'font-semibold text-foreground',
    formFieldLabel: 'font-semibold text-foreground',
    footerActionLink: 'font-semibold text-primary underline',
    footerActionText: 'text-muted-foreground',
    dividerText: 'text-muted-foreground',
    identityPreviewEditButton: 'text-primary',
    formFieldSuccessText: 'text-foreground',
    alertText: 'text-foreground',
    logoBox: 'h-16 justify-center',
    logoImage: 'h-16 w-16',
    socialButtonsBlockButton: 'min-h-11 rounded-full border border-input bg-card hover:bg-muted',
    formButtonPrimary: 'min-h-11 rounded-full bg-primary text-base font-semibold text-primary-foreground',
    formFieldInput: 'min-h-11 rounded-xl border border-input bg-card text-foreground',
    footerAction: 'justify-center',
    dividerLine: 'bg-border',
    alert: 'rounded-xl border-0 bg-peach',
    otpCodeFieldInput: 'border border-input bg-card text-foreground',
    formFieldRow: 'gap-4',
    main: 'gap-6',
  },
};

function AuthTable({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center bg-lilac bg-cover bg-center px-4 py-12"
      style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/yarn-table.jpg)` }}
    >
      {children}
    </div>
  );
}

function SignInPage() {
  usePageTitle('Sign in');
  return (
    <AuthTable>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthTable>
  );
}

function SignUpPage() {
  usePageTitle('Create an account');
  return (
    <AuthTable>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthTable>
  );
}

// Clears cached data whenever the signed-in user changes.
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      signInFallbackRedirectUrl={`${basePath}/studio`}
      signUpFallbackRedirectUrl={`${basePath}/studio`}
      localization={{
        signIn: {
          start: {
            title: 'Welcome back',
            subtitle: `Sign in to look after ${SHOP_NAME}`,
          },
        },
        signUp: {
          start: {
            title: 'Create your account',
            subtitle: 'For the grown-up who manages the shop',
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <BasketProvider>
            <Layout>
              <RoutedErrorBoundary>
                <Switch>
                  <Route path="/" component={Home} />
                  <Route path="/item/:id" component={ItemPage} />
                  <Route path="/basket" component={BasketPage} />
                  <Route path="/studio" component={StudioPage} />
                  <Route path="/sign-in/*?" component={SignInPage} />
                  <Route path="/sign-up/*?" component={SignUpPage} />
                  <Route component={NotFound} />
                </Switch>
              </RoutedErrorBoundary>
            </Layout>
            <ScrollManager />
            <Toaster />
          </BasketProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
