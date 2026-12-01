import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Link, type LinkProps } from 'react-router-dom';

// ---------------------------------------------------------------------------
// Button: soft colour transition + press scale
// ---------------------------------------------------------------------------
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-navy text-ivory hover:bg-navy-light border border-navy',
  secondary: 'bg-paper text-navy border border-line-strong hover:border-gold hover:bg-sand',
  ghost: 'bg-transparent text-navy border border-transparent hover:bg-sand',
  danger: 'bg-burgundy text-ivory hover:bg-burgundy-light border border-burgundy',
  gold: 'bg-gold text-navy-dark hover:bg-gold-light border border-gold',
};
const SIZES = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2.5 text-[0.95rem]', lg: 'px-6 py-3 text-base' };

// `style` is omitted because CSSProperties isn't assignable to framer-motion's MotionStyle.
interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  variant?: Variant;
  size?: keyof typeof SIZES;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, disabled, className = '', children, type = 'button', ...rest },
  ref,
) {
  const isDisabled = disabled || loading;
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </motion.button>
  );
});

/** A router Link that looks like a Button. */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: LinkProps & { variant?: Variant; size?: keyof typeof SIZES }) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-200 active:scale-[0.97] ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------
// Form field
// ---------------------------------------------------------------------------
interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, id, className = '', ...rest },
  ref,
) {
  const inputId = id ?? `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const descId = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-navy">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error || undefined}
        aria-describedby={descId}
        className={`input ${error ? 'border-burgundy' : ''}`}
        {...rest}
      />
      {error ? (
        <p id={descId} role="alert" className="mt-1 text-sm text-burgundy">
          {error}
        </p>
      ) : hint ? (
        <p id={descId} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------
export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="section-label">{children}</p>;
}

export function Divider({ className = '' }: { className?: string }) {
  return <div className={`divider-gold ${className}`} role="presentation" />;
}

export function Avatar({ src, name, size = 36 }: { src?: string | null; name?: string | null; size?: number }) {
  const initials = (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return src ? (
    <img
      src={src}
      alt={name ? `${name}'s avatar` : 'Avatar'}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className="rounded-full border border-line bg-sand object-cover"
      style={{ width: size, height: size }}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
      }}
    />
  ) : (
    <span
      className="inline-flex items-center justify-center rounded-full border border-line bg-sand font-serif text-navy"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials || '?'}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card flex items-center gap-4 p-5">
          <Skeleton className="h-12 w-12 !rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="hidden h-9 w-24 sm:block" />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 rounded-full border border-line bg-sand p-4 text-gold-dark">{icon}</div>
      <h3 className="text-xl">{title}</h3>
      {children && <p className="mt-2 max-w-md text-ink-soft">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-center border-burgundy/30 px-6 py-10 text-center">
      <p className="font-serif text-lg text-burgundy">We hit a snag</p>
      <p className="mt-1 text-ink-soft">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Page shell: centred content with a max width and generous vertical space. */
export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-content px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function PageHeader({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <SectionLabel>{label}</SectionLabel>
      <h1 className="mt-2 text-3xl sm:text-4xl">{title}</h1>
      <Divider className="my-4" />
      {children && <p className="max-w-2xl text-ink-soft">{children}</p>}
    </header>
  );
}
