export type CardRarity =
  | "common"
  | "rare holo cosmos"
  | "trainer gallery rare holo"
  | "rare ultra";

export interface CardConfig {
  id: string;
  name: string;
  subtitle: string;
  img: string;
  rarity: CardRarity;
  /**
   * Grayscale mask image (white = shine visible) applied to the shine
   * layers — for silhouettes / multi-region foil that clip-path can't
   * express. Adds the .masked class and sets --mask.
   */
  mask?: string;
  /** Per-card CSS custom property overrides (clip windows, foil sizing…). */
  vars?: Record<string, string>;
}

export const cards: CardConfig[] = [
  {
    id: "piplup-common",
    name: "Piplup",
    subtitle: "Common — tilt & glare only",
    img: "/cards/piplup_common.webp",
    rarity: "common",
  },
  {
    id: "kyogre-cosmos",
    name: "Kyogre ☆",
    subtitle: "Cosmos holofoil — art window",
    img: "/cards/kyogre_cosmos_rare.webp",
    rarity: "rare holo cosmos",
    // Gold Star foiling: the mask carries the whole holo region — art
    // window minus Kyogre's silhouette, plus the window-pane and
    // attack-box frame strips. Regenerate with
    // scripts/generate_kyogre_mask.py.
    mask: "/masks/kyogre-holo.png",
    vars: {
      "--clip": "none",
    },
  },
  {
    id: "piplup-tg",
    name: "Piplup (Trainer Gallery)",
    subtitle: "Rainbow holo — full art, inside borders",
    img: "/cards/piplup_trainer_gallery.webp",
    rarity: "trainer gallery rare holo",
    // SM-era yellow border on this scan.
    vars: {
      "--clip-borders": "inset(2.6% 3.8% round 2.55% / 1.5%)",
    },
  },
  {
    id: "adp-secret",
    name: "Arceus & Dialga & Palkia GX",
    subtitle: "Secret rare — etched texture, diagonal holo",
    img: "/cards/adp_secret_rare.webp",
    rarity: "rare ultra",
  },
];
