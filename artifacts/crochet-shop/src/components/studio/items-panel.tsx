import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetProductQueryKey,
  getListProductsQueryKey,
  useDeleteProduct,
  useListProducts,
  useUpdateProduct,
  type Product,
} from '@workspace/api-client-react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { ChainOnHook } from '@/components/art';
import { Notice } from '@/components/layout';
import { ProductPhoto } from '@/components/product';
import { ProductDialog } from '@/components/studio/product-form';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, formatMoney } from '@/lib/shop';

export function ItemsPanel() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: products, isLoading, isError, refetch } = useListProducts();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const [editor, setEditor] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });
  const [doomed, setDoomed] = useState<Product | null>(null);

  const openNew = () => setEditor({ open: true, product: null });

  const setAvailable = (product: Product, available: boolean) =>
    updateProduct.mutate(
      { id: product.id, data: { available } },
      {
        onSuccess: (saved) => {
          queryClient.setQueryData<Product[]>(getListProductsQueryKey(), (old) =>
            old?.map((item) => (item.id === saved.id ? saved : item)),
          );
          queryClient.setQueryData(getGetProductQueryKey(saved.id), saved);
        },
        onError: (error) =>
          toast({
            variant: 'destructive',
            title: 'That did not change',
            description: errorMessage(error, 'Please try again.'),
          }),
      },
    );

  const confirmDelete = () => {
    if (!doomed) return;
    deleteProduct.mutate(
      { id: doomed.id },
      {
        onSuccess: () => {
          queryClient.removeQueries({ queryKey: getGetProductQueryKey(doomed.id) });
          void queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          toast({ title: 'Item deleted', description: doomed.name });
          setDoomed(null);
        },
      },
    );
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl">Items in the shop</h2>
        <button type="button" className="btn btn-berry" onClick={openNew} data-testid="button-new-item">
          <Plus className="size-5" aria-hidden="true" />
          Add an item
        </button>
      </div>

      {isLoading && (
        <div role="status" aria-label="Loading items" className="skeleton space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-3xl bg-lilac" />)}
        </div>
      )}
      {isError && !products && (
        <Notice
          title="The items did not load."
          action={<button type="button" className="btn btn-berry" onClick={() => void refetch()} data-testid="button-retry-items">Try again</button>}
        >
          <p>Check your connection, then try once more.</p>
        </Notice>
      )}
      {products?.length === 0 && (
        <Notice title="The shelf is ready." art={<ChainOnHook className="w-full max-w-sm" />}>
          <p>Add the first item with a photo, a name and a price. It appears in the shop as soon as you save.</p>
        </Notice>
      )}
      {products && products.length > 0 && (
        <ul className="overflow-hidden rounded-[2rem] bg-card">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b-2 border-dashed border-border p-4 last:border-0 sm:p-5"
              data-testid={`row-item-${product.id}`}
            >
              <ProductPhoto imagePath={product.imagePath} name={product.name} id={product.id} className="size-20 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1 basis-44">
                <h3 className="break-words font-display text-xl leading-tight">{product.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {product.category === 'crochet' ? 'Dolls and figures' : 'Other crafts'}
                </p>
                <p className="font-semibold tabular-nums">{formatMoney(product.priceCents)}</p>
              </div>
              <div className="flex min-h-11 w-32 items-center gap-2.5">
                <Switch
                  id={`available-${product.id}`}
                  checked={product.available}
                  disabled={updateProduct.isPending && updateProduct.variables?.id === product.id}
                  onCheckedChange={(checked) => setAvailable(product, checked)}
                  data-testid={`switch-available-${product.id}`}
                />
                <label htmlFor={`available-${product.id}`} className="font-semibold">
                  {product.available ? 'Available' : 'Sold'}
                  <span className="sr-only">: {product.name}</span>
                </label>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="grid size-11 place-items-center rounded-full hover:bg-lilac"
                  aria-label={`Edit ${product.name}`}
                  onClick={() => setEditor({ open: true, product })}
                  data-testid={`button-edit-${product.id}`}
                >
                  <Pencil className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="grid size-11 place-items-center rounded-full text-destructive hover:bg-peach"
                  aria-label={`Delete ${product.name}`}
                  onClick={() => {
                    deleteProduct.reset();
                    setDoomed(product);
                  }}
                  data-testid={`button-delete-${product.id}`}
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProductDialog
        open={editor.open}
        product={editor.product}
        onClose={() => setEditor((current) => ({ ...current, open: false }))}
      />

      <AlertDialog open={doomed !== null} onOpenChange={(open) => !open && setDoomed(null)}>
        <AlertDialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-[2rem] bg-card p-7 sm:rounded-[2rem]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle className="break-words font-display text-3xl font-normal">
              Delete {doomed?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              This takes it out of the shop for good. If it was sold, you can mark it as sold instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteProduct.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorMessage(deleteProduct.error, 'It was not deleted. Please try again.')}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-lilac" onClick={() => setDoomed(null)} data-testid="button-keep-item">
              Keep it
            </button>
            <button type="button" className="btn btn-danger" disabled={deleteProduct.isPending} onClick={confirmDelete} data-testid="button-confirm-delete">
              {deleteProduct.isPending ? 'Deleting' : 'Delete item'}
            </button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
