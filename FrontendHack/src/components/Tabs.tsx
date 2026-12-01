import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE } from './motion';

export interface TabItem<K extends string> {
  key: K;
  label: string;
  count?: number;
}

/**
 * Tab list with an underline that slides between tabs. Arrow keys move selection.
 *
 * The underline is ONE element whose position is measured from the active tab. Do not switch it
 * back to framer-motion's shared `layoutId`: a layoutId element inside the page stalls the
 * route-level `AnimatePresence mode="wait"` exit, so after changing tabs the URL changed on the
 * next navigation (e.g. "Rate this visit") but the old page stayed on screen.
 */
export function Tabs<K extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: TabItem<K>[];
  active: K;
  onChange: (key: K) => void;
  label: string;
}) {
  const group = useId();
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ x: number; width: number } | null>(null);

  const measure = () => {
    const el = document.getElementById(`${group}-${active}`);
    if (el) setBar({ x: el.offsetLeft, width: el.offsetWidth });
  };

  // Re-measure when the active tab or the tab contents (labels, counts) change, and on resize.
  useLayoutEffect(measure, [active, tabs.map((t) => `${t.key}:${t.label}:${t.count ?? ''}`).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (listRef.current) ro.observe(listRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.key === active);
    let next = i;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else return;
    e.preventDefault();
    onChange(tabs[next].key);
    document.getElementById(`${group}-${tabs[next].key}`)?.focus();
  };

  return (
    <div ref={listRef} role="tablist" aria-label={label} onKeyDown={onKeyDown} className="relative flex gap-6 border-b border-line">
      {tabs.map((t) => {
        const selected = t.key === active;
        return (
          <button
            key={t.key}
            id={`${group}-${t.key}`}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.key)}
            className={`-mb-px pb-3 pt-1 font-medium transition-colors duration-200 ${
              selected ? 'text-navy' : 'text-ink-muted hover:text-navy'
            }`}
          >
            {t.label}
            {t.count != null && (
              <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-xs text-ink-soft">{t.count}</span>
            )}
          </button>
        );
      })}
      {bar && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -bottom-px left-0 h-0.5 bg-gold"
          initial={false}
          animate={{ x: bar.x, width: bar.width }}
          transition={reduce ? { duration: 0 } : { duration: 0.3, ease: EASE }}
        />
      )}
    </div>
  );
}
