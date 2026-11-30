// Emberfall Isle — tuning. Flat groups, one const per group, no nesting.
export const FIELD = {
  width: 2560,
  height: 1440,
  viewWidth: 1280,
  viewHeight: 720,
  treeCount: 64,
  rockCount: 34,
  bushCount: 26,
  grassCount: 70,
  pondX: 1980,
  pondY: 420,
  pondRX: 220,
  pondRY: 130,
};

export const PLAYER = {
  speed: 230,
  reach: 90,
  gatherRange: 110,
  attackDamage: 34,
  startX: 1280,
  startY: 720,
  radius: 16,
};

export const WOLF = {
  speed: 150,
  nightSpeed: 185,
  hp: 60,
  biteDamage: 15,
  biteCooldown: 1.4,
  fireAvoidRadius: 170,
  chewDamage: 6,
  spawnPerNight: 3,
};

export const GATHER = {
  woodPerChop: 2,
  stonePerMine: 2,
  berryPerPick: 3,
  fiberPerCut: 2,
  axeMultiplier: 2,
  treeAmount: 6,
  rockAmount: 6,
  bushAmount: 6,
  grassAmount: 4,
};

export const CRAFT = {
  campfireLight: 190,
  campfireWarmth: 1.5,
  palisadeHp: 60,
  torchLight: 110,
};

export const DAY = {
  length: 90,
  dayEnd: 0.55,
  duskEnd: 0.66,
  nightEnd: 0.96,
  hungerPerSecond: 0.35,
  nightHungerPerSecond: 0.6,
  starvePerSecond: 2,
  rainChance: 0.012,
};

export const HUD = {
  barWidth: 220,
  barHeight: 18,
  font: 'bold 16px Georgia, serif',
  bigFont: 'bold 34px Georgia, serif',
};
