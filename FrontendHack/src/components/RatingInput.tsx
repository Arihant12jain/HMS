import { useRef, type KeyboardEvent } from 'react';
import { Star } from 'lucide-react';

const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Accessible 1-5 star radio group. Arrow keys move and select; Home/End jump to the ends. */
export function RatingInput({
  value,
  onChange,
  label = 'Your rating',
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  label?: string;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (n: number) => {
    const next = Math.min(5, Math.max(1, n));
    onChange(next);
    refs.current[next - 1]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const cur = value || 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') move(cur + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') move(Math.max(1, cur - 1));
    else if (e.key === 'Home') move(1);
    else if (e.key === 'End') move(5);
    else return;
    e.preventDefault();
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="radiogroup" aria-label={label} className="flex items-center gap-1" onKeyDown={onKey}>
        {[1, 2, 3, 4, 5].map((n) => {
          const checked = value === n;
          return (
            <button
              key={n}
              ref={(el) => {
                refs.current[n - 1] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={`${n} ${n === 1 ? 'star' : 'stars'}, ${WORDS[n]}`}
              tabIndex={checked || (!value && n === 1) ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(n)}
              className="rounded p-0.5 transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-55 motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              <Star className={n <= value ? 'fill-gold text-gold' : 'text-line-strong'} width={30} height={30} strokeWidth={1.5} aria-hidden />
            </button>
          );
        })}
      </div>
      <span className="text-sm text-ink-soft" aria-live="polite">
        {value ? WORDS[value] : 'Select a rating'}
      </span>
    </div>
  );
}
