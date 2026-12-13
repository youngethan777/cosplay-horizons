# Cosplay Horizons site icons: live site vs prototype

Recorded Dec 13, 2026, at Ethan's request. The two icons are DIFFERENT and that is intentional for now.

**Decision on record (Dec 13, 2026): Ethan is keeping the live site icon as is. The prototype icon is different. Neither icon is to be changed, swapped, or unified without his explicit decision. He has not decided whether the live site icon stays permanently.**

## Live site icon

- What it looks like: a rounded-corner square (corner radius 26 on a 120x120 viewBox) filled with a vertical sky gradient, light sky blue #38bdf8 at the top to teal #0891b2 at the bottom. A plain white circle (the sun) sits upper-center (cx 60, cy 46, r 17). Below it, three curved horizon arcs sweep across the square: dark green #047857 (stroke width 7), emerald #059669 (stroke width 7), and a thinner white arc at 85% opacity near the bottom (stroke width 5). No letters or glyphs inside the mark.
- Source: `public/logo.svg` in this repo (a discrete asset file).
- Preserved copy: `badge-reference/live-site-icon.svg` (byte-for-byte copy of `public/logo.svg`, saved Dec 13, 2026).
- Where it appears:
  - Browser favicon: `src/app/layout.tsx` metadata sets `icons: { icon: '/logo.svg' }`.
  - Site header: `src/components/Logo.tsx` renders `/logo.svg` at 64x64 beside the wordmark "Cosplay" (default color) + "Horizons" (emerald), in the Baloo 2 bubble font loaded in `layout.tsx`. The header shows the mark on every page through the root layout.
- Exact source (public/logo.svg):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Cosplay Horizons logo">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#38bdf8"/>
      <stop offset="1" stop-color="#0891b2"/>
    </linearGradient>
  </defs>
  <rect width="120" height="120" rx="26" fill="url(#sky)"/>
  <circle cx="60" cy="46" r="17" fill="#ffffff"/>
  <path d="M14 78 Q60 58 106 78" fill="none" stroke="#047857" stroke-width="7" stroke-linecap="round"/>
  <path d="M22 92 Q60 76 98 92" fill="none" stroke="#059669" stroke-width="7" stroke-linecap="round"/>
  <path d="M32 104 Q60 92 88 104" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
</svg>
```

## Prototype icon (Muse artifact `cosplay-database-prototype`)

- What it looks like: a circular disc, not a square. The disc is a very pale wash: a vertical gradient from sky blue #38bdf8 (top) to emerald #059669 (bottom) rendered at 0.18 opacity. Inside it, a solid amber/orange sun (fill #f59e0b, r 9) sits centered horizontally and slightly below the disc center, crossed by two smooth wavy horizon lines with round caps (stroke width 3): the upper wave is emerald #059669 at about y 30, the lower wave is darker sky blue #0284c7 at about y 36. No letters or glyphs inside the mark.
- Source: inline SVG, not an asset file. It is the `Logo` component in `client/src/App.tsx` of the prototype (around lines 105-122), viewBox 0 0 48 48, role img, aria-label "Cosplay Horizons logo, sun over horizon". Verified by artifact inspection on Dec 13, 2026, from both the source and rendered screenshots, which agree. The key values from that source, transcribed from the inspection:

```svg
<svg viewBox="0 0 48 48" role="img" aria-label="Cosplay Horizons logo, sun over horizon">
  <defs>
    <linearGradient id="ch-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#38bdf8"/>
      <stop offset="1" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <circle cx="24" cy="24" r="22" fill="url(#ch-sky)" opacity="0.18"/>
  <circle cx="24" cy="26" r="9" fill="#f59e0b"/>
  <path d="M4 30 Q16 24 24 30 T44 30" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round"/>
  <path d="M6 36 Q18 31 24 36 T42 36" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>
</svg>
```

- Where it appears: once only. Centered in the page header at 76px, directly ABOVE the wordmark (not beside it), above the sticky nav pill. The wordmark below it is an H1 in Baloo 2 "bubble-title" (weight 800): "Cosplay" in sky blue #0284c7 and "Horizons" in emerald #059669 (light mode values). The mark does not appear in the nav (text buttons only) or the footer (site name as plain text only).
- Favicon: none. The prototype's `client/index.html` sets an empty inline icon (`<link rel="icon" href="data:," />`), so there is no favicon version of the prototype mark.

## Side by side

| | Live site | Prototype |
| --- | --- | --- |
| Shape | Rounded square | Circle |
| Background | Solid sky gradient, #38bdf8 to #0891b2, full opacity | Pale gradient wash, #38bdf8 to #059669, 0.18 opacity |
| Sun | White circle, upper-center | Amber #f59e0b circle, just below center |
| Horizon lines | Three curved arcs: #047857, #059669, white | Two wavy lines: #059669, #0284c7 |
| Form | Asset file `public/logo.svg` | Inline SVG in `client/src/App.tsx` |
| Header placement | 64px, beside the wordmark | 76px, centered above the wordmark |
| Favicon | Yes, the same logo.svg | None (empty data: icon) |

Both marks are sun-over-horizon designs, but they are different artwork. Do not unify them without Ethan's explicit decision.
