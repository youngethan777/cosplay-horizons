# Cosplay Horizons badge icons

How the badge icon set works, so it can grow consistently.
Status: FINAL AND LOCKED. Ethan approved the full icon set in
chat on Dec 13, 2026, including the shiny finishes for the
count tiers, the wardrobe and soul designs for the variant
tiers, and the full scene designs for the theme tiers.

## DESIGN LOCK

The badge icon set was finalized and approved by Ethan on
Dec 13, 2026. The designs are locked. No badge icon in this
set may be restyled, recolored, resized, rearranged, or
replaced without Ethan's explicit, intentional direction.
Taste, consistency passes, refactors, and redesign ideas are
not reasons to change them. If a future change is ever
approved, it must be applied in both places below and this
document must be updated to match.

The source of truth for the locked designs is:

- `badge-reference/badge-icons-final.html`: a standalone file
  that renders the entire final set (every count tier, every
  variant badge, every theme badge) in its earned version,
  exactly as implemented. It was captured from the site's own
  rendered output, so it matches the code.
- `src/components/BadgeIcon.tsx`: the implementation itself.

Everything written below describes the locked designs as
shipped. Where this document and the reference file ever
disagree, the reference file and the code win, and this
document should be corrected, not the artwork.

## Approved changes after the lock

- Dec 13, 2026: Embodiment of the Soul (variant-5) size
  correction, directed by Ethan. The flame artwork rendered
  noticeably smaller inside its disc than the other variant
  marks, so the artwork group in `BadgeIcon.tsx` is now scaled
  by 1.25 about the artboard center (32, 32). No path, color,
  gradient, disc, or ring changed, and no other badge was
  touched. The earned Embodiment SVG in
  `badge-reference/badge-icons-final.html` was updated to
  match. (The reference file only contains earned versions;
  the locked rendering uses the same scaled group in code.)
- Dec 13, 2026: Series tier counting clarification from Ethan.
  Series tiers count unique characters within a series, not
  total looks, and the badge watch approach notes count that
  way too (see the Badge watch section below). No badge name,
  icon, or attainment text changed; this records a counting
  rule only.

## The system

Every badge uses one original medallion, drawn as inline SVG in
`src/components/BadgeIcon.tsx`:

- A round medallion with a sky blue to emerald gradient ring, the
  site palette, and a small horizon arc at the bottom, echoing the
  sun over horizon logo. Every badge carries this ring, including
  the plain count tiers, the variant badges, the theme badges,
  and the black disc soul badges. The only exception is the metal
  and gem count tiers (bronze and up), whose ring takes the same
  metal or gem finish as their disc. No badge renders as a bare
  disc without a ring.
- A white inner disc with one mark in the middle. The soul
  badges (variant-5 and variant-10) sit on a black inner disc
  instead, and the four theme badges are full scenes that fill
  the inner disc completely (see the full bleed rule in the
  theme section below).
- Locked or unearned badges render the same medallion in muted
  gray (light gray ring, pale disc, gray mark). The black discs
  of the soul badges stay dark when locked, just desaturated.
  No separate artwork is needed for the locked state.

No game or anime art, no faces of real people, no borrowed or
copyrighted symbols. Every mark is a simple original shape.

## The marks

- Count tiers (count-1, count-2, ... count-100): the tier number
  in the middle of the medallion, on a finish that climbs with
  the tier (Ethan's scheme, approved Dec 13, 2026):
  1, 2, 3 plain white disc. 5 adds a single star. 10 adds a star
  plus spark accents. From 15 up, the disc takes a metal or gem
  finish, and the plain finish at 15, 30, 50, 70, and 90 pairs
  with a star version at 20, 40, 60, and 80:
  - Bronze (15, 20 with a star): a warm copper gradient with one
    or two soft facet highlights in pale cream and two small
    sparkles. A calm shine, deliberately quieter than the tiers
    above it. The number and star render in pale cream.
  - Silver (30, 40 with a star): a cool gray gradient with soft
    white facet highlights and two small sparkles, same calm
    shine as bronze. The number and star render dark gray so
    they read on the light metal.
  - Gold (50, 60 with a star): the shiny gem treatment. A pale
    gold to deep amber gradient, facet cuts across the face, and
    several warm white glitter sparkles. Clearly shinier than
    bronze and silver.
  - Emerald (70, 80 with a star): the shiny gem treatment in a
    deep emerald gradient, with facet cuts and pale green and
    white glitter sparkles. The number and star render white.
  - Platinum (90): the shiny gem treatment inspired by the
    PlayStation platinum trophy. An ice blue and platinum
    gradient, crystal facet cuts, and blue and white glitter
    sparkles. The number renders deep blue.
  - 100 keeps the shiny platinum finish as its base disc, but
    swaps the number for Ethan's joke mark: an open, empty
    wallet with a green 100 bill flying away from it, with
    small motion lines so the joke reads at small size.
  The mapping lives in COUNT_TIERS in BadgeIcon.tsx, with the
  gradient stops in DISC_STOPS and the number and star colors
  in NUM_FILL and DECOR_FILL; new tiers pick the finish of
  their band.
- Variant tiers (variant-2, 3, 4, 5, 10): wardrobe and soul
  marks that grow with the tier (approved Dec 13, 2026). The
  storage climbs first, then the set turns supernatural:
  - Changing it Up (2): a stack of three folded clothes, blue
    on the bottom, red in the middle, gold on top with a small
    collar notch, each piece with its own gradient and seam
    line, a soft shadow under the stack, and two sparkles.
  - Variety is Cool (3): a wooden dresser with a wood gradient
    body, a glossy highlight across the top board, three
    beveled drawers, brass knobs, and small feet.
  - Wardrobe Power Up (4): a wooden closet. The left side is a
    closed paneled door with a brass knob; the right side is
    open, glowing warm inside, with three shirts (blue, green,
    red) hanging on a rod.
  - Embodiment of the Soul (5): a blue soul flame on a black
    disc, the only finish change of its kind in the set. The
    flame is layered: a blue radial gradient outer flame with
    a wispy side lick, a sky gradient mid flame, and a pale
    near white core, with a soft blue glow behind it and small
    blue embers and sparkles around it.
  - Eternal Incarnation (10): a ring of ten small flames on a
    black disc. Each flame is a different color (red, orange,
    amber, lime, emerald, teal, sky, indigo, purple, pink) and
    layered like the soul flame, saturated outer color,
    lighter inner flame, small white core. One bright white
    layered flame burns in the center of the ring, over a soft
    blue glow, with tiny embers and gold, sky, and pink
    sparkles at the edges.
- Theme badges (theme-christmas, theme-halloween, theme-formal,
  theme-summer): full scenes, approved Dec 13, 2026. Each scene
  is drawn in the same 64 unit artboard as the variant marks,
  scaled into the medallion, and clipped to the inner disc.
  Full bleed rule: a theme scene fills the inner disc all the
  way to the medallion ring, edge to edge. There is no inner
  light border, outline, or gap between the scene and the ring,
  and the horizon arc is not drawn on scene badges. Locked
  versions keep the same compositions in muted, desaturated
  colors. The four scenes:
  - Merry Christmas Indeed: a Christmas night. A deep navy sky
    (#0b1026) fills the disc, with small pale stars, a small
    gold crescent moon in the upper right (the navy sky shows
    through its cutout), and a pale blue white snow mound along
    the bottom. A small pine tree stands in the center, scaled
    so its gold star topper fits fully inside the disc with sky
    around it: green gradient branches, gold garland swirls,
    red, blue, and amber ornaments, and a brown trunk. Two
    small gifts sit in the snow, red on the left and blue on
    the right, each with a pale ribbon cross, and a few snow
    dots fall around the tree.
  - Happy Halloween: a blue black night, a gradient from deep
    blue (#172554) at the top to near black (#020617) at the
    bottom, with a few pale blue stars and a small gold
    crescent moon in the upper right that fits fully inside
    the disc. A jack-o-lantern sits in the center over a soft
    amber glow: an orange radial gradient pumpkin with darker
    rib shading lines and a green stem, its triangle eyes,
    nose, and jagged grin glowing pale yellow (#fde047). A
    pale mist band drifts along the bottom.
  - Dressed to the Nines: a top hat on red velvet. The velvet
    fills the disc as a radial gradient, bright red (#b91c1c)
    toward the upper center, deep red (#7f1d1d) through the
    middle, and very dark red (#450a0a) at the edges, with two
    subtle darker curtain shading curves down the sides. The
    black top hat is centered, with a horizontal sheen gradient
    across it, a white highlight streak down one side, a wide
    brim, and a red band with a lighter red highlight strip.
    Two gold sparkles sit beside the hat.
  - Summer Lovin': a sunset over the sea, filling the disc
    edge to edge. The sky is a gradient of orange (#fb923c) at
    the top, pink (#fda4af) in the middle, and pale gold
    (#fde68a) low down. A large orange sun sits centered on
    the horizon, overlapping slightly into the sea, with a
    lighter gold overlay. The deep blue sea (#075985) fills
    the bottom, carrying a golden reflection path under the
    sun (three short horizontal gold strokes of decreasing
    width) and one pale wave line across it. Two small birds,
    drawn as simple dark red brown curves, fly in the sky,
    positioned fully inside the disc.

## Adding a badge

New badges may be added in the same system. The existing locked
designs above must not be altered in the process (see the
DESIGN LOCK section at the top).

1. Add the badge definition in `src/lib/badges.ts` (id, name, text,
   and the earning rule in the compute functions if it is a new kind).
2. Pick a mark that fits the system: a number on a finish, or one
   simple stylized shape in the middle of the same medallion. If the
   id does not match the count-N or variant-N patterns or one of the
   theme ids, add its glyph to `BadgeIcon.tsx`.
3. Add its "how to earn it" line to the criteria list on the Badges
   page (`src/components/BadgesPage.tsx`).
4. Check both states in the icon preview section at the bottom of
   the Badges page: earned in color, locked in muted gray.

## Where badges are computed

Badges are never stored. `computeBadges` in `src/lib/badges.ts`
derives them from an account's live looks (approved, not hidden, not
deleted) on every read, so they are always current. Count badges
count unique characters. Variant badges count distinct variants of
one character, with the traditional look counting as one variant.
Theme badges come from variant type and free text variant labels;
the label mapping is documented at the top of `src/lib/badges.ts`.

## Badge watch

An admin endpoint (`/api/admin/badge-watch`) watches for accounts
one step away from new badge tiers, so new tiers can be created
before anyone hits the gap. The notes are computed by
`computeApproachNotes` in `src/lib/badges.ts` from the same live
looks the badges use.

- Theme notes flag an account at exactly 2 variants of one theme
  (approaching 3).
- Series tiers count unique characters within the series, not
  total looks: two variants of one character in a series count
  as 1 unique character. Series notes flag an account at exactly
  2 unique characters in a series (approaching 3) and at exactly
  4 unique characters (approaching 5).
