import { useId } from 'react';

/**
 * Badge icons for Cosplay Horizons (V2).
 *
 * One original medallion design for the whole set: a round medallion
 * in the site palette (sky blue into emerald) with a small horizon arc
 * at the bottom, matching the sun over horizon logo. What changes per
 * badge is the mark in the middle:
 *   count tiers (count-N): the tier number, 1 to 100, on a medallion
 *     that gets more special as the tiers climb (Ethan's scheme,
 *     approved Dec 13, 2026): 1, 2, 3 plain; 5 adds a star; 10 adds
 *     a star and sparks; then metal and gem finishes with gradients,
 *     facet cuts, and glitter: bronze with a soft shine (15 plain,
 *     20 with a star), silver with a soft shine (30 plain, 40 with
 *     a star), shiny gold (50 plain, 60 with a star), shiny emerald
 *     (70 plain, 80 with a star), shiny platinum in the PlayStation
 *     trophy style, ice blue and crystal (90 plain, and 100 keeps
 *     the platinum base but swaps the number for a joke mark: an
 *     empty wallet with a 100 bill flying away, Ethan's pick).
 *   variant tiers (variant-N): wardrobe and soul marks, approved
 *     Dec 13, 2026: a stack of folded clothes (2), a dresser (3),
 *     a closet (4), a blue soul flame on a black disc (5), and
 *     Eternal Incarnation (10), a ring of ten colored flames
 *     around one white flame on a black disc.
 *   theme badges (approved Dec 13, 2026): full scenes that fill
 *     the inner disc edge to edge, clipped to the disc with no
 *     inner border between the scene and the ring: a Christmas
 *     tree under a starry night, a glowing jack-o-lantern on a
 *     blue black night, a top hat on red velvet, and a sunset
 *     over the sea.
 * Locked badges render the same medallion in muted gray; the black
 * discs of the two soul badges stay dark but desaturated.
 * No game or anime art, no faces, no borrowed symbols. See BADGES.md.
 */
export default function BadgeIcon({
  badgeId,
  earned,
  size = 56,
}: {
  badgeId: string;
  earned: boolean;
  size?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `badge-grad-${uid}`;
  const discId = `badge-disc-${uid}`;
  const clipId = `badge-clip-${uid}`;
  const vg = `bv${uid}`;

  // Small four point sparkle, drawn in a 14 unit box at the origin
  // and placed with a transform. Used for glitter and accents.
  const sparkle = (cx: number, cy: number, s: number, fill: string) => (
    <path
      transform={`translate(${cx} ${cy}) scale(${s})`}
      d="M0 -7 C1 -2 2 -1 7 0 C2 1 1 2 0 7 C-1 2 -2 1 -7 0 C-2 -1 -1 -2 0 -7 Z"
      fill={fill}
    />
  );

  // Count tier styling, Ethan's scheme (approved Dec 13, 2026).
  // fill: the inner disc finish. decor: extra marks on the number.
  type TierStyle = {
    fill: 'plain' | 'bronze' | 'silver' | 'gold' | 'emerald' | 'platinum';
    decor: 'none' | 'star' | 'star-sparks' | 'sparks' | 'wallet';
  };
  const COUNT_TIERS: Record<number, TierStyle> = {
    1: { fill: 'plain', decor: 'none' },
    2: { fill: 'plain', decor: 'none' },
    3: { fill: 'plain', decor: 'none' },
    5: { fill: 'plain', decor: 'star' },
    10: { fill: 'plain', decor: 'star-sparks' },
    15: { fill: 'bronze', decor: 'none' },
    20: { fill: 'bronze', decor: 'star' },
    30: { fill: 'silver', decor: 'none' },
    40: { fill: 'silver', decor: 'star' },
    50: { fill: 'gold', decor: 'none' },
    60: { fill: 'gold', decor: 'star' },
    70: { fill: 'emerald', decor: 'none' },
    80: { fill: 'emerald', decor: 'star' },
    90: { fill: 'platinum', decor: 'none' },
    100: { fill: 'platinum', decor: 'wallet' },
  };
  // Disc gradient stops per finish, light to deep, diagonal.
  const DISC_STOPS: Record<TierStyle['fill'], [string, string][]> = {
    plain: [
      ['0%', '#ffffff'],
      ['100%', '#f8fafc'],
    ],
    bronze: [
      ['0%', '#f0b27a'],
      ['55%', '#cd7f32'],
      ['100%', '#a05a2c'],
    ],
    silver: [
      ['0%', '#f3f4f6'],
      ['55%', '#c3cbd4'],
      ['100%', '#9aa5b1'],
    ],
    gold: [
      ['0%', '#fef9c3'],
      ['45%', '#fcd34d'],
      ['75%', '#f59e0b'],
      ['100%', '#b45309'],
    ],
    emerald: [
      ['0%', '#a7f3d0'],
      ['45%', '#34d399'],
      ['75%', '#059669'],
      ['100%', '#064e3b'],
    ],
    platinum: [
      ['0%', '#ffffff'],
      ['40%', '#dbeafe'],
      ['75%', '#93c5fd'],
      ['100%', '#94a3b8'],
    ],
  };
  const NUM_FILL: Record<TierStyle['fill'], string> = {
    plain: '#0e7490',
    bronze: '#fff7ed',
    silver: '#1f2937',
    gold: '#451a03',
    emerald: '#ffffff',
    platinum: '#1e3a5f',
  };
  const DECOR_FILL: Record<TierStyle['fill'], string> = {
    plain: '#f59e0b',
    bronze: '#fff7ed',
    silver: '#1f2937',
    gold: '#fffbeb',
    emerald: '#ffffff',
    platinum: '#2563eb',
  };

  const ring = earned ? `url(#${gradId})` : '#cbd5e1';
  const inner = earned ? '#ffffff' : '#f1f5f9';
  const markSoft = earned ? '#059669' : '#cbd5e1';

  let glyph: React.ReactNode = null;
  let discFill: string | null = null;
  let ringOverride: string | null = null;
  let onMetal = false;
  let onBlack = false;
  let fullScene = false;
  const countMatch = /^count-(\d+)$/.exec(badgeId);
  const variantMatch = /^variant-(\d+)$/.exec(badgeId);
  if (countMatch) {
    const n = countMatch[1];
    const style = COUNT_TIERS[Number(n)] ?? { fill: 'plain', decor: 'none' };
    onMetal = style.fill !== 'plain';
    const stops = DISC_STOPS[style.fill];
    discFill = earned ? `url(#${discId})` : null;
    // Every badge carries a medallion ring. Plain count tiers, the
    // variant badges, and the theme badges use the site ring (the
    // turquoise to emerald gradient above, gray when locked). The
    // metal and gem tiers replace the ring with their own finish,
    // the same gradient as their disc.
    if (onMetal && earned) ringOverride = `url(#${discId})`;
    const numFill = !earned ? '#94a3b8' : NUM_FILL[style.fill];
    const decorFill = !earned ? '#cbd5e1' : DECOR_FILL[style.fill];
    const star = (cx: number, cy: number, r: number, fill: string) => {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
      }
      return <polygon points={pts.join(' ')} fill={fill} />;
    };
    const spark = (cx: number, cy: number, r: number) => (
      <path
        d={`M${cx} ${cy - r} Q${cx + r * 0.22} ${cy - r * 0.22} ${cx + r} ${cy} Q${cx + r * 0.22} ${cy + r * 0.22} ${cx} ${cy} Q${cx - r * 0.22} ${cy + r * 0.22} ${cx - r} ${cy} Q${cx - r * 0.22} ${cy - r * 0.22} ${cx} ${cy - r} Z`}
        fill={decorFill}
      />
    );
    const hasStar = style.decor === 'star' || style.decor === 'star-sparks';
    const hasSparks = style.decor === 'star-sparks' || style.decor === 'sparks';
    // Finish dressing on the disc itself: facet cuts and glitter.
    // Bronze and silver get a calm shine, two soft facets and two
    // sparkles. Gold, emerald, and platinum get the full shiny gem
    // treatment, more facets and more glitter.
    const facetFill = !earned
      ? '#e2e8f0'
      : style.fill === 'bronze'
        ? '#ffedd5'
        : style.fill === 'silver'
          ? '#ffffff'
          : style.fill === 'gold'
            ? '#fffbeb'
            : style.fill === 'emerald'
              ? '#d1fae5'
              : '#eff6ff';
    const softShine = style.fill === 'bronze' || style.fill === 'silver';
    const shinyGem =
      style.fill === 'gold' || style.fill === 'emerald' || style.fill === 'platinum';
    const glitterFor = (fill: string, alt: string) =>
      !earned ? '#cbd5e1' : style.fill === 'platinum' ? alt : fill;
    const discDecor = onMetal ? (
      <g clipPath={`url(#${clipId})`}>
        <polygon points="10.5,19.5 19.5,9 22.5,18 15,24" fill={facetFill} opacity={softShine ? 0.3 : 0.35} />
        <polygon points="37.5,28.5 28.5,39 25.5,30 33,24" fill={facetFill} opacity={softShine ? 0.2 : 0.25} />
        {shinyGem && (
          <>
            <polygon points="23,6.8 25,6.8 24.2,41 22.8,41" fill={facetFill} opacity={0.18} />
            <polygon points="31,10 38,20 28,18" fill={facetFill} opacity={0.22} />
            <polygon points="10,29 17,24 18,33" fill={facetFill} opacity={0.15} />
          </>
        )}
        {softShine && (
          <>
            {sparkle(15.5, 14.5, 0.3, facetFill)}
            {sparkle(33, 33.5, 0.26, facetFill)}
          </>
        )}
        {shinyGem && (
          <>
            {sparkle(13, 13, 0.34, glitterFor('#fffbeb', '#ffffff'))}
            {sparkle(34.5, 11.5, 0.28, glitterFor('#fffbeb', '#dbeafe'))}
            {sparkle(35.5, 30.5, 0.3, glitterFor('#fffbeb', '#ffffff'))}
            {sparkle(15.5, 34, 0.24, glitterFor('#fffbeb', '#dbeafe'))}
            {sparkle(29, 36.5, 0.2, glitterFor('#fffbeb', '#ffffff'))}
          </>
        )}
      </g>
    ) : null;
    // The 100 tier swaps the number for Ethan's joke mark: an open,
    // empty wallet with a 100 bill flying away from it.
    const walletBody = earned ? '#b45309' : '#cbd5e1';
    const walletDark = earned ? '#92400e' : '#94a3b8';
    const billFill = earned ? '#059669' : '#cbd5e1';
    const billLight = earned ? '#a7f3d0' : '#f1f5f9';
    const billText = earned ? '#065f46' : '#94a3b8';
    const walletGlyph = (
      <g>
        {/* motion lines trailing the escaping bill */}
        <g
          fill="none"
          stroke={billFill}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        >
          <path d="M26.5 17.5 Q23.8 18.2 22.6 20.4" />
          <path d="M28.5 21 Q26 21.2 24.6 22.8" />
        </g>
        {/* the bill, tilted as it flies off to the upper right */}
        <g transform="rotate(-18 33.5 13.5)">
          <rect x="27.5" y="10.2" width="12" height="6.6" rx="1" fill={billFill} />
          <circle cx="33.5" cy="13.5" r="2.1" fill={billLight} />
          <text
            x="33.5"
            y="13.7"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="3.1"
            fontWeight="800"
            fill={billText}
          >
            100
          </text>
        </g>
        {/* the wallet, open and empty */}
        <rect x="12" y="22.5" width="17.5" height="11.5" rx="2.6" fill={walletBody} />
        <rect x="14" y="24.6" width="13.5" height="1.8" rx="0.9" fill={walletDark} opacity="0.65" />
        <path
          d="M12 28.2 L29.5 28.2 L29.5 31.4 Q29.5 34 26.9 34 L14.6 34 Q12 34 12 31.4 Z"
          fill={walletDark}
        />
        <rect x="23.8" y="29.6" width="5.4" height="3.4" rx="1.1" fill={walletBody} />
      </g>
    );
    glyph = (
      <g>
        <defs>
          <linearGradient id={discId} x1="0" y1="0" x2="1" y2="1">
            {stops.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
          <clipPath id={clipId}>
            <circle cx="24" cy="24" r="17.5" />
          </clipPath>
        </defs>
        {discDecor}
        {style.decor === 'wallet' ? (
          walletGlyph
        ) : (
          <>
            {hasStar && star(24, 13.5, 3.6, decorFill)}
            {hasSparks && (
              <>
                {spark(13.5, 17, 2.4)}
                {spark(34.5, 17, 2.4)}
                {spark(34.5, 30, 1.8)}
              </>
            )}
            <text
              x="24"
              y={hasStar ? 27 : 25}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={n.length > 2 ? 11 : n.length > 1 ? 14 : 17}
              fontWeight="800"
              fill={numFill}
            >
              {n}
            </text>
          </>
        )}
      </g>
    );
  } else if (variantMatch) {
    // Variant marks are drawn in a 64 unit box and scaled into the
    // medallion, the same artboard the approved pitches used.
    const n = Number(variantMatch[1]);
    const pick = (color: string, gray: string) => (earned ? color : gray);
    const shadow = 'rgba(0,0,0,0.14)';
    // One layered flame: saturated outer, lighter inner, white core.
    const flamePath =
      'M0 -7 C1.2 -3 4.5 -1 4.5 3.2 a4.5 5 0 1 1 -9 0 C-4.5 -0.8 -2 -2.6 -1.2 -5.4 C-0.6 -3.8 0 -3.4 0 -7 Z';
    const layeredFlame = (x: number, y: number, s: number, outer: string, innerFlame: string) => (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d={flamePath} fill={outer} />
        <path transform="translate(0 1.6) scale(0.58)" d={flamePath} fill={innerFlame} />
        <path transform="translate(0 3.4) scale(0.3)" d={flamePath} fill="#ffffff" opacity={0.9} />
      </g>
    );
    let content: React.ReactNode = null;
    if (n === 2) {
      // Changing it Up: a stack of three folded clothes.
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-sb`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#3b82f6', '#cbd5e1')} />
              <stop offset="100%" stopColor={pick('#1d4ed8', '#94a3b8')} />
            </linearGradient>
            <linearGradient id={`${vg}-sr`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#ef4444', '#94a3b8')} />
              <stop offset="100%" stopColor={pick('#b91c1c', '#64748b')} />
            </linearGradient>
            <linearGradient id={`${vg}-sg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#fbbf24', '#e2e8f0')} />
              <stop offset="100%" stopColor={pick('#d97706', '#94a3b8')} />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="49" rx="14" ry="2.4" fill={shadow} />
          <rect x="18.5" y="39.5" width="27" height="8" rx="2.4" fill={`url(#${vg}-sb)`} />
          <path d="M18.5 43.5 h27" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />
          <rect x="20" y="32" width="24" height="8" rx="2.4" fill={`url(#${vg}-sr)`} />
          <path d="M20 36 h24" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />
          <rect x="21.5" y="24.5" width="21" height="8" rx="2.4" fill={`url(#${vg}-sg)`} />
          <path d="M27.5 24.5 h9 l-2.4 3.4 h-4.2 Z" fill={pick('#fff7ed', '#f1f5f9')} />
          {sparkle(46, 20, 0.55, pick('#f59e0b', '#cbd5e1'))}
          {sparkle(17.5, 28, 0.4, pick('#0ea5e9', '#cbd5e1'))}
        </g>
      );
    } else if (n === 3) {
      // Variety is Cool: a wooden dresser with three drawers.
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-dw`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#b45309', '#94a3b8')} />
              <stop offset="100%" stopColor={pick('#78350f', '#64748b')} />
            </linearGradient>
            <linearGradient id={`${vg}-dd`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#d97706', '#cbd5e1')} />
              <stop offset="100%" stopColor={pick('#92400e', '#94a3b8')} />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="53" rx="14" ry="2.2" fill={shadow} />
          <rect x="20" y="49.5" width="3.5" height="3.5" fill={pick('#78350f', '#64748b')} />
          <rect x="40.5" y="49.5" width="3.5" height="3.5" fill={pick('#78350f', '#64748b')} />
          <rect x="18" y="15.5" width="28" height="34.5" rx="2.4" fill={`url(#${vg}-dw)`} />
          <rect x="16.5" y="12.8" width="31" height="4.4" rx="2.2" fill={pick('#92400e', '#94a3b8')} />
          <rect x="16.5" y="12.8" width="31" height="2" rx="1" fill="rgba(255,255,255,0.28)" />
          {[20, 29.8, 39.6].map((y) => (
            <rect
              key={y}
              x="21"
              y={y}
              width="22"
              height="8"
              rx="1.2"
              fill={`url(#${vg}-dd)`}
              stroke="rgba(0,0,0,0.18)"
            />
          ))}
          {[24, 33.8, 43.6].map((cy) => (
            <circle
              key={cy}
              cx="32"
              cy={cy}
              r="1.8"
              fill={pick('#fde68a', '#e2e8f0')}
              stroke={pick('#b45309', '#94a3b8')}
              strokeWidth="0.7"
            />
          ))}
          {sparkle(47.5, 17, 0.5, pick('#f59e0b', '#cbd5e1'))}
        </g>
      );
    } else if (n === 4) {
      // Wardrobe Power Up: a closet, one door closed, one side open
      // with shirts hanging in a warm lit interior.
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-cw`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#b45309', '#94a3b8')} />
              <stop offset="100%" stopColor={pick('#78350f', '#64748b')} />
            </linearGradient>
            <linearGradient id={`${vg}-ci`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#fef3c7', '#e2e8f0')} />
              <stop offset="100%" stopColor={pick('#fcd34d', '#cbd5e1')} />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="53" rx="14" ry="2.2" fill={shadow} />
          <rect x="16.5" y="11" width="31" height="41" rx="2.4" fill={`url(#${vg}-cw)`} />
          <rect x="19" y="13.5" width="12" height="36" rx="1" fill={pick('#92400e', '#94a3b8')} />
          <rect x="21" y="16" width="8" height="13" rx="1" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.4" />
          <rect x="21" y="32" width="8" height="13" rx="1" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.4" />
          <rect x="33" y="13.5" width="12" height="36" fill={`url(#${vg}-ci)`} />
          <rect x="34" y="17.5" width="10" height="2" fill={pick('#78716c', '#94a3b8')} />
          <path d="M36 19.5 l2.6 3.2 v7 h-5.2 v-7 Z" fill={pick('#2563eb', '#94a3b8')} />
          <path d="M41.5 19.5 l2.6 3.2 v7 h-5.2 v-7 Z" fill={pick('#dc2626', '#64748b')} />
          <path d="M39 19.5 l2.4 3 v6 h-4.8 v-6 Z" fill={pick('#059669', '#cbd5e1')} />
          <circle cx="29" cy="31.5" r="1.6" fill={pick('#fde68a', '#e2e8f0')} stroke={pick('#b45309', '#94a3b8')} strokeWidth="0.6" />
          {sparkle(47, 15.5, 0.5, pick('#f59e0b', '#cbd5e1'))}
        </g>
      );
    } else if (n === 5) {
      // Embodiment of the Soul: a blue soul flame on a black disc.
      // The flame artwork is scaled up about the artboard center so
      // it fills the disc like the other variant marks do (Ethan
      // directed size correction, Dec 13, 2026). Paths and colors
      // are unchanged.
      onBlack = true;
      discFill = earned ? '#05070c' : '#262a30';
      content = (
        <g transform="translate(32 32) scale(1.25) translate(-32 -32)">
          <defs>
            <radialGradient id={`${vg}-fg`} cx="0.5" cy="0.75" r="0.75">
              <stop offset="0%" stopColor={pick('#38bdf8', '#94a3b8')} />
              <stop offset="55%" stopColor={pick('#2563eb', '#64748b')} />
              <stop offset="100%" stopColor={pick('#1e3a8a', '#334155')} />
            </radialGradient>
            <linearGradient id={`${vg}-fm`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={pick('#7dd3fc', '#cbd5e1')} />
              <stop offset="100%" stopColor={pick('#38bdf8', '#94a3b8')} />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="40" rx="12" ry="10" fill={pick('#2563eb', '#64748b')} opacity={earned ? 0.35 : 0.25} />
          <path
            d="M32 8.5 C34.5 16.5 42 20.5 42 31 a10 11 0 1 1 -20 0 C22 21.5 27.5 17.5 29.3 11 C30.9 14.5 32 15.8 32 8.5 Z"
            fill={`url(#${vg}-fg)`}
          />
          <path d="M41.5 24 C44 27 44.5 30 43.8 33 C42.8 29.5 41.8 27 41.5 24 Z" fill={pick('#2563eb', '#64748b')} opacity={0.85} />
          <path
            d="M32 19 C33.6 24 38 26.8 38 33.2 a6 7 0 1 1 -12 0 C26 27.8 29.9 25 31 20.8 C31.5 22.6 32 23 32 19 Z"
            fill={`url(#${vg}-fm)`}
          />
          <path
            d="M32 29.5 C33.2 32.6 35.2 34.2 35.2 37.2 a3.2 3.8 0 1 1 -6.4 0 C28.8 34 30.8 32.4 32 29.5 Z"
            fill={pick('#f0f9ff', '#e2e8f0')}
          />
          <circle cx="23.5" cy="45" r="1.5" fill={pick('#38bdf8', '#94a3b8')} />
          <circle cx="40.5" cy="46.5" r="1.15" fill={pick('#2563eb', '#64748b')} />
          <circle cx="39.5" cy="12.5" r="1.3" fill={pick('#38bdf8', '#94a3b8')} />
          <circle cx="21" cy="14.5" r="1" fill={pick('#7dd3fc', '#cbd5e1')} />
          {sparkle(45, 20, 0.45, pick('#7dd3fc', '#94a3b8'))}
          {sparkle(18.5, 26, 0.38, pick('#7dd3fc', '#94a3b8'))}
        </g>
      );
    } else if (n === 10) {
      // Eternal Incarnation: a ring of ten colored layered flames
      // around one white flame, on a black disc.
      onBlack = true;
      discFill = earned ? '#05070c' : '#262a30';
      const PAIRS: [string, string][] = earned
        ? [
            ['#ef4444', '#fca5a5'],
            ['#f97316', '#fdba74'],
            ['#f59e0b', '#fde68a'],
            ['#84cc16', '#bef264'],
            ['#10b981', '#6ee7b7'],
            ['#14b8a6', '#5eead4'],
            ['#0ea5e9', '#7dd3fc'],
            ['#6366f1', '#a5b4fc'],
            ['#a855f7', '#d8b4fe'],
            ['#ec4899', '#f9a8d4'],
          ]
        : [
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
            ['#94a3b8', '#cbd5e1'],
          ];
      content = (
        <g>
          <ellipse cx="32" cy="32" rx="17" ry="17" fill={pick('#38bdf8', '#64748b')} opacity={earned ? 0.12 : 0.08} />
          {PAIRS.map(([outer, innerF], i) => {
            const ang = ((i * 36 - 90) * Math.PI) / 180;
            const x = 32 + 14.8 * Math.cos(ang);
            const y = 32 + 14.8 * Math.sin(ang);
            return (
              <g key={i}>
                {layeredFlame(
                  Number(x.toFixed(1)),
                  Number(y.toFixed(1)),
                  i === 0 ? 1.0 : 0.88,
                  outer,
                  innerF,
                )}
              </g>
            );
          })}
          {layeredFlame(32, 32.5, 1.05, pick('#f8fafc', '#e2e8f0'), pick('#e2e8f0', '#f1f5f9'))}
          {sparkle(32, 10.5, 0.4, pick('#fde68a', '#94a3b8'))}
          {sparkle(13, 32, 0.35, pick('#7dd3fc', '#94a3b8'))}
          {sparkle(51, 34, 0.35, pick('#f9a8d4', '#94a3b8'))}
          <circle cx="20" cy="47" r="1.1" fill={pick('#f97316', '#94a3b8')} />
          <circle cx="45" cy="16" r="1" fill={pick('#38bdf8', '#94a3b8')} />
        </g>
      );
    }
    glyph = <g transform="scale(0.75)">{content}</g>;
  } else if (badgeId.startsWith('theme-')) {
    // Theme badges are full scenes drawn in the same 64 unit
    // artboard as the variants, scaled into the medallion and
    // clipped to the inner disc, so each scene fills the disc
    // edge to edge with no inner border between scene and ring.
    fullScene = true;
    const pick = (color: string, gray: string) => (earned ? color : gray);
    const starPts: [number, number, number][] = [
      [13, 13, 0.32],
      [21, 9, 0.32],
      [48, 10, 0.32],
      [53, 20, 0.32],
      [14, 25, 0.32],
      [52, 31, 0.32],
    ];
    let content: React.ReactNode = null;
    if (badgeId === 'theme-christmas') {
      // Merry Christmas Indeed: a small tree under a starry night.
      discFill = pick('#0b1026', '#1e293b');
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-xt`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#34d399', '#cbd5e1')} />
              <stop offset="100%" stopColor={pick('#047857', '#64748b')} />
            </linearGradient>
            <clipPath id={`${vg}-tc`}>
              <circle cx="32" cy="32" r="23.5" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${vg}-tc)`}>
            <rect x="6" y="6" width="52" height="52" fill={pick('#0b1026', '#1e293b')} />
            {starPts.map(([x, y, s]) => (
              <g key={`${x}-${y}`}>{sparkle(x, y, s, pick('#e0f2fe', '#94a3b8'))}</g>
            ))}
            <circle cx="47" cy="15" r="4.4" fill={pick('#fde68a', '#e2e8f0')} />
            <circle cx="45.3" cy="13.9" r="3.8" fill={pick('#0b1026', '#1e293b')} />
            <path d="M6 46 q13 -4 26 0 q13 4 26 0 V58 H6 Z" fill={pick('#e0f2fe', '#e2e8f0')} />
            <g transform="translate(32 35) scale(0.78)">
              <path d="M0 -20 L9 -8 H5 L12.5 2.5 H-12.5 L-5 -8 H-9 Z" fill={`url(#${vg}-xt)`} />
              <path d="M-8 -3 q8 5 16 0 M-9.5 2 q9.5 5 19 0" stroke={pick('#fbbf24', '#94a3b8')} strokeWidth="1.5" fill="none" />
              <circle cx="-4" cy="-9" r="1.7" fill={pick('#ef4444', '#94a3b8')} />
              <circle cx="4.5" cy="-4" r="1.7" fill={pick('#38bdf8', '#cbd5e1')} />
              <circle cx="-5" cy="0.5" r="1.7" fill={pick('#f59e0b', '#94a3b8')} />
              <circle cx="6" cy="4" r="1.5" fill={pick('#ef4444', '#64748b')} />
              <rect x="-2.5" y="6.5" width="5" height="5" fill={pick('#92400e', '#64748b')} />
              <path
                transform="translate(0 -23) scale(0.85)"
                d="M0 -6 L1.8 -1.9 L6 -1.8 L2.7 1.1 L3.8 5.4 L0 3 L-3.8 5.4 L-2.7 1.1 L-6 -1.8 L-1.8 -1.9 Z"
                fill={pick('#f59e0b', '#94a3b8')}
              />
            </g>
            <rect x="14.5" y="43" width="6.5" height="5" fill={pick('#dc2626', '#94a3b8')} />
            <path d="M17.7 43 v5 M14.5 45.5 h6.5" stroke={pick('#fde68a', '#e2e8f0')} strokeWidth="1.2" />
            <rect x="43" y="44" width="5.5" height="4.4" fill={pick('#2563eb', '#64748b')} />
            <path d="M45.7 44 v4.4 M43 46.2 h5.5" stroke={pick('#fde68a', '#e2e8f0')} strokeWidth="1.1" />
            <circle cx="17" cy="34" r="1" fill={pick('#ffffff', '#cbd5e1')} />
            <circle cx="49" cy="37" r="1" fill={pick('#ffffff', '#cbd5e1')} />
            <circle cx="26" cy="20" r="0.9" fill={pick('#ffffff', '#cbd5e1')} />
          </g>
        </g>
      );
    } else if (badgeId === 'theme-halloween') {
      // Happy Halloween: a glowing jack-o-lantern on a blue black night.
      discFill = pick('#020617', '#0f172a');
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-hn`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#172554', '#334155')} />
              <stop offset="100%" stopColor={pick('#020617', '#0f172a')} />
            </linearGradient>
            <radialGradient id={`${vg}-hp`} cx="0.4" cy="0.35" r="0.9">
              <stop offset="0%" stopColor={pick('#fdba74', '#e2e8f0')} />
              <stop offset="100%" stopColor={pick('#ea580c', '#94a3b8')} />
            </radialGradient>
            <clipPath id={`${vg}-tc`}>
              <circle cx="32" cy="32" r="23.5" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${vg}-tc)`}>
            <rect x="6" y="6" width="52" height="52" fill={`url(#${vg}-hn)`} />
            <circle cx="45" cy="16.5" r="4.6" fill={pick('#fde68a', '#e2e8f0')} />
            <circle cx="43.3" cy="15.3" r="3.9" fill={pick('#172554', '#334155')} />
            {(
              [
                [13, 14],
                [21, 10],
                [13, 27],
                [51, 29],
              ] as [number, number][]
            ).map(([x, y]) => (
              <g key={`${x}-${y}`}>{sparkle(x, y, 0.32, pick('#bfdbfe', '#94a3b8'))}</g>
            ))}
            <ellipse cx="32" cy="38" rx="17" ry="10" fill={pick('#f59e0b', '#64748b')} opacity={earned ? 0.14 : 0.1} />
            <ellipse cx="32" cy="37" rx="14.5" ry="11.5" fill={`url(#${vg}-hp)`} />
            <path d="M25 27.5 q-2 9.5 0 19 M39 27.5 q2 9.5 0 19" stroke="rgba(0,0,0,0.18)" strokeWidth="1.6" fill="none" />
            <path d="M32 26.5 q1.5 -4.5 5.5 -5.5" stroke={pick('#059669', '#64748b')} strokeWidth="2.6" fill="none" />
            <path d="M24.5 34.5 l3.6 3.6 -3.6 3.4 Z" fill={pick('#fde047', '#f1f5f9')} />
            <path d="M39.5 34.5 l-3.6 3.6 3.6 3.4 Z" fill={pick('#fde047', '#f1f5f9')} />
            <path d="M32 38 l2 3.4 h-4 Z" fill={pick('#fde047', '#f1f5f9')} />
            <path d="M23.5 44.5 q8.5 5 17 0 l-2.6 4.6 q-5.9 2.2 -11.8 0 Z" fill={pick('#fde047', '#f1f5f9')} />
            <path d="M6 49.5 q8.5 -2.5 17 0 q8.5 2.5 17 0 q8.5 -2.5 18 0 V58 H6 Z" fill={pick('#bfdbfe', '#94a3b8')} opacity={0.25} />
          </g>
        </g>
      );
    } else if (badgeId === 'theme-formal') {
      // Dressed to the Nines: a top hat on red velvet.
      discFill = pick('#450a0a', '#1e293b');
      content = (
        <g>
          <defs>
            <radialGradient id={`${vg}-fv`} cx="0.42" cy="0.35" r="0.95">
              <stop offset="0%" stopColor={pick('#b91c1c', '#64748b')} />
              <stop offset="60%" stopColor={pick('#7f1d1d', '#475569')} />
              <stop offset="100%" stopColor={pick('#450a0a', '#1e293b')} />
            </radialGradient>
            <linearGradient id={`${vg}-fh`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={pick('#374151', '#94a3b8')} />
              <stop offset="50%" stopColor={pick('#111827', '#475569')} />
              <stop offset="100%" stopColor={pick('#4b5563', '#94a3b8')} />
            </linearGradient>
            <clipPath id={`${vg}-tc`}>
              <circle cx="32" cy="32" r="23.5" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${vg}-tc)`}>
            <rect x="6" y="6" width="52" height="52" fill={`url(#${vg}-fv)`} />
            <path d="M14 12 q4 20 0 40 M50 12 q-4 20 0 40" stroke="rgba(0,0,0,0.25)" strokeWidth="3" fill="none" />
            <path d="M22.5 44 V24.5 a9.5 4.8 0 0 1 19 0 V44 Z" fill={`url(#${vg}-fh)`} />
            <ellipse cx="32" cy="44" rx="16.5" ry="3.6" fill={`url(#${vg}-fh)`} />
            <path d="M26 20 q-1.5 10 0 20" stroke="rgba(255,255,255,0.35)" strokeWidth="2.2" fill="none" />
            <rect x="22.5" y="37" width="19" height="5.2" fill={pick('#dc2626', '#94a3b8')} />
            <rect x="22.5" y="37" width="19" height="1.8" fill={pick('#f87171', '#cbd5e1')} />
            {sparkle(47, 16, 0.6, pick('#fde68a', '#cbd5e1'))}
            {sparkle(16, 26, 0.42, pick('#fde68a', '#cbd5e1'))}
          </g>
        </g>
      );
    } else if (badgeId === 'theme-summer') {
      // Summer Lovin': a sunset over the sea, filling the disc.
      discFill = pick('#fde68a', '#e2e8f0');
      content = (
        <g>
          <defs>
            <linearGradient id={`${vg}-ss`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={pick('#fb923c', '#cbd5e1')} />
              <stop offset="60%" stopColor={pick('#fda4af', '#94a3b8')} />
              <stop offset="100%" stopColor={pick('#fde68a', '#e2e8f0')} />
            </linearGradient>
            <clipPath id={`${vg}-tc`}>
              <circle cx="32" cy="32" r="23.5" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${vg}-tc)`}>
            <rect x="6" y="6" width="52" height="31" fill={`url(#${vg}-ss)`} />
            <circle cx="32" cy="37" r="11" fill={pick('#f97316', '#94a3b8')} />
            <circle cx="32" cy="37" r="11" fill={pick('#fbbf24', '#e2e8f0')} opacity={0.35} />
            <rect x="6" y="37" width="52" height="21" fill={pick('#075985', '#475569')} />
            <path d="M26 40.5 h12 M24 45 h16 M28 49.5 h8" stroke={pick('#fbbf24', '#cbd5e1')} strokeWidth="2" strokeLinecap="round" opacity={0.8} />
            <path
              d="M6 43 q6.5 -3 13 0 q6.5 3 13 0 q6.5 -3 13 0 q6.5 3 13 0"
              stroke={pick('#7dd3fc', '#94a3b8')}
              strokeWidth="1.5"
              fill="none"
              opacity={0.7}
            />
            <path d="M19 20 q2 -2 4 0 M41 19 q2 -2 4 0" stroke={pick('#7c2d12', '#334155')} strokeWidth="1.4" fill="none" />
          </g>
        </g>
      );
    }
    glyph = <g transform="scale(0.75)">{content}</g>;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={ringOverride ?? ring} />
      <circle
        cx="24"
        cy="24"
        r="17.5"
        fill={discFill ?? inner}
        stroke={onBlack ? (earned ? '#1f2937' : '#3f4750') : 'none'}
        strokeWidth={onBlack ? 0.8 : 0}
      />
      {glyph}
      {!fullScene && (
        <path
          d="M12 34 Q24 29 36 34"
          fill="none"
          stroke={onBlack ? '#475569' : onMetal && earned ? '#ffffff' : markSoft}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity={onBlack ? 0.8 : onMetal ? 0.45 : 0.7}
        />
      )}
    </svg>
  );
}
