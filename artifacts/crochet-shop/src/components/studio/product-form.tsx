import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetProductQueryKey,
  getListProductsQueryKey,
  useCreateProduct,
  useRequestUploadUrl,
  useUpdateProduct,
  type Product,
  type ProductInputCategory,
} from '@workspace/api-client-react';
import { ImagePlus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/form-field';
import { useToast } from '@/hooks/use-toast';
import { errorMessage, imageSrc } from '@/lib/shop';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

interface ItemForm {
  name: string;
  description: string;
  category: ProductInputCategory;
  price: string;
  available: boolean;
}

function toCents(price: string): number | null {
  const clean = price.trim().replace(/^\$/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

function ProductForm({ product, onDone }: { product: Product | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const requestUploadUrl = useRequestUploadUrl();
  const fileRef = useRef<HTMLInputElement>(null);
  const [imagePath, setImagePath] = useState(product?.imagePath ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ItemForm>({
    defaultValues: {
      name: product?.name ?? '',
      description: product?.description ?? '',
      category: product?.category ?? 'crochet',
      price: product ? (product.priceCents / 100).toFixed(2) : '',
      available: product?.available ?? true,
    },
  });

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const saving = createProduct.isPending || updateProduct.isPending;
  const saveError = createProduct.error ?? updateProduct.error;
  const shown = preview ?? (imagePath ? imageSrc(imagePath) : null);

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError(null);
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError('Please choose a JPEG, PNG, WebP or GIF photo.');
      return;
    }
    if (file.size === 0 || file.size > MAX_PHOTO_BYTES) {
      setPhotoError('That photo is too big. The limit is 8 MB.');
      return;
    }
    setUploading(true);
    try {
      const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
        data: { name: file.name, size: file.size, contentType: file.type },
      });
      const response = await fetch(uploadURL, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!response.ok) throw new Error('Upload failed');
      setImagePath(objectPath);
      setPreview(URL.createObjectURL(file));
    } catch (error) {
      setPhotoError(errorMessage(error, 'The photo did not upload. Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  const submit = (form: ItemForm) => {
    const priceCents = toCents(form.price);
    if (priceCents === null || uploading || saving) return;
    const data = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      priceCents,
      imagePath,
      available: form.available,
    };
    const onSuccess = (saved: Product) => {
      queryClient.setQueryData(getGetProductQueryKey(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      toast({ title: product ? 'Changes saved' : 'Added to the shop', description: saved.name });
      onDone();
    };
    if (product) updateProduct.mutate({ id: product.id, data }, { onSuccess });
    else createProduct.mutate({ data }, { onSuccess });
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      <div>
        <p className="mb-1.5 font-semibold">Photo</p>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="grid size-36 shrink-0 place-items-center overflow-hidden rounded-3xl border-2 border-dashed border-input bg-lilac"
            aria-label={shown ? 'Change photo' : 'Choose a photo'}
            data-testid="button-choose-photo"
          >
            {shown ? (
              <img src={shown} alt="" className={`size-full object-cover ${uploading ? 'opacity-50' : ''}`} />
            ) : (
              <ImagePlus className={`size-8 ${uploading ? 'skeleton' : ''}`} aria-hidden="true" />
            )}
          </button>
          <div className="min-w-0 flex-1 basis-40 text-sm">
            <p role="status">{uploading ? 'Uploading the photo' : 'JPEG, PNG, WebP or GIF, up to 8 MB.'}</p>
            <p className="mt-1 text-muted-foreground">
              Photograph only the item. Leave out faces, names and anything that shows where you live.
            </p>
            {imagePath && !uploading && (
              <button
                type="button"
                className="text-link min-h-11"
                onClick={() => {
                  setImagePath(null);
                  setPreview(null);
                }}
                data-testid="button-remove-photo"
              >
                Remove photo
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            onChange={(event) => void choosePhoto(event)}
            className="hidden"
            data-testid="input-photo"
          />
        </div>
        {photoError && (
          <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{photoError}</p>
        )}
      </div>

      <FormField id="item-name" label="Name" error={errors.name?.message}>
        <input
          id="item-name"
          className="field"
          maxLength={80}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'item-name-help' : undefined}
          data-testid="input-item-name"
          {...register('name', { validate: (value) => value.trim() !== '' || 'Give it a name.' })}
        />
      </FormField>

      <FormField id="item-description" label="Description" hint="What is it, how big is it, what is it made of?">
        <textarea
          id="item-description"
          rows={4}
          maxLength={1000}
          className="field resize-y"
          aria-describedby="item-description-help"
          data-testid="input-item-description"
          {...register('description')}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="item-category" label="Where it goes">
          <select id="item-category" className="field" data-testid="select-item-category" {...register('category')}>
            <option value="crochet">Dolls and figures</option>
            <option value="other">Other crafts</option>
          </select>
        </FormField>
        <FormField id="item-price" label="Price in dollars" error={errors.price?.message}>
          <input
            id="item-price"
            inputMode="decimal"
            className="field tabular-nums"
            aria-invalid={!!errors.price}
            aria-describedby={errors.price ? 'item-price-help' : undefined}
            data-testid="input-item-price"
            {...register('price', {
              validate: (value) => {
                const cents = toCents(value);
                if (cents === null) return 'Use a number with up to two decimals.';
                if (cents < 1) return 'The price must be more than zero.';
                return cents <= 1_000_000 || 'The most an item can cost is $10,000.';
              },
            })}
          />
        </FormField>
      </div>

      <Controller
        control={control}
        name="available"
        render={({ field }) => (
          <div className="flex min-h-11 items-center gap-3">
            <Switch
              id="item-available"
              checked={field.value}
              onCheckedChange={field.onChange}
              data-testid="switch-item-available"
            />
            <label htmlFor="item-available" className="font-semibold">
              {field.value ? 'Available to request' : 'Marked as sold'}
            </label>
          </div>
        )}
      />

      {saveError && (
        <p role="alert" className="rounded-2xl bg-peach px-5 py-3 font-semibold">
          {errorMessage(saveError, 'This was not saved. Please try again.')}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-berry" disabled={saving || uploading} data-testid="button-save-item">
          {saving ? 'Saving' : product ? 'Save changes' : 'Add to the shop'}
        </button>
        <button type="button" className="btn btn-lilac" onClick={onDone} data-testid="button-cancel-item">
          Cancel
        </button>
      </div>
    </form>
  );
}

export function ProductDialog({
  open,
  product,
  onClose,
}: {
  open: boolean;
  product: Product | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-xl rounded-[2rem] bg-card p-6 sm:rounded-[2rem] sm:p-9">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-3xl font-normal">
            {product ? 'Edit item' : 'Add an item'}
          </DialogTitle>
          <DialogDescription>Everything here is shown in the shop.</DialogDescription>
        </DialogHeader>
        <ProductForm key={product?.id ?? 'new'} product={product} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}
