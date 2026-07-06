# Adding Cards & Holo Animations

How the card effects are built, and how to extend the project with new
cards, rarities, masks, and textures.

- [How a card is built](#how-a-card-is-built)
- [The CSS variable contract](#the-css-variable-contract)
- [Anatomy of a holo effect](#anatomy-of-a-holo-effect)
- [Add a card with an existing rarity](#add-a-card-with-an-existing-rarity)
- [Add a new rarity / animation](#add-a-new-rarity--animation)
- [Clips vs masks (and generating silhouette masks)](#clips-vs-masks)
- [Adding textures](#adding-textures)
- [Tuning cheat-sheet](#tuning-cheat-sheet)

## How a card is built

Every card renders the same DOM stack (see
`src/components/PokemonCard.vue`):

```
.card                 ← CSS variables + state classes live here
└─ .card__translater  ← focus view: translate to center + scale
   └─ .card__rotator  ← 3D tilt: rotateY/rotateX (a <button>)
      ├─ img.card__front  ← the card scan: the visual base
      ├─ .card__shine     ← holo pattern (+ ::before/::after sublayers)
      └─ .card__glare     ← the moving spotlight
```

The scan is always the base of the look. The shine and glare layers sit
above it with `mix-blend-mode` (`color-dodge`, `overlay`, `soft-light`,
`hard-light`…), so they *amplify and tint* what is printed on the card
rather than painting over it — that's what makes the foil read as part of
the card. Rarity styling is keyed off the `data-rarity` attribute, so a
card's whole treatment is chosen by one string in `src/data/cards.ts`.

Layer scaffolding lives in `src/styles/card-base.css` (a port of the
reference `css/cards/base.css`). Per-rarity treatments live in
`src/styles/holo-*.css` (ports of files from `css/cards/`).

## The CSS variable contract

`src/composables/useCardInteraction.ts` tracks the pointer (rAF-throttled,
imperative `style.setProperty` — Vue never re-renders during pointermove)
and writes these variables onto the `.card` root. All rarity CSS is written
against them:

| Variable | Range | Meaning |
| --- | --- | --- |
| `--pointer-x/y` | `0%`–`100%` | pointer position over the card; anchors radial gradients |
| `--pointer-from-left/top` | `0`–`1` | same, as unitless fractions for `calc()` math |
| `--pointer-from-center` | `0`–`1` | distance from card center; drives intensity (brightness ramps, glare opacity) |
| `--background-x/y` | `37%`–`63%` / `33%`–`67%` | damped pointer for gradient parallax (`background-position`) |
| `--rotate-x/y` | deg | tilt; applied on `.card__rotator` |
| `--card-opacity` | `0`–`1` | shine/glare visibility; `0` at rest, `1` while hovering |
| `--card-scale`, `--translate-x/y` | | focus view transform on `.card__translater` |

State classes (also managed by the composable, never by Vue template
bindings — see the note in `PokemonCard.vue`):

- `.interacting` — pointer is over the card. When *absent*, transitions in
  `card-base.css` ease `transform` / `background-position` / `opacity` /
  `filter` back to rest; while present, values track the pointer raw. This
  is the entire "spring-back" mechanism — no JS animation.
- `.active` — focused view (click). `activate()` measures the card's rect,
  sets `--translate-x/y` to reach viewport center and `--card-scale` up to
  `FOCUS_SCALE` (a constant in `useCardInteraction.ts`, currently `1.4`).
- `.returning` — brief class that keeps the card's z-index high while it
  flies back to the grid.
- `.masked` — applies `mask-image: var(--mask)` to the shine layers
  (set automatically when a card config has a `mask`).

## Anatomy of a holo effect

Open any `src/styles/holo-*.css` and you'll find the same recipe on
`.card__shine` (and its `::before`/`::after` sublayers):

1. **A `background-image` stack**, typically:
   - a foil/texture image (`var(--foil)`, `var(--glitter)`, or a
     `cosmos-*.png` layer) — gives the effect its physical structure;
   - one or more `repeating-linear-gradient`s — the rainbow bands
     (`--space` controls band spacing, `--angle` the direction);
   - a `radial-gradient` anchored at `var(--pointer-x/y)` — the light hotspot.
2. **`background-blend-mode`** — how those stacked images combine with
   *each other* (e.g. `color-burn, multiply` for cosmos).
3. **`mix-blend-mode`** — how the finished layer combines with the *card
   scan below* (`color-dodge` = only brightens, great for foil).
4. **`filter: brightness() contrast() saturate()`** — overall intensity;
   usually with `--pointer-from-center` in a `calc()` so the effect gets
   stronger toward the edges.
5. **Pointer-driven `background-position`** — gradients move with
   `var(--background-x/y)` or `calc(...var(--pointer-from-left)...)`, at
   different rates per layer, which creates the parallax depth.

Sublayers (`::before`, `::after`) repeat the recipe with shifted colors
(the `--sunpillar-clr-*` rotation in `card-base.css`), opposite travel
directions, or different blend modes to add depth.

`.card__glare` is simpler: a single pointer-anchored radial gradient with
`overlay`/`soft-light`/`hard-light` blending — the wet gloss of the card
surface. Glare usually covers the whole card (real cards are glossy
everywhere), while shine is restricted to the foil regions.

## Add a card with an existing rarity

1. Drop the scan in `cards/` **and** `public/cards/` (600×825 to match
   `--card-aspect: 0.7273`; other sizes at the same ratio work too).
2. Add an entry to `src/data/cards.ts`:

```ts
{
  id: "my-card",
  name: "My Card",
  subtitle: "what makes it special",
  img: "/cards/my_card.webp",
  rarity: "rare holo cosmos",        // any existing CardRarity
  mask: "/masks/my-card.png",        // optional, see Clips vs masks
  vars: {                            // optional per-card CSS overrides
    "--clip": "inset(9.3% 7.5% 50.7% 7.5%)",
  },
},
```

That's it — the component and interaction are fully generic. The `vars`
field can override **any** CSS variable the rarity styles read, so most
per-card fitting (clip windows, band spacing, foil sizing) needs no new
CSS.

## Add a new rarity / animation

1. **Find the closest reference** in `css/cards/` (simey's originals:
   `reverse-holo.css`, `regular-holo.css`, `rainbow-holo.css`,
   `secret-rare.css`, `radiant-holo.css`, `v-max.css`…). The
   [poke-holo demo site](https://poke-holo.simey.me) shows what each looks
   like.
2. **Create `src/styles/holo-<name>.css`** and port it:
   - collapse the selectors to a single `data-rarity` key — the reference
     uses combinations like `[data-rarity="rare holo v"][data-trainer-gallery="true"]`;
     here we keep one string per treatment (see the three existing ports
     for the convention);
   - keep the layer structure, blend modes, and filters intact — they're
     the hard-won part;
   - image URLs like `/img/foo.png` work as-is (assets are in `public/img/`).
3. **Register the rarity string** in the `CardRarity` union in
   `src/data/cards.ts`.
4. **Import the stylesheet** in `src/main.ts`.
5. Add a card entry using the new rarity and tune (see cheat-sheet).

Rarity CSS only ever *reads* the variable contract — never write new JS
per rarity. If an effect seems to need new interaction data, derive it in
`calc()` from the existing variables first; extend the composable only as
a last resort.

## Clips vs masks

Two ways to restrict where the shine appears:

- **`clip-path` (rectangular windows)** — cheap and resolution-independent.
  Used for simple boxed-art holos. Set per card via `vars`:
  `"--clip": "inset(top right bottom left)"` (cosmos reads `--clip`;
  trainer gallery reads `--clip-borders`). Measure insets as
  `pixel / 600 * 100`% horizontally and `pixel / 825 * 100`% vertically.
- **`mask-image` (arbitrary regions)** — for anything a rectangle can't
  express: subject silhouettes, multi-region Gold Star foiling, patterned
  foil. A PNG at scan size where **opaque = shine visible**. The mask MUST
  be encoded in the **alpha channel** (white pixels with varying alpha):
  CSS raster masks use alpha by default, so a plain grayscale PNG masks
  nothing in Safari/Firefox — Chrome's luminance fallback is nonstandard
  and will hide the mistake. The generator script handles this.
  Set `mask: "/masks/<name>.png"` in the card config; the component adds
  `.masked` and `card-base.css` applies it to all shine layers. Usually
  you'll also set `"--clip": "none"` since the mask supersedes it.

### Generating a silhouette mask

`scripts/generate_kyogre_mask.py` is the template (run with
`uv run scripts/…` — dependencies are declared inline, nothing to
install). It:

1. crops the art window from the scan,
2. runs **rembg** (AI background removal) to get the Pokémon's silhouette,
3. composes the holo region — window minus silhouette, plus any frame
   strips — with a slight gaussian feather so edges blend like print,
4. writes the mask to `public/masks/` and a red-tinted preview to
   `scripts/debug/` for visual tuning.

For a new card: copy the script, update the scan path and region
constants, and iterate against the preview until the tint sits exactly on
the card's foil regions. If the subject should *not* occlude the foil,
skip the rembg step and just compose rectangles/rings.

## Adding textures

Foil textures (`--foil`), glitter (`--glitter`), and masks are just
images:

1. Put the file in `img/` (reference copy) and `public/img/` (served).
2. Reference it from rarity CSS (`--foil: url("/img/mytexture.png")`) or
   per card via `vars`.
3. Size it with `--imgsize` (`cover` for one-shot textures, a percentage
   like `33%` for tiles — seamless tiles work best).

Good textures are high-frequency grayscale patterns; they get all their
color from the gradient layers they blend with. The existing set
(`illusion.png`, `glitter.png`, `metal.png`, `geometric.png`, `wave.png`,
`ancient.png`…) covers most SWSH/SM-era foils.

## Tuning cheat-sheet

| Goal | Knob |
| --- | --- |
| effect too strong / too weak overall | the constant in `filter: brightness(calc(...))` — the added constant is the "floor", the `--pointer-from-center` multiplier is the hover ramp |
| colors too neon / too gray | `saturate()` in the same filter |
| rainbow bands wider / narrower | `--space` (band spacing), `--imgsize`/`background-size` (pattern scale) |
| band direction | `--angle` |
| more/less parallax travel | the multipliers on `--pointer-from-left/top` or `--background-x/y` in `background-position` |
| foil reads as paint instead of light | try `mix-blend-mode: color-dodge` (brighten-only) instead of `overlay`/`hard-light` |
| harsh edge where shine meets art | more gaussian feather in the mask, or softer radial stops |
| spotlight size | the stop percentages in the `.card__glare` radial gradient |
| tilt strength | divisors in `useCardInteraction.ts` (`cx / 3.5`, `cy / 2`) |
| focus zoom size | `FOCUS_SCALE` in `useCardInteraction.ts` |

Verify visually with the dev server (`bun run dev`) — blend modes are
impossible to reason about blind; small filter changes can flip an effect
from subtle to blown-out.

## Browser-compat rules (learned the hard way)

Check changes in Safari and Firefox, not just Chrome — the effects sit
exactly on the features where engines disagree:

- **Never reintroduce `transform-style: preserve-3d` or `translateZ()`
  stacking** (the upstream reference CSS uses both). The only 3D in this
  project is `perspective` on `.card__translater`; layer order is plain
  `z-index`. With preserve-3d in the tree, Firefox mis-renders
  `mix-blend-mode` layers (cards paint as a black slab) and Safari drops
  `mask-image` entirely (holo washes the whole card).
- **Masks live in the alpha channel** (see Clips vs masks above).
- Keep `-webkit-mask-*` prefixed twins alongside unprefixed `mask-*`
  properties, as `card-base.css` does.
