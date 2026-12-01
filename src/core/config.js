// src/core/config.js
// TRUBIX — SHAPE THE FLOW by AENROX STUDIOS

export const WORLDS = [
  {
    id: 1,
    name: 'Neon Genesis',
    tagline: 'Where the Flow Begins',
    startLevel: 1,
    endLevel: 100,
    bgTop: '#070a18',
    bgBottom: '#101738',
    nebulaA: '#00e5ff',
    nebulaB: '#e040fb',
    crystalLeft: '#ffab00',
    crystalRight: '#00e5ff',
    accent: '#00e5ff',
    secondary: '#e040fb',
    highlight: '#ffab00',
    gridLine: '#1a2340',
    boardBorderA: '#00e5ff',
    boardBorderB: '#e040fb',
    particleColor: '#00e5ff',
    unlockReward: 'Cyan Neon Skin'
  },
  {
    id: 2,
    name: 'Crystal',
    tagline: 'Crystallize Your Legacy',
    startLevel: 101,
    endLevel: 200,
    bgTop: '#0c0820',
    bgBottom: '#1b1042',
    nebulaA: '#64ffda',
    nebulaB: '#b388ff',
    crystalLeft: '#ff80ab',
    crystalRight: '#64ffda',
    accent: '#64ffda',
    secondary: '#b388ff',
    highlight: '#ff80ab',
    gridLine: '#241550',
    boardBorderA: '#64ffda',
    boardBorderB: '#b388ff',
    particleColor: '#b388ff',
    unlockReward: 'Amethyst Skin'
  },
  {
    id: 3,
    name: 'Cyber City',
    tagline: 'Neon Nights',
    startLevel: 201,
    endLevel: 300,
    bgTop: '#060d14',
    bgBottom: '#0d2238',
    nebulaA: '#00f0ff',
    nebulaB: '#ff007f',
    crystalLeft: '#ffe600',
    crystalRight: '#00f0ff',
    accent: '#00f0ff',
    secondary: '#ff007f',
    highlight: '#ffe600',
    gridLine: '#132e45',
    boardBorderA: '#00f0ff',
    boardBorderB: '#ff007f',
    particleColor: '#ff007f',
    unlockReward: 'Cyber Skin'
  },
  {
    id: 4,
    name: 'Volcano',
    tagline: 'Erupt the Board',
    startLevel: 301,
    endLevel: 400,
    bgTop: '#160708',
    bgBottom: '#320c10',
    nebulaA: '#ff6d00',
    nebulaB: '#ff1744',
    crystalLeft: '#ffd600',
    crystalRight: '#ff6d00',
    accent: '#ff6d00',
    secondary: '#ff1744',
    highlight: '#ffd600',
    gridLine: '#4a1215',
    boardBorderA: '#ff6d00',
    boardBorderB: '#ff1744',
    particleColor: '#ff1744',
    unlockReward: 'Magma Skin'
  },
  {
    id: 5,
    name: 'Ocean',
    tagline: 'Deep Blue Flow',
    startLevel: 401,
    endLevel: 500,
    bgTop: '#04101e',
    bgBottom: '#092847',
    nebulaA: '#00e5ff',
    nebulaB: '#1de9b6',
    crystalLeft: '#40c4ff',
    crystalRight: '#00e5ff',
    accent: '#00e5ff',
    secondary: '#1de9b6',
    highlight: '#40c4ff',
    gridLine: '#0d3b66',
    boardBorderA: '#00e5ff',
    boardBorderB: '#1de9b6',
    particleColor: '#1de9b6',
    unlockReward: 'Abyss Skin'
  },
  {
    id: 6,
    name: 'Frozen',
    tagline: 'Zero Degree Tactics',
    startLevel: 501,
    endLevel: 600,
    bgTop: '#071324',
    bgBottom: '#122d4f',
    nebulaA: '#84ffff',
    nebulaB: '#e0f7fa',
    crystalLeft: '#82b1ff',
    crystalRight: '#84ffff',
    accent: '#84ffff',
    secondary: '#e0f7fa',
    highlight: '#82b1ff',
    gridLine: '#1a4270',
    boardBorderA: '#84ffff',
    boardBorderB: '#e0f7fa',
    particleColor: '#e0f7fa',
    unlockReward: 'Glacial Skin'
  },
  {
    id: 7,
    name: 'Space',
    tagline: 'Void Walker',
    startLevel: 601,
    endLevel: 700,
    bgTop: '#05040f',
    bgBottom: '#150e36',
    nebulaA: '#7c4dff',
    nebulaB: '#00b0ff',
    crystalLeft: '#ff4081',
    crystalRight: '#7c4dff',
    accent: '#7c4dff',
    secondary: '#00b0ff',
    highlight: '#ff4081',
    gridLine: '#261b52',
    boardBorderA: '#7c4dff',
    boardBorderB: '#00b0ff',
    particleColor: '#00b0ff',
    unlockReward: 'Void Skin'
  },
  {
    id: 8,
    name: 'Quantum',
    tagline: 'Superposition State',
    startLevel: 701,
    endLevel: 800,
    bgTop: '#080c18',
    bgBottom: '#1a1040',
    nebulaA: '#00ffaa',
    nebulaB: '#d500f9',
    crystalLeft: '#00e5ff',
    crystalRight: '#00ffaa',
    accent: '#00ffaa',
    secondary: '#d500f9',
    highlight: '#00e5ff',
    gridLine: '#2a1d5e',
    boardBorderA: '#00ffaa',
    boardBorderB: '#d500f9',
    particleColor: '#d500f9',
    unlockReward: 'Quantum Skin'
  },
  {
    id: 9,
    name: 'Dark Matter',
    tagline: 'Gravity Well',
    startLevel: 801,
    endLevel: 900,
    bgTop: '#040308',
    bgBottom: '#1a0926',
    nebulaA: '#ff2a85',
    nebulaB: '#7c4dff',
    crystalLeft: '#448aff',
    crystalRight: '#ff2a85',
    accent: '#ff2a85',
    secondary: '#7c4dff',
    highlight: '#448aff',
    gridLine: '#33124d',
    boardBorderA: '#ff2a85',
    boardBorderB: '#7c4dff',
    particleColor: '#7c4dff',
    unlockReward: 'Eclipse Skin'
  },
  {
    id: 10,
    name: 'Infinity',
    tagline: 'Beyond the End',
    startLevel: 901,
    endLevel: 1000,
    bgTop: '#09061a',
    bgBottom: '#241046',
    nebulaA: '#ffd740',
    nebulaB: '#00e5ff',
    crystalLeft: '#ff4081',
    crystalRight: '#ffd740',
    accent: '#ffd740',
    secondary: '#00e5ff',
    highlight: '#ff4081',
    gridLine: '#3d1a70',
    boardBorderA: '#ffd740',
    boardBorderB: '#00e5ff',
    particleColor: '#00e5ff',
    unlockReward: 'Astral Skin'
  }
];

export const BLOCK_COLORS = {
  I: {
    fillTop: '#00f0ff',
    fillBottom: '#0088cc',
    glow: '#00f0ff',
    border: '#00b8d4',
    highlight: '#e0ffff',
    name: 'Cyan'
  },
  O: {
    fillTop: '#ffd740',
    fillBottom: '#ff8f00',
    glow: '#ffd740',
    border: '#ffab00',
    highlight: '#fff8e1',
    name: 'Gold'
  },
  T: {
    fillTop: '#e040fb',
    fillBottom: '#8e24aa',
    glow: '#e040fb',
    border: '#d500f9',
    highlight: '#f3e5f5',
    name: 'Magenta'
  },
  S: {
    fillTop: '#00e676',
    fillBottom: '#00a152',
    glow: '#00e676',
    border: '#00c853',
    highlight: '#e0f2f1',
    name: 'Emerald'
  },
  Z: {
    fillTop: '#ff2a85',
    fillBottom: '#c2185b',
    glow: '#ff2a85',
    border: '#d81b60',
    highlight: '#fce4ec',
    name: 'Ruby'
  },
  J: {
    fillTop: '#2979ff',
    fillBottom: '#1565c0',
    glow: '#2979ff',
    border: '#0d47a1',
    highlight: '#e3f2fd',
    name: 'Electric Blue'
  },
  L: {
    fillTop: '#ff9100',
    fillBottom: '#e65100',
    glow: '#ff9100',
    border: '#ff6d00',
    highlight: '#fff3e0',
    name: 'Amber'
  },
  BOMB: {
    fillTop: '#ff3d00',
    fillBottom: '#b71c1c',
    glow: '#ff3d00',
    border: '#d50000',
    highlight: '#fbe9e7',
    name: 'Bomb'
  },
  RAINBOW: {
    fillTop: '#ffffff',
    fillBottom: '#00e5ff',
    glow: '#ffffff',
    border: '#e0e0e0',
    highlight: '#ffffff',
    name: 'Rainbow'
  },
  ICE: {
    fillTop: '#84ffff',
    fillBottom: '#00b8d4',
    glow: '#84ffff',
    border: '#0097a7',
    highlight: '#e0f7fa',
    name: 'Ice'
  },
  LOCKED: {
    fillTop: '#607d8b',
    fillBottom: '#263238',
    glow: '#607d8b',
    border: '#37474f',
    highlight: '#cfd8dc',
    name: 'Locked'
  }
};

export const BLOCK_SKINS = [
  {
    id: 'crystal',
    name: 'Crystal',
    description: 'Faceted glass look with sharp reflections.',
    unlockCost: 500,
    unlockWorld: 1,
    bevelStyle: 'sharp',
    cornerRadiusRatio: 0.1,
    glowBoost: 1.0
  },
  {
    id: 'plasma',
    name: 'Plasma',
    description: 'Soft, glowing energy orb aesthetic.',
    unlockCost: 1500,
    unlockWorld: 3,
    bevelStyle: 'round',
    cornerRadiusRatio: 0.4,
    glowBoost: 1.5
  },
  {
    id: 'solar',
    name: 'Solar',
    description: 'Hot, burning core with intense light.',
    unlockCost: 3000,
    unlockWorld: 5,
    bevelStyle: 'flat',
    cornerRadiusRatio: 0.0,
    glowBoost: 2.0
  },
  {
    id: 'cyber',
    name: 'Cyber',
    description: 'Digital grid texture with neon edges.',
    unlockCost: 5000,
    unlockWorld: 7,
    bevelStyle: 'tech',
    cornerRadiusRatio: 0.05,
    glowBoost: 1.2
  },
  {
    id: 'prism',
    name: 'Prism',
    description: 'Rainbow refraction effect on all blocks.',
    unlockCost: 10000,
    unlockWorld: 10,
    bevelStyle: 'glass',
    cornerRadiusRatio: 0.2,
    glowBoost: 1.8
  }
];

export const BOARD_THEMES = [
  {
    id: 'cosmic',
    name: 'Cosmic',
    unlockCost: 1000,
    unlockWorld: 2,
    bgAlpha: 0.8,
    gridAlpha: 0.3,
    borderStyle: 'dashed'
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    unlockCost: 2500,
    unlockWorld: 4,
    bgAlpha: 0.95,
    gridAlpha: 0.1,
    borderStyle: 'solid'
  },
  {
    id: 'holo',
    name: 'Holographic',
    unlockCost: 4000,
    unlockWorld: 6,
    bgAlpha: 0.6,
    gridAlpha: 0.5,
    borderStyle: 'neon'
  },
  {
    id: 'astral',
    name: 'Astral',
    unlockCost: 8000,
    unlockWorld: 9,
    bgAlpha: 0.7,
    gridAlpha: 0.4,
    borderStyle: 'glow'
  }
];

export const SCORING = {
  single: 100,
  double: 300,
  triple: 500,
  fourLine: 800,
  tSpinBonus: 400,
  backToBackMult: 1.5,
  softDropPerCell: 1,
  hardDropPerCell: 2,
  comboBase: 50,
  dragLineBase: 120,
  dragMultiMult: 1.5,
  dragBombBonus: 150
};

export const ACHIEVEMENTS = [
  { id: 'first_game', title: 'First Flow', description: 'Complete your first game.', rewardCoins: 25, rewardXp: 30, target: 1, statKey: 'gamesPlayed' },
  { id: 'lines_50', title: 'Flow Initiate', description: 'Clear 50 total lines.', rewardCoins: 50, rewardXp: 60, target: 50, statKey: 'totalLines' },
  { id: 'lines_250', title: 'Line Clearer', description: 'Clear 250 total lines.', rewardCoins: 150, rewardXp: 150, target: 250, statKey: 'totalLines' },
  { id: 'lines_1000', title: 'Neon Architect', description: 'Clear 1,000 total lines.', rewardCoins: 400, rewardXp: 350, target: 1000, statKey: 'totalLines' },
  { id: 'four_line_1', title: 'Quad Strike', description: 'Score a 4-line clear in FALL.', rewardCoins: 75, rewardXp: 80, target: 1, statKey: 'totalFourLines' },
  { id: 'four_line_25', title: 'Laser Storm', description: 'Score 25 4-line clears.', rewardCoins: 300, rewardXp: 250, target: 25, statKey: 'totalFourLines' },
  { id: 'combo_3', title: 'Chain Reaction', description: 'Achieve a 3x combo.', rewardCoins: 80, rewardXp: 90, target: 3, statKey: 'maxCombo' },
  { id: 'combo_6', title: 'Flow Master', description: 'Achieve a 6x combo.', rewardCoins: 250, rewardXp: 250, target: 6, statKey: 'maxCombo' },
  { id: 'fall_lv_25', title: 'Genesis Explorer', description: 'Reach FALL Level 25.', rewardCoins: 120, rewardXp: 120, target: 25, statKey: 'fallHighest' },
  { id: 'drag_lv_25', title: 'Tactical Mind', description: 'Reach DRAG Level 25.', rewardCoins: 120, rewardXp: 120, target: 25, statKey: 'dragHighest' },
  { id: 'stars_50', title: 'Starlight Collector', description: 'Earn 50 campaign stars.', rewardCoins: 200, rewardXp: 200, target: 50, statKey: 'totalStars' },
  { id: 'score_50k', title: 'High Voltage', description: 'Accumulate 50,000 total score.', rewardCoins: 300, rewardXp: 300, target: 50000, statKey: 'totalScore' }
];

export const AVATARS = [
  { id: 'cyber_ronin', name: 'Cyber Ronin', emoji: '🥷', accent: '#00e5ff' },
  { id: 'nova_pilot', name: 'Nova Pilot', emoji: '🚀', accent: '#2979ff' },
  { id: 'void_mage', name: 'Void Mage', emoji: '🔮', accent: '#e040fb' },
  { id: 'quantum_ace', name: 'Quantum Ace', emoji: '⚡', accent: '#ffab00' },
  { id: 'crystal_knight', name: 'Crystal Knight', emoji: '🛡️', accent: '#64ffda' },
  { id: 'star_weaver', name: 'Star Weaver', emoji: '🌟', accent: '#ff4081' },
  { id: 'neon_ghost', name: 'Neon Ghost', emoji: '👾', accent: '#00ffaa' },
  { id: 'aenrox_prime', name: 'Aenrox Prime', emoji: '👑', accent: '#ffd740' }
];

export function getWorldById(id) {
  return WORLDS.find((w) => w.id === id) || WORLDS[0];
}

export function getWorldForLevel(level) {
  const clamped = Math.max(1, Math.min(1000, Math.floor(level || 1)));
  const index = Math.floor((clamped - 1) / 100);
  return WORLDS[index] || WORLDS[0];
}
