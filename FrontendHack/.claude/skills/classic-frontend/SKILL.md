---
name: classic-frontend
description: Design and animation house rules for building or changing any frontend UI in this repo (React/Vite pages, components, styling, animations). Use whenever creating pages, components, themes, or motion. Enforces a classic, timeless look with peaceful, colour-filled backgrounds and subtle, accessible animation. Layer on top of the frontend-design skill when it is installed; these rules win on palette, backgrounds and motion limits.
---

# Classic frontend: design and motion rules

The aesthetic direction is **refined classic, editorial healthcare**. It should feel calm, trustworthy and timeless, never trendy or flashy.

## Tools (use these, don't swap them out)
- React 18 + Vite + TypeScript.
- Tailwind CSS 3. Colour tokens live only in `tailwind.config.js`, so never scatter hex values through components.
- `framer-motion` for every animation: `AnimatePresence`, variants, `layoutId`, and `MotionConfig reducedMotion="user"`.
- `lucide-react` icons with a thin stroke (`strokeWidth={1.5}`). Never use emoji as icons.
- Google Fonts: **Playfair Display** for headings, **Source Sans 3** for body.
- TanStack Query for data. Loading states use a skeleton shimmer, never a bare spinner.

## Colour: classic and timeless
| Token | Hex | Use |
|---|---|---|
| `navy` (primary) | `#1F2A44` | headings, primary buttons, navbar |
| `forest` | `#2F4A3A` | secondary actions, success |
| `gold` (accent) | `#B08D57` | accents, dividers, active tab underline, focus ring |
| `burgundy` | `#7A2E3A` | destructive actions, errors |
| `ink` | `#2B2B2B` | body text |
| `line` | `#E4DFD3` | 1px borders, dividers |

No neon, no saturated gradients, no glassmorphism, and no pure `#000` / `#fff`.

## Backgrounds: peaceful and always filled
- **Never leave a page on plain white.** The page base is filled ivory `#FAF7F0` (`bg-ivory`).
- Alternate sections with soft, calm fills:
  - sage mist `#EEF2EC` (`bg-sage`)
  - powder blue `#EDF2F7` (`bg-mist`)
  - warm sand `#F5EFE4` (`bg-sand`)
- Hero areas may use a very soft two-stop gradient between two of these fills, optionally with a faint fine-line or paper-grain pattern at ≤ 4% opacity.
- Cards sit on the fill as `#FFFDF8` (`bg-paper`) with a 1px `line` border, `rounded-lg` and `shadow-sm`.
- Keep backgrounds calm: no busy imagery or animated backgrounds behind text.

## Layout
- Centred container (`max-w-6xl`, `px-4 sm:px-6`), generous whitespace (`py-12`–`py-16` sections), mobile-first.
- Small-caps gold section labels (`text-xs tracking-[0.2em] uppercase text-gold`), thin gold dividers, and a refined footer.

## Motion: subtle, purposeful, accessible
- Durations of 150–400 ms with the ease-out curve `[0.22, 1, 0.36, 1]`. Nothing loops except the skeleton shimmer.
- Page change: fade + 12px slide-up (`AnimatePresence mode="wait"`).
- Lists: stagger children by 40–60 ms.
- Cards: hover lift of `y: -3` plus a deeper shadow.
- Buttons: colour transition plus `whileTap={{ scale: 0.97 }}`.
- Selection (chips): scale pulse plus a colour fill.
- Tabs: shared `layoutId` underline.
- Modals and dialogs: fade + scale from 0.96.
- Success: an SVG checkmark drawn with `pathLength`.
- Numbers: count-up on stat cards.
- Map markers: a small drop and one bounce.
- **Always respect `prefers-reduced-motion`:** wrap the app in `MotionConfig reducedMotion="user"`, and disable the shimmer and bounce in a CSS media query.
- Reusable wrappers live in `src/components/motion`. Build animations from those, not ad hoc.

## Accessibility checklist
- A visible focus ring on every interactive element (`focus-visible:ring-2 ring-gold ring-offset-2 ring-offset-ivory`).
- Every icon-only button has an `aria-label`. Dialogs move focus inside, trap Tab and close on Esc.
- Text contrast ≥ 4.5:1 against every background fill above.

## Before finishing any UI change
1. The background is filled (no plain-white page).
2. Colours come from the tokens.
3. Motion is ≤ 400 ms and works with reduced motion.
4. Keyboard navigation works and focus is visible.
