import { WORLDS, getWorldForLevel } from '../core/config.js';

/**
 * TRUBIX v1.1.0 — SHAPE THE FLOW
 * src/campaigns/campaigns.js
 */

// --- Constants & Config ---

const FALL_LEVELS = 1000;
const DRAG_LEVELS = 1000;
const DRAG_GRID_SIZES = [8, 8, 9, 9, 9, 10, 10, 10, 10, 10]; // World 1-10 grid sizes

// --- 1. Seeded Random (Mulberry32) ---

function seededRandom(seed) {
  let state = seed | 0;
  return function() {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- 2. String Hash (FNV-1a) ---

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// --- 3. Get Fall Level ---

function getFallLevel(levelNum) {
  // Clamp level
  levelNum = Math.max(1, Math.min(FALL_LEVELS, levelNum));
  
  const world = getWorldForLevel(levelNum);
  const localLevel = ((levelNum - 1) % 100) + 1;
  
  // Difficulty Tier Calculation
  let difficultyTier = 'Novice';
  if (levelNum > 900) difficultyTier = 'Infinity';
  else if (levelNum > 750) difficultyTier = 'Grandmaster';
  else if (levelNum > 550) difficultyTier = 'Master';
  else if (levelNum > 350) difficultyTier = 'Expert';
  else if (levelNum > 150) difficultyTier = 'Adept';
  else if (levelNum > 50) difficultyTier = 'Apprentice';

  // Title Generation
  let title = `${world.name} ${localLevel}`;
  if (localLevel === 25) title = `${world.name} Trial`;
  if (localLevel === 50) title = `${world.name} Core`;
  if (localLevel === 75) title = `${world.name} Rift`;
  if (localLevel === 100) title = `${world.name} Apex`;

  // Objective Generation
  let objective = {};
  const rng = seededRandom(levelNum);
  const r = rng();

  // Determine objective type based on level progression and randomness
  if (localLevel % 10 === 0) {
    // Milestone levels: Score or Time Limit
    if (r < 0.5) {
      objective = { type: 'score', target: Math.floor(800 + (levelNum * 25)) };
    } else {
      objective = { type: 'timeLimit', lines: Math.floor(4 + (levelNum / 20)), timeLimitSec: Math.max(60, 150 - Math.floor(levelNum / 10)) };
    }
  } else if (localLevel % 5 === 0) {
    // Quasi-milestone: Combo or Four Lines
    if (r < 0.5) {
      objective = { type: 'combo', target: Math.min(5, 2 + Math.floor(levelNum / 200)) };
    } else {
      objective = { type: 'fourLines', target: Math.min(6, 1 + Math.floor(levelNum / 150)) };
    }
  } else if (localLevel % 3 === 0) {
    // Move Limit
    objective = { type: 'moveLimit', lines: Math.floor(4 + (levelNum / 25)), moveLimit: Math.max(25, 75 - Math.floor(levelNum / 20)) };
  } else if (localLevel % 2 === 0) {
    // Score
    objective = { type: 'score', target: Math.floor(800 + (levelNum * 25)) };
  } else {
    // Lines
    objective = { type: 'lines', target: Math.floor(4 + (levelNum / 20)) };
  }

  // Gravity Scaling (Smooth Low-to-High Progression)
  // 1000ms -> 650ms -> 380ms -> 190ms -> 120ms
  let gravityMs;
  if (levelNum <= 100) {
    gravityMs = 1000 - (levelNum * 3.5);
  } else if (levelNum <= 400) {
    gravityMs = 650 - ((levelNum - 100) * 0.9);
  } else if (levelNum <= 800) {
    gravityMs = 380 - ((levelNum - 400) * 0.475);
  } else {
    gravityMs = 190 - ((levelNum - 800) * 0.35);
  }
  gravityMs = Math.max(120, Math.floor(gravityMs));

  // Garbage Rows (World 1 is 0, scales up)
  let garbageRows = 0;
  if (world.id > 1) {
    // Boss levels (100, 75, 50, 25) get more garbage
    const isBoss = localLevel === 100 || localLevel === 75 || localLevel === 50 || localLevel === 25;
    const baseGarbage = Math.min(5, Math.floor((world.id - 1) / 2));
    garbageRows = isBoss ? Math.min(5, baseGarbage + 1) : baseGarbage;
  }

  // Star Thresholds
  let starThresholds = {};
  if (objective.type === 'score') {
    starThresholds = {
      one: objective.target,
      two: Math.round(objective.target * 1.35),
      three: Math.round(objective.target * 1.75)
    };
  } else if (objective.type === 'lines' || objective.type === 'timeLimit') {
    // For lines/time, thresholds are based on line count (simplified)
    const targetLines = objective.type === 'lines' ? objective.target : objective.lines;
    starThresholds = {
      one: targetLines,
      two: Math.round(targetLines * 1.35),
      three: Math.round(targetLines * 1.75)
    };
  } else if (objective.type === 'moveLimit') {
    // For move limit, thresholds are based on remaining moves (simplified)
    const targetMoves = objective.moveLimit;
    starThresholds = {
      one: targetMoves,
      two: Math.round(targetMoves * 0.85),
      three: Math.round(targetMoves * 0.75)
    };
  } else {
    // Default fallback for combo/fourLines
    starThresholds = { one: 1, two: 2, three: 3 };
  }

  // Reward Coins
  const rewardCoins = 25 + world.id * 5 + (localLevel % 10 === 0 ? 50 : 0);

  return {
    level: levelNum,
    worldId: world.id,
    world: world,
    localLevel: localLevel,
    title: title,
    objective: objective,
    gravityMs: gravityMs,
    garbageRows: garbageRows,
    starThresholds: starThresholds,
    rewardCoins: rewardCoins,
    difficultyTier: difficultyTier
  };
}

// --- 4. Get Drag Level ---

function getDragLevel(levelNum) {
  // Clamp level
  levelNum = Math.max(1, Math.min(DRAG_LEVELS, levelNum));
  
  const world = getWorldForLevel(levelNum);
  const localLevel = ((levelNum - 1) % 100) + 1;
  
  // Grid Size
  const gridSize = DRAG_GRID_SIZES[world.id - 1] || 10;

  // Title
  let title = `${world.name} ${localLevel}`;
  if (localLevel === 25) title = `${world.name} Trial`;
  if (localLevel === 50) title = `${world.name} Core`;
  if (localLevel === 75) title = `${world.name} Rift`;
  if (localLevel === 100) title = `${world.name} Apex`;

  // Objective
  let objective = {};
  const rng = seededRandom(levelNum);
  const r = rng();

  // Determine objective type based on world progression
  if (world.id >= 6 && r < 0.3) {
    objective = { type: 'moveLimit', moveLimit: Math.max(25, 75 - Math.floor(levelNum / 20)) };
  } else if (world.id >= 4 && r < 0.6) {
    objective = { type: 'clearLocked', target: Math.min(10, 1 + Math.floor(levelNum / 100)) };
  } else if (world.id >= 2 && r < 0.8) {
    objective = { type: 'clearIce', target: Math.min(15, 1 + Math.floor(levelNum / 80)) };
  } else {
    objective = { type: 'score', target: Math.floor(1000 + (levelNum * 30)) };
  }

  // Mechanics
  const mechanics = {
    allowIce: world.id >= 2,
    allowBombs: world.id >= 3,
    allowLocked: world.id >= 4,
    allowRainbow: world.id >= 5
  };

  // Initial Grid Generation
  const initialGrid = generateDragGrid(gridSize, objective, mechanics, levelNum);

  // Reward Coins
  const rewardCoins = 25 + world.id * 5 + (localLevel % 10 === 0 ? 50 : 0);

  let difficultyTier = 'Novice';
  if (levelNum > 900) difficultyTier = 'Infinity';
  else if (levelNum > 750) difficultyTier = 'Grandmaster';
  else if (levelNum > 550) difficultyTier = 'Master';
  else if (levelNum > 350) difficultyTier = 'Expert';
  else if (levelNum > 150) difficultyTier = 'Adept';
  else if (levelNum > 50) difficultyTier = 'Apprentice';

  return {
    level: levelNum,
    worldId: world.id,
    world: world,
    localLevel: localLevel,
    title: title,
    gridSize: gridSize,
    objective: objective,
    mechanics: mechanics,
    initialGrid: initialGrid,
    rewardCoins: rewardCoins,
    difficultyTier: difficultyTier
  };
}

// --- Helper: Generate Drag Grid ---

function generateDragGrid(size, objective, mechanics, seed) {
  const rng = seededRandom(seed);
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  
  // Occupancy tracking
  let occupiedCount = 0;
  // Ensure >= 60% empty open space (max 40% occupied)
  const maxOccupied = Math.floor(size * size * 0.40);
  
  // Colors
  const colors = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  
  // Helper to place a block
  const placeBlock = (x, y, type, colorKey, extra = {}) => {
    if (x >= 0 && x < size && y >= 0 && y < size && grid[y][x] === null) {
      grid[y][x] = { type: type, colorKey: colorKey, ...extra };
      occupiedCount++;
      return true;
    }
    return false;
  };

  // Place blocks until max occupancy or no more valid spots
  while (occupiedCount < maxOccupied) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    
    if (grid[y][x] !== null) continue;
    
    const colorKey = colors[Math.floor(rng() * colors.length)];
    let type = 'NORMAL';
    let extra = {};
    
    // Add special types based on mechanics and objective
    if (mechanics.allowIce && rng() < 0.1) {
      type = 'ICE';
      extra.iceHp = Math.floor(rng() * 2) + 1;
    } else if (mechanics.allowLocked && rng() < 0.05) {
      type = 'LOCKED';
    }
    
    placeBlock(x, y, type, colorKey, extra);
  }

  // Carve two guaranteed open 3x3 pockets (top-left area and bottom-right area)
  const pocket1 = { x: Math.min(size - 3, Math.floor(rng() * 2)), y: Math.min(size - 3, Math.floor(rng() * 2)) };
  const pocket2 = { x: Math.max(0, size - 3 - Math.floor(rng() * 2)), y: Math.max(0, size - 3 - Math.floor(rng() * 2)) };
  const inPocket = (px, py) =>
    (px >= pocket1.x && px < pocket1.x + 3 && py >= pocket1.y && py < pocket1.y + 3) ||
    (px >= pocket2.x && px < pocket2.x + 3 && py >= pocket2.y && py < pocket2.y + 3);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inPocket(x, y) && grid[y][x] !== null) {
        grid[y][x] = null;
        occupiedCount--;
      }
    }
  }

  // Guarantee objective-specific cells outside the carved pockets
  if (objective.type === 'clearIce') {
    let iceCount = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y][x] && grid[y][x].type === 'ICE') iceCount++;
      }
    }
    let guard = 0;
    while (iceCount < objective.target && guard++ < 500) {
      const x = Math.floor(rng() * size);
      const y = Math.floor(rng() * size);
      if (!inPocket(x, y) && grid[y][x]?.type !== 'ICE') {
        if (grid[y][x] === null) occupiedCount++;
        grid[y][x] = { type: 'ICE', colorKey: 'I', iceHp: 1 };
        iceCount++;
      }
    }
  }

  if (objective.type === 'clearLocked') {
    let lockedCount = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y][x] && grid[y][x].type === 'LOCKED') lockedCount++;
      }
    }
    let guard = 0;
    while (lockedCount < objective.target && guard++ < 500) {
      const x = Math.floor(rng() * size);
      const y = Math.floor(rng() * size);
      if (!inPocket(x, y) && grid[y][x]?.type !== 'LOCKED') {
        if (grid[y][x] === null) occupiedCount++;
        grid[y][x] = { type: 'LOCKED', colorKey: 'LOCKED' };
        lockedCount++;
      }
    }
  }

  // Prevent any starting row or column from starting completely full
  for (let i = 0; i < size; i++) {
    if (grid[i].every((c) => c !== null)) {
      const rx = (i + 3) % size;
      if (grid[i][rx]?.type === 'NORMAL') grid[i][rx] = null;
      else grid[i][(i + 4) % size] = null;
    }
    if (grid.every((row) => row[i] !== null)) {
      const ry = (i + 3) % size;
      if (grid[ry][i]?.type === 'NORMAL') grid[ry][i] = null;
      else grid[(i + 4) % size][i] = null;
    }
  }

  return grid;
}

// --- 5. Get Daily Challenge ---

function getDailyChallenge(dateStr) {
  const today = dateStr || new Date().toISOString().split('T')[0];
  const dateKey = today;
  
  // Determine mode based on date hash
  const dayHash = hashString(dateKey);
  const mode = (dayHash % 2 === 0) ? 'fall' : 'drag';
  
  let title, description, config;
  
  if (mode === 'fall') {
    title = `Daily Fall: ${today}`;
    description = `Clear ${10 + (dayHash % 20)} lines in 100 seconds!`;
    config = {
      level: 1,
      worldId: 1,
      world: WORLDS[0],
      localLevel: 1,
      title: title,
      objective: { type: 'timeLimit', lines: 10 + (dayHash % 20), timeLimitSec: 100 },
      gravityMs: 500,
      garbageRows: 0,
      starThresholds: { one: 10, two: 15, three: 20 },
      rewardCoins: 150
    };
  } else {
    title = `Daily Drag: ${today}`;
    description = `Score ${500 + (dayHash % 1000)} points on a 9x9 grid!`;
    config = {
      level: 1,
      worldId: 1,
      world: WORLDS[0],
      localLevel: 1,
      title: title,
      gridSize: 9,
      objective: { type: 'score', target: 500 + (dayHash % 1000) },
      mechanics: { allowIce: false, allowBombs: false, allowLocked: false, allowRainbow: false },
      initialGrid: Array.from({ length: 9 }, () => Array(9).fill(null)),
      rewardCoins: 150
    };
  }
  
  return {
    dateKey: dateKey,
    mode: mode,
    title: title,
    description: description,
    config: config,
    rewardCoins: 150,
    rewardXp: 180
  };
}

// --- Exports ---

export {
  seededRandom,
  hashString,
  getFallLevel,
  getDragLevel,
  getDailyChallenge,
  getWorldForLevel
};
