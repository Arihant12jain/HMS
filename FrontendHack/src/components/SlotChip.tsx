import { motion } from 'framer-motion';
import { formatTime } from '../lib/datetime';
import { StaggerItem } from './motion';
import type { Slot } from '../types';

/** A selectable time slot. Selecting scales the chip and fills it with colour. */
export function SlotChip({ slot, selected, onSelect }: { slot: Slot; selected: boolean; onSelect: () => void }) {
  return (
    <StaggerItem>
      <motion.button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        animate={{ scale: selected ? 1.06 : 1 }}
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className={`w-full rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 ${
          selected
            ? 'border-navy bg-navy text-ivory shadow-card'
            : 'border-line-strong bg-paper text-navy hover:border-gold hover:bg-sand'
        }`}
      >
        {formatTime(slot.startTime)}
      </motion.button>
    </StaggerItem>
  );
}
