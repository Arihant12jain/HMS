import { useEffect, useRef, type ReactNode } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from 'framer-motion';

/** Shared easing/duration so every animation feels like part of one system (150–400 ms, ease-out). */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const DUR = { fast: 0.15, base: 0.25, slow: 0.4 };

// ---------------------------------------------------------------------------
// Page transition: gentle fade + slide-up. Used inside <AnimatePresence mode="wait">.
// ---------------------------------------------------------------------------
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE } }}
      exit={{ opacity: 0, y: -6, transition: { duration: DUR.fast, ease: EASE } }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Stagger: parent orchestrates, children fade up one after another.
// ---------------------------------------------------------------------------
const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.base + 0.05, ease: EASE } },
};

export function StaggerList({ children, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={listVariants} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={itemVariants} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Hover lift for cards: small translateY + deeper shadow.
// ---------------------------------------------------------------------------
export function HoverLift({ children, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: DUR.base, ease: EASE }}
      className={`transition-shadow duration-200 hover:shadow-lift ${className ?? ''}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Fade + scale in (modals, popovers, dialogs).
// ---------------------------------------------------------------------------
export function FadeScale({ children, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: DUR.base, ease: EASE } }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: DUR.fast, ease: EASE } }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Simple fade-up on mount, with an optional delay (hero headline, search bar). */
export function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE, delay } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Animated checkmark: a circle and a tick drawn with pathLength.
// ---------------------------------------------------------------------------
// The cast works around framer-motion's typings, which reject a numeric `pathLength`
// in Variants even though it is the documented way to draw an SVG path.
const circleVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: { pathLength: 1, opacity: 1, transition: { duration: 0.4, ease: EASE } },
} as unknown as Variants;
const tickVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: { pathLength: 1, opacity: 1, transition: { duration: 0.35, ease: EASE, delay: 0.3 } },
} as unknown as Variants;

export function AnimatedCheck({ size = 72 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 52 52"
      fill="none"
      role="img"
      aria-label="Success"
      initial="hidden"
      animate="show"
    >
      <motion.circle
        cx="26"
        cy="26"
        r="23"
        stroke="#2F4A3A"
        strokeWidth="2.5"
        variants={circleVariants}
      />
      <motion.path
        d="M15 27.5l7.5 7.5L37.5 19"
        stroke="#B08D57"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={tickVariants}
      />
    </motion.svg>
  );
}

// ---------------------------------------------------------------------------
// Count-up number for stat cards. Renders the final value immediately under reduced motion.
// ---------------------------------------------------------------------------
export function CountUp({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toString());

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    if (!inView) return;
    const controls = animate(mv, value, { duration: 0.9, ease: EASE });
    return () => controls.stop();
  }, [value, inView, reduce, mv]);

  return (
    <motion.span ref={ref} className={className} aria-label={String(value)}>
      {rounded}
    </motion.span>
  );
}
