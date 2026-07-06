# Pokémon Card Animations

Interactive holographic Pokémon card effects in Vue 3, adapted from
[simeydotme/pokemon-cards-css](https://github.com/simeydotme/pokemon-cards-css)
([poke-holo.simey.me](https://poke-holo.simey.me)). Built with Bun + Vite +
TypeScript, structured so `PokemonCard.vue` can be lifted into an Astro site.

## Commands

```sh
bun install    # install dependencies
bun run dev    # dev server (Vite, http://localhost:5173)
bun run build  # type-check (vue-tsc) + production build
```

## How it works

- `src/composables/useCardInteraction.ts` — pointer position drives simey's
  CSS custom-property contract (`--pointer-*`, `--background-*`, `--rotate-*`,
  `--card-scale`…) on the `.card` root, imperatively inside rAF (no Vue
  re-renders). Click toggles a focus view: the card translates to viewport
  center and scales to ~1.4× over a dimmed backdrop (Esc / outside click /
  re-click dismisses). Ease-back to rest is pure CSS transitions on the
  non-`.interacting` state.
- `src/styles/card-base.css` — 3D scaffolding (translater → rotator →
  front/shine/glare layers), ported from the reference `css/cards/base.css`.
- `src/styles/holo-*.css` — per-rarity shine/glare treatments, keyed off
  `data-rarity`; per-card overrides (e.g. clip windows) live in
  `src/data/cards.ts` as CSS variables.

## The four demo cards

| Card | `data-rarity` | Treatment |
| --- | --- | --- |
| Piplup (common) | `common` | tilt + glare spotlight only |
| Kyogre ☆ | `rare holo cosmos` | cosmos foil layers restricted by a generated mask (`public/masks/kyogre-holo.png`): art window minus Kyogre's silhouette, plus the Gold Star frame strips around the window pane and attack box |
| Piplup (Trainer Gallery) | `trainer gallery rare holo` | rainbow bands over the full art, clipped inside the yellow border (`--clip-borders`) |
| ADP GX | `rare ultra` | diagonal "V" stripe holo + `illusion.png` etched texture, edge to edge |

Reference material (untouched): `css/` (simey's originals), `img/` (foil
textures, copied to `public/img/`), `cards/` (scans, copied to
`public/cards/`), `refs/PokemonCard.tsx` (original React tilt component).

## Adding a card

See **[docs/adding-cards.md](docs/adding-cards.md)** — it covers the CSS
foundation (layers, variable contract, blend-mode recipe), adding cards with
existing rarities, porting new rarity animations from the `css/cards/`
reference, clip windows vs generated silhouette masks
(`scripts/generate_kyogre_mask.py`), new textures, and a tuning cheat-sheet.
