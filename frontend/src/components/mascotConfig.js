// Centralized configuration for the interactive rainy Mumbai mascot banner.
// Sprite sheet 3x3 mapping (pre-extracted, transparent, baseline-normalized):
// 01: Happily holding chai
// 02: Drinking coffee
// 03: Crying happy tears
// 04: Sleeping on folded arms
// 05: Wearing a crown with crossed arms
// 06: Celebrating with raised hands
// 07: Sleep-deprived idle pose
// 08: Waving hello
// 09: Holding a heart

export const MASCOT_SPRITES = {
  1: '/mascots/mascot-01.png',
  2: '/mascots/mascot-02.png',
  3: '/mascots/mascot-03.png',
  4: '/mascots/mascot-04.png',
  5: '/mascots/mascot-05.png',
  6: '/mascots/mascot-06.png',
  7: '/mascots/mascot-07.png',
  8: '/mascots/mascot-08.png',
  9: '/mascots/mascot-09.png',
};

export const ALL_SPRITE_URLS = Object.values(MASCOT_SPRITES);

export const DEFAULT_REACTION = {
  id: 'idle',
  sprite: 7,
  text: 'Still awake. Somehow.',
  particles: null,
};

export const VERIFIED_PAYMENT_REACTION = {
  id: 'verified',
  sprite: 9,
  text: 'Shukriya, stranger. You made my night.',
  particles: 'hearts',
};

// Exact integer easter eggs (override normal amount-based tiers)
export const EASTER_EGG_REACTIONS = {
  1: {
    id: 'egg-1',
    sprite: 8,
    text: "It's the thought that counts.",
    particles: null,
  },
  69: {
    id: 'egg-69',
    sprite: 5,
    text: 'Nice.',
    particles: 'sparkles',
  },
  101: {
    id: 'egg-101',
    sprite: 3,
    text: 'Shagun? Mere liye?',
    particles: 'hearts',
  },
  143: {
    id: 'egg-143',
    sprite: 9,
    text: 'Love you too, stranger.',
    particles: 'hearts',
  },
  404: {
    id: 'egg-404',
    sprite: 7,
    text: 'Sleep not found.',
    particles: null,
  },
  420: {
    id: 'egg-420',
    sprite: 5,
    text: 'Suspiciously generous.',
    particles: 'sparkles',
  },
  777: {
    id: 'egg-777',
    sprite: 6,
    text: 'JACKPOT!',
    particles: 'sparkles',
  },
  1001: {
    id: 'egg-1001',
    sprite: 9,
    text: 'Rishta pakka samjhu?',
    particles: 'hearts',
  },
};

export const AMOUNT_TIERS = [
  {
    id: 'tier-1-19',
    min: 1,
    max: 19,
    sprite: 8,
    text: 'Every little bit helps, stranger.',
    particles: null,
  },
  {
    id: 'tier-20-49',
    min: 20,
    max: 49,
    sprite: 1,
    text: 'Ek cutting chai ho gayi!',
    particles: null,
  },
  {
    id: 'tier-50-99',
    min: 50,
    max: 99,
    sprite: 2,
    text: "Tonight's debugging fuel.",
    particles: null,
  },
  {
    id: 'tier-100-199',
    min: 100,
    max: 199,
    sprite: 3,
    text: "Bro, you're actually nice.",
    particles: 'hearts',
  },
  {
    id: 'tier-200-499',
    min: 200,
    max: 499,
    sprite: 4,
    text: 'Finally, some sleep.',
    particles: 'zzz',
  },
  {
    id: 'tier-500-999',
    min: 500,
    max: 999,
    sprite: 5,
    text: 'Wait... are you hiring me?',
    particles: 'sparkles',
  },
  {
    id: 'tier-1000-plus',
    min: 1000,
    max: Infinity,
    sprite: 6,
    text: "Mummy, I've made it!",
    particles: 'sparkles',
  },
];

/**
 * Resolves the active mascot reaction from the current donation state.
 * Never triggers verified payment state unless explicitly passed true
 * from a real verification flow.
 */
export function resolveMascotReaction({
  amount = 0,
  hasInteracted = false,
  isPaymentVerified = false,
} = {}) {
  if (isPaymentVerified) {
    return VERIFIED_PAYMENT_REACTION;
  }

  if (!hasInteracted) {
    return DEFAULT_REACTION;
  }

  const num = Number(amount);
  if (!Number.isFinite(num) || num < 1) {
    return DEFAULT_REACTION;
  }

  // Exact integer easter eggs take priority
  if (Number.isInteger(num) && EASTER_EGG_REACTIONS[num]) {
    return EASTER_EGG_REACTIONS[num];
  }

  // Otherwise match configured range tier
  const matched = AMOUNT_TIERS.find((t) => num >= t.min && num <= t.max);
  return matched || DEFAULT_REACTION;
}
