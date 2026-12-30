// Centralized data-driven configuration for BrewRush: Idle Cafe

export const SAVE_VERSION = 2;

export const GRAPHICS_PRESETS = {
  low: { dpr: 1, shadows: false, maxParticles: 24, maxCustomers: 5 },
  medium: { dpr: 1.5, shadows: true, maxParticles: 48, maxCustomers: 7 },
  high: { dpr: 2, shadows: true, maxParticles: 80, maxCustomers: 9 },
  ultra: { dpr: 2.25, shadows: true, maxParticles: 80, maxCustomers: 9 },
};

export const MILESTONES = [10, 25, 50, 100];

export const STATIONS = [
  {
    id: 'espresso',
    name: 'Espresso',
    emoji: '☕',
    unlockCost: 0,
    upgradeBase: 10,
    basePrice: 10,
    basePrepTime: 3.0,
    minPrepTime: 0.65,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: -3.5, z: -1.6 },
    color: 0x6f4e37,
    accent: 0xd99b52,
    reqText: '',
  },
  {
    id: 'iced_latte',
    name: 'Iced Latte',
    emoji: '🧋',
    unlockCost: 500,
    upgradeBase: 45,
    basePrice: 25,
    basePrepTime: 5.0,
    minPrepTime: 0.9,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: -1.4, z: -1.6 },
    color: 0xc68b59,
    accent: 0x89c2d9,
    reqText: '',
  },
  {
    id: 'croissant',
    name: 'Croissant',
    emoji: '🥐',
    unlockCost: 2500,
    upgradeBase: 180,
    basePrice: 45,
    basePrepTime: 6.0,
    minPrepTime: 1.1,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: 0.7, z: -1.6 },
    color: 0xd98a36,
    accent: 0xf7d08a,
    reqText: '',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    emoji: '🍵',
    unlockCost: 10000,
    upgradeBase: 720,
    basePrice: 75,
    basePrepTime: 8.0,
    minPrepTime: 1.4,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: 2.8, z: -1.6 },
    color: 0x5f8d65,
    accent: 0xa3c9a8,
    reqText: '',
  },
  {
    id: 'frappe',
    name: 'Frappé',
    emoji: '🥤',
    unlockCost: 35000,
    upgradeBase: 2600,
    basePrice: 110,
    basePrepTime: 10.0,
    minPrepTime: 1.8,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: -2.4, z: -3.2 },
    color: 0xc97b63,
    accent: 0xf4e3cf,
    reqText: '',
  },
  {
    id: 'desserts',
    name: 'Desserts',
    emoji: '🍰',
    unlockCost: 100000,
    upgradeBase: 8500,
    basePrice: 180,
    basePrepTime: 12.0,
    minPrepTime: 2.1,
    costScale: 1.18,
    priceScale: 1.12,
    speedScale: 1.025,
    pos: { x: 1.6, z: -3.2 },
    color: 0x9c5a6c,
    accent: 0xf9dcc4,
    reqText: '',
  },
];

export const STAFF_DEFS = [
  {
    id: 'barista',
    name: 'Barista',
    emoji: '🧑‍🍳',
    role: 'Prepares orders automatically',
    baseCost: 80,
    costScale: 2.15,
    maxLevel: 10,
    color: 0x5f8d65,
  },
  {
    id: 'waiter',
    name: 'Waiter',
    emoji: '🍽️',
    role: 'Delivers drinks faster & boosts tips',
    baseCost: 220,
    costScale: 2.25,
    maxLevel: 8,
    color: 0xd97736,
  },
  {
    id: 'cashier',
    name: 'Cashier',
    emoji: '🧾',
    role: 'Speeds checkout & expands queue',
    baseCost: 420,
    costScale: 2.3,
    maxLevel: 6,
    color: 0x457b9d,
  },
  {
    id: 'manager',
    name: 'Manager',
    emoji: '🧑‍💼',
    role: 'Boosts all station profit & speed',
    baseCost: 1200,
    costScale: 2.5,
    maxLevel: 5,
    color: 0x3f2e24,
  },
];

export const UPGRADE_DEFS = [
  {
    id: 'beans',
    name: 'Single-Origin Beans',
    emoji: '🫘',
    desc: '+6% product price per level',
    baseCost: 60,
    costScale: 2.1,
    maxLevel: 20,
  },
  {
    id: 'machines',
    name: 'Boiler Pressure',
    emoji: '⚙️',
    desc: '+7% preparation speed per level',
    baseCost: 120,
    costScale: 2.25,
    maxLevel: 15,
  },
  {
    id: 'seating',
    name: 'Patio Seating',
    emoji: '🪑',
    desc: '+1 queue capacity · 2 physical chairs',
    baseCost: 180,
    costScale: 2.35,
    maxLevel: 6,
  },
  {
    id: 'decor',
    name: 'Cozy Decor',
    emoji: '🪴',
    desc: '+4% tip chance per level',
    baseCost: 260,
    costScale: 2.4,
    maxLevel: 10,
  },
];

export const LOCATIONS = [
  {
    id: 'street_cart',
    name: 'Street Cart',
    icon: '☕',
    unlockCost: 0,
    multiplier: 1,
    skyColor: 0xf1e6d6,
    groundColor: 0xc9b89c,
    awningA: 0xd97248,
    awningB: 0xfff8ee,
    desc: 'Your humble sunny corner cart',
  },
  {
    id: 'cozy_cafe',
    name: 'Cozy Cafe',
    icon: '🥐',
    unlockCost: 45000,
    multiplier: 3,
    skyColor: 0xe3ece3,
    groundColor: 0xaab8a2,
    awningA: 0x52796f,
    awningB: 0xfefae0,
    desc: 'Warm neighborhood bakery & cafe',
  },
  {
    id: 'airport_lounge',
    name: 'Airport Lounge',
    icon: '✈️',
    unlockCost: 500000,
    multiplier: 8,
    skyColor: 0xdbe6f0,
    groundColor: 0xb1bcc4,
    awningA: 0x355c7d,
    awningB: 0xf5f8fa,
    desc: 'Busy terminal rush with big tips',
  },
  {
    id: 'rooftop_cafe',
    name: 'Rooftop Cafe',
    icon: '🌆',
    unlockCost: 5000000,
    multiplier: 22,
    skyColor: 0xf2d5be,
    groundColor: 0xb89c86,
    awningA: 0x6d4c3d,
    awningB: 0xfff3e2,
    desc: 'Golden-hour skyline espresso bar',
  },
  {
    id: 'beach_resort',
    name: 'Beach Resort',
    icon: '🏖️',
    unlockCost: 50000000,
    multiplier: 60,
    skyColor: 0xd8f0ee,
    groundColor: 0xe3cfa6,
    awningA: 0x2a9d8f,
    awningB: 0xfffaf0,
    desc: 'Oceanfront luxury coffee lounge',
  },
];

export const MISSIONS = [
  { id: 'serve_10', label: 'Serve 10 customers', target: 10, type: 'served', rewardCash: 120, rewardGems: 5 },
  { id: 'earn_500', label: 'Earn $500 total', target: 500, type: 'earned', rewardCash: 250, rewardGems: 5 },
  { id: 'espresso_10', label: 'Upgrade Espresso to Lv 10', target: 10, type: 'station_espresso', rewardCash: 400, rewardGems: 8 },
  { id: 'hire_2', label: 'Hire 2 employees', target: 2, type: 'staff_total', rewardCash: 350, rewardGems: 10 },
  { id: 'unlock_latte', label: 'Unlock Iced Latte', target: 1, type: 'station_iced_latte', rewardCash: 400, rewardGems: 12 },
  { id: 'serve_100', label: 'Serve 100 customers', target: 100, type: 'served', rewardCash: 1200, rewardGems: 20 },
  { id: 'expand_seating', label: 'Upgrade Patio Seating Lv 2', target: 2, type: 'upgrade_seating', rewardCash: 650, rewardGems: 10 },
  { id: 'serve_250', label: 'Serve 250 customers', target: 250, type: 'served', rewardCash: 1250, rewardGems: 10 },
  { id: 'open_cozy', label: 'Open Cozy Cafe', target: 1, type: 'location', rewardCash: 1500, rewardGems: 15 },
  { id: 'serve_750', label: 'Serve 750 customers', target: 750, type: 'served', rewardCash: 2500, rewardGems: 15 },
  { id: 'first_factory', label: 'Open a production site', target: 1, type: 'factory_count', rewardCash: 3000, rewardGems: 15 },
  { id: 'serve_1500', label: 'Serve 1,500 customers', target: 1500, type: 'served', rewardCash: 5000, rewardGems: 20 },
  { id: 'open_airport', label: 'Open Airport Lounge', target: 2, type: 'location', rewardCash: 8000, rewardGems: 25 },
  { id: 'serve_3500', label: 'Serve 3,500 customers', target: 3500, type: 'served', rewardCash: 12000, rewardGems: 30 },
  { id: 'own_three', label: 'Own 3 properties', target: 3, type: 'property_count', rewardCash: 15000, rewardGems: 30 },
  { id: 'open_rooftop', label: 'Open Rooftop Cafe', target: 3, type: 'location', rewardCash: 25000, rewardGems: 35 },
  { id: 'serve_10000', label: 'Serve 10,000 customers', target: 10000, type: 'served', rewardCash: 40000, rewardGems: 50 },
  { id: 'open_beach', label: 'Open Beach Resort', target: 4, type: 'location', rewardCash: 75000, rewardGems: 70 },
  { id: 'serve_25000', label: 'Serve 25,000 customers', target: 25000, type: 'served', rewardCash: 100000, rewardGems: 85 },
];

export const DAILY_REWARDS = [
  { day: 1, cash: 100, gems: 5 },
  { day: 2, cash: 250, gems: 8 },
  { day: 3, cash: 600, gems: 12 },
  { day: 4, cash: 1200, gems: 15 },
  { day: 5, cash: 2500, gems: 20 },
  { day: 6, cash: 5000, gems: 25 },
  { day: 7, cash: 12000, gems: 50 },
];

export const TUTORIAL_STEPS = [
  { id: 'tap_espresso', text: 'Tap the Espresso station or customer bubble to brew!' },
  { id: 'serve_first', text: 'Serve your first customer to earn cash.' },
  { id: 'upgrade_espresso', text: 'Open Stations and upgrade Espresso.' },
  { id: 'hire_barista', text: 'Open Staff and hire your first Barista for automation!' },
  { id: 'unlock_latte', text: 'Keep serving to unlock Iced Latte ($500).' },
];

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

export function formatDuration(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}:${r.toString().padStart(2, '0')}`;
}
