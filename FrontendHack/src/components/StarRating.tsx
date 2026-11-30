import { Star } from 'lucide-react';

/** Read-only star display. Fractions are drawn as partial fills, so 4.5 shows four and a half stars. */
export function StarRating({ value, size = 16, className = '' }: { value: number; size?: number; className?: string }) {
  const v = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));
  const label = `${Number.isInteger(v) ? v : v.toFixed(1)} out of 5 stars`;
  return (
    <span role="img" aria-label={label} className={`inline-flex items-center gap-0.5 ${className}`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.min(1, Math.max(0, v - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }} aria-hidden>
            <Star className="absolute inset-0 text-line-strong" width={size} height={size} strokeWidth={1.5} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="fill-gold text-gold" width={size} height={size} strokeWidth={1.5} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
