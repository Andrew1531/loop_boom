import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY } from '@/lib/shop';

export function Quantity({
  value,
  onChange,
  label,
  id,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  id: number;
}) {
  const button = 'grid size-12 place-items-center rounded-full hover:bg-lilac disabled:opacity-35';
  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex items-center rounded-full border-[1.5px] border-input bg-card">
      <button
        type="button"
        className={button}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label="One fewer"
        data-testid={`button-fewer-${id}`}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite" data-testid={`text-quantity-${id}`}>
        {value}
      </span>
      <button
        type="button"
        className={button}
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
        aria-label="One more"
        data-testid={`button-more-${id}`}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
