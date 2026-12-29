// Long-term 1-2 month idle tycoon balance for BrewRush: Idle Cafe (Landscape v2)

export const CITIES = [
  {
    id: 'corner_cart',
    name: 'Corner Cart',
    icon: '☕',
    multiplier: 1,
    unlockCost: 0,
    targetTotalLevel: 120,
    skyColor: 0xe8d5bf,
    fogColor: 0xe8d5bf,
    groundColor: 0xc9b393,
    awningA: 0xd95d39,
    awningB: 0xfff5e4,
    lightIntensity: 1.35,
  },
  {
    id: 'cozy_cafe',
    name: 'Cozy Cafe',
    icon: '🥐',
    multiplier: 3,
    unlockCost: 250000,
    targetTotalLevel: 160,
    skyColor: 0xdce6df,
    fogColor: 0xdce6df,
    groundColor: 0x9fb09c,
    awningA: 0x2d6a4f,
    awningB: 0xfefae0,
    lightIntensity: 1.4,
  },
  {
    id: 'metro_kiosk',
    name: 'Metro Kiosk',
    icon: '🚇',
    multiplier: 8,
    unlockCost: 4500000,
    targetTotalLevel: 200,
    skyColor: 0xd4e2f0,
    fogColor: 0xd4e2f0,
    groundColor: 0x9eaab8,
    awningA: 0x2b5073,
    awningB: 0xf2f6fa,
    lightIntensity: 1.45,
  },
  {
    id: 'airport_lounge',
    name: 'Airport Lounge',
    icon: '✈️',
    multiplier: 24,
    unlockCost: 85000000,
    targetTotalLevel: 240,
    skyColor: 0xf2d9c2,
    fogColor: 0xf2d9c2,
    groundColor: 0xb8a391,
    awningA: 0x8d4b32,
    awningB: 0xfff4e6,
    lightIntensity: 1.5,
  },
  {
    id: 'rooftop_bistro',
    name: 'Rooftop Bistro',
    icon: '🌆',
    multiplier: 75,
    unlockCost: 2000000000,
    targetTotalLevel: 300,
    skyColor: 0xe5b899,
    fogColor: 0xe5b899,
    groundColor: 0x8a7262,
    awningA: 0x3b2d26,
    awningB: 0xf5d6a7,
    lightIntensity: 1.55,
  },
];

// Step-by-step unlocked stations with slower, realistic brew times & steep upgrade scaling
export const STATIONS = [
  {
    id: 'espresso',
    name: 'Espresso',
    emoji: '☕',
    baseCost: 0,
    upgradeBase: 28,
    costScale: 1.32,
    baseProfit: 5,
    brewTime: 4.0,
    reqText: '',
    reqStation: null,
    reqLevel: 0,
    pos: { x: -3.2, z: -1.4 },
    color: 0x6f4e37,
  },
  {
    id: 'iced_latte',
    name: 'Iced Latte',
    emoji: '🧋',
    baseCost: 650,
    upgradeBase: 220,
    costScale: 1.34,
    baseProfit: 22,
    brewTime: 5.2,
    reqText: 'Espresso Lv 10',
    reqStation: 'espresso',
    reqLevel: 10,
    pos: { x: -1.1, z: -1.4 },
    color: 0xc68b59,
  },
  {
    id: 'croissant',
    name: 'Croissant',
    emoji: '🥐',
    baseCost: 9500,
    upgradeBase: 1800,
    costScale: 1.35,
    baseProfit: 95,
    brewTime: 6.4,
    reqText: 'Iced Latte Lv 10',
    reqStation: 'iced_latte',
    reqLevel: 10,
    pos: { x: 1.0, z: -1.4 },
    color: 0xe09f3e,
  },
  {
    id: 'matcha',
    name: 'Matcha Bar',
    emoji: '🍵',
    baseCost: 140000,
    upgradeBase: 24000,
    costScale: 1.36,
    baseProfit: 420,
    brewTime: 7.5,
    reqText: 'Croissant Lv 10',
    reqStation: 'croissant',
    reqLevel: 10,
    pos: { x: 3.1, z: -1.4 },
    color: 0x52b788,
  },
  {
    id: 'express',
    name: 'Express Box',
    emoji: '🎁',
    baseCost: 2200000,
    upgradeBase: 320000,
    costScale: 1.38,
    baseProfit: 1850,
    brewTime: 9.0,
    reqText: 'Matcha Lv 10',
    reqStation: 'matcha',
    reqLevel: 10,
    pos: { x: 4.9, z: -1.0 },
    color: 0xd95d39,
  },
];

export const STAFF_DEFS = [
  {
    id: 'barista',
    name: 'Hire Barista',
    emoji: '🧑‍🍳',
    desc: 'Adds a worker (+20% brew speed)',
    baseCost: 380,
    costScale: 4.2,
    max: 6,
  },
  {
    id: 'cashier',
    name: 'Express Queue',
    emoji: '🧾',
    desc: 'Allows +1 waiting customer',
    baseCost: 750,
    costScale: 3.6,
    max: 5,
  },
];

export const UPGRADE_DEFS = [
  {
    id: 'beans',
    name: 'Artisan Beans',
    emoji: '🫘',
    desc: 'All order profits +35%',
    baseCost: 520,
    costScale: 3.9,
    max: 15,
  },
  {
    id: 'steam',
    name: 'Turbo Steamers',
    emoji: '💨',
    desc: 'All brewing speed +14%',
    baseCost: 890,
    costScale: 4.1,
    max: 12,
  },
  {
    id: 'tips',
    name: 'Golden Tip Jar',
    emoji: '🪙',
    desc: '+10% chance for 2× tip payout',
    baseCost: 1450,
    costScale: 4.4,
    max: 8,
  },
  {
    id: 'tap_power',
    name: 'Barista Reflex',
    emoji: '👆',
    desc: 'Tap speed boost & coin reward +40%',
    baseCost: 420,
    costScale: 3.5,
    max: 12,
  },
];

export const MILESTONES = [10, 25, 50, 75, 100, 150, 200];

export function formatMoney(n) {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n < 1000) return Math.floor(n).toString();
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let idx = -1;
  let val = n;
  while (val >= 1000 && idx < units.length - 1) {
    val /= 1000;
    idx++;
  }
  return (val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)) + units[idx];
}

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}:${r.toString().padStart(2, '0')}`;
}
