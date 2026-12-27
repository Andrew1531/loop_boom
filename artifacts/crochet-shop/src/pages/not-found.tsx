import { Link } from 'wouter';
import { ChainOnHook } from '@/components/art';
import { Notice } from '@/components/layout';
import { usePageTitle } from '@/lib/shop';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <Notice
      as="h1"
      title="We dropped a stitch."
      art={<ChainOnHook className="w-full max-w-md" />}
      action={
        <Link href="/" className="btn btn-berry" data-testid="link-not-found-home">
          Back to the shop
        </Link>
      }
    >
      <p>There is no page at this address.</p>
    </Notice>
  );
}
