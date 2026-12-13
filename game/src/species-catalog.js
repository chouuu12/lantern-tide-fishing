// species-catalog.js — every fish, spot, hour and piece of tackle in Lantern Tide.
// Data only: the fight, the renderer and the shop all read from these tables,
// so changing a species' habits is a one-line edit here.

export const SPOTS = [
  { id: 'pier', name: 'Old Pier', blurb: 'Shallow posts, honest perch, gulls for company.', depth: 0.35 },
  { id: 'reef', name: 'Coral Reef', blurb: 'Warm shallows over coral; snappers patrol the drop.', depth: 0.6 },
  { id: 'cove', name: 'Lighthouse Cove', blurb: 'Deep cold water under the beam. Lanternfish rise at night.', depth: 1.0 },
];

export const TIMES = [
  { id: 'dawn', name: 'Dawn', blurb: 'First light; surface feeders wake hungry.' },
  { id: 'noon', name: 'Noon', blurb: 'Bright and lazy; reef fish hold in the shade.' },
  { id: 'dusk', name: 'Dusk', blurb: 'The golden hour — everything feeds at once.' },
  { id: 'night', name: 'Night', blurb: 'Only lanterns, eels and things with their own light.' },
];

// shape: slim | deep | round | eel | ray | marlin — fish-art.js draws each differently.
// spots/times: habitat weights. A weight of 0 means the fish never shows there,
// so where and when you cast genuinely changes what can bite.
export const SPECIES = [
  { id: 'shiner', name: 'Sardine Shiner', shape: 'slim', rarity: 'Common', minKg: 0.1, maxKg: 0.6, coinsPerKg: 14,
    body: '#b8d4e8', belly: '#eef7ff', fin: '#7fa8c9', pattern: 'plain', fight: 0.35, surge: 0.3,
    spots: { pier: 10, reef: 4, cove: 2 }, times: { dawn: 8, noon: 6, dusk: 7, night: 1 } },
  { id: 'perch', name: 'Pier Perch', shape: 'deep', rarity: 'Common', minKg: 0.3, maxKg: 1.8, coinsPerKg: 22,
    body: '#e8a34c', belly: '#ffe3b0', fin: '#b96f24', pattern: 'stripes', fight: 0.5, surge: 0.4,
    spots: { pier: 10, reef: 5, cove: 1 }, times: { dawn: 7, noon: 8, dusk: 6, night: 0 } },
  { id: 'snapper', name: 'Coral Snapper', shape: 'deep', rarity: 'Uncommon', minKg: 0.8, maxKg: 4.2, coinsPerKg: 34,
    body: '#e85d75', belly: '#ffc9d2', fin: '#b22e47', pattern: 'spots', fight: 0.75, surge: 0.55,
    spots: { pier: 1, reef: 10, cove: 3 }, times: { dawn: 5, noon: 9, dusk: 7, night: 1 } },
  { id: 'mackerel', name: 'Moon Mackerel', shape: 'slim', rarity: 'Uncommon', minKg: 0.6, maxKg: 3.0, coinsPerKg: 30,
    body: '#3e7cb1', belly: '#d7ecf7', fin: '#24506f', pattern: 'stripes', fight: 0.85, surge: 0.7,
    spots: { pier: 4, reef: 6, cove: 6 }, times: { dawn: 4, noon: 2, dusk: 9, night: 6 } },
  { id: 'grouper', name: 'Reef Grouper', shape: 'round', rarity: 'Rare', minKg: 2.5, maxKg: 11, coinsPerKg: 38,
    body: '#8a6d4b', belly: '#d9c39a', fin: '#5f4a2f', pattern: 'spots', fight: 1.15, surge: 0.45,
    spots: { pier: 0, reef: 9, cove: 4 }, times: { dawn: 3, noon: 8, dusk: 5, night: 2 } },
  { id: 'eel', name: 'Kelp Eel', shape: 'eel', rarity: 'Rare', minKg: 1.2, maxKg: 5.5, coinsPerKg: 44,
    body: '#3f7d4e', belly: '#b7d9a8', fin: '#26512f', pattern: 'plain', fight: 1.0, surge: 0.85,
    spots: { pier: 2, reef: 5, cove: 7 }, times: { dawn: 1, noon: 0, dusk: 5, night: 10 } },
  { id: 'tuna', name: 'Sunscale Tuna', shape: 'slim', rarity: 'Rare', minKg: 4, maxKg: 18, coinsPerKg: 42,
    body: '#274b73', belly: '#cfd8dc', fin: '#f2b134', pattern: 'plain', fight: 1.35, surge: 0.8,
    spots: { pier: 0, reef: 4, cove: 8 }, times: { dawn: 6, noon: 7, dusk: 8, night: 0 } },
  { id: 'ray', name: 'Dusk Ray', shape: 'ray', rarity: 'Epic', minKg: 3, maxKg: 14, coinsPerKg: 55,
    body: '#6b5b95', belly: '#d8cfee', fin: '#463a66', pattern: 'spots', fight: 1.25, surge: 0.5,
    spots: { pier: 0, reef: 6, cove: 6 }, times: { dawn: 2, noon: 1, dusk: 10, night: 5 } },
  { id: 'lanternfish', name: 'Abyss Lanternfish', shape: 'round', rarity: 'Epic', minKg: 0.8, maxKg: 3.6, coinsPerKg: 95,
    body: '#22304a', belly: '#7fd8e8', fin: '#101a2c', pattern: 'glow', fight: 0.95, surge: 0.65,
    spots: { pier: 0, reef: 1, cove: 10 }, times: { dawn: 0, noon: 0, dusk: 2, night: 10 } },
  { id: 'marlin', name: 'Crown Marlin', shape: 'marlin', rarity: 'Legendary', minKg: 12, maxKg: 42, coinsPerKg: 80,
    body: '#1d6f8e', belly: '#e8f4f8', fin: '#f2b134', pattern: 'stripes', fight: 1.8, surge: 0.95,
    spots: { pier: 0, reef: 2, cove: 7 }, times: { dawn: 5, noon: 3, dusk: 7, night: 1 } },
];

// Tackle: three tracks, three tiers each. Every tier changes a real number in
// the cast or the fight — reach, tension headroom, or what the lure attracts.
export const GEAR_TRACKS = [
  { id: 'rod', name: 'Rod', icon: 'rod', tiers: [
    { name: 'Driftwood Rod', cost: 0, reach: 0.72, reelSpeed: 1.0, note: 'Casts to 72% of the cove.' },
    { name: 'Bamboo Rod', cost: 90, reach: 0.88, reelSpeed: 1.25, note: 'Longer cast, faster reel.' },
    { name: 'Lanternwood Rod', cost: 260, reach: 1.0, reelSpeed: 1.55, note: 'Full reach, swift retrieve.' },
  ] },
  { id: 'line', name: 'Line', icon: 'line', tiers: [
    { name: 'Hemp Line', cost: 0, tensionCap: 100, note: 'Snaps if tension maxes out.' },
    { name: 'Braided Line', cost: 80, tensionCap: 128, note: '+28 tension headroom.' },
    { name: 'Moonspun Line', cost: 240, tensionCap: 165, note: '+65 tension headroom.' },
  ] },
  { id: 'lure', name: 'Lure', icon: 'lure', tiers: [
    { name: 'Bread Crumb', cost: 0, biteSpeed: 1.0, rareBoost: 1.0, note: 'Slow bites, common fish.' },
    { name: 'Copper Spoon', cost: 70, biteSpeed: 1.45, rareBoost: 1.8, note: 'Faster bites, rarer fish.' },
    { name: 'Glow Minnow', cost: 220, biteSpeed: 2.0, rareBoost: 3.2, note: 'Quick bites; legends notice.' },
  ] },
];

export const RARITY_COLORS = {
  Common: '#b8c9d4', Uncommon: '#7fd08a', Rare: '#5db9e8', Epic: '#c39bf0', Legendary: '#f2b134',
};

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
