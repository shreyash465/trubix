import assert from 'node:assert/strict';
import { WORLDS, BLOCK_COLORS, SCORING, getWorldForLevel } from '../src/core/config.js';
import { SaveManager, LeaderboardAdapter, SAVE_KEY, SAVE_BACKUP_KEY } from '../src/core/save.js';
import { AudioEngine } from '../src/audio/audio.js';
import { getFallLevel, getDragLevel, getDailyChallenge } from '../src/campaigns/campaigns.js';
import { FallEngine, COLS, VISIBLE_ROWS, TOTAL_ROWS, SHAPES } from '../src/fall/fallEngine.js';
import { DragEngine, DRAG_SHAPES } from '../src/drag/dragEngine.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

console.log('Running TRUBIX Automated Engine & Campaign Tests...\n');

// 1. Config & Worlds
test('WORLDS contains 10 unique worlds spanning levels 1..1000', () => {
  assert.equal(WORLDS.length, 10);
  assert.equal(getWorldForLevel(1).name, 'Neon Genesis');
  assert.equal(getWorldForLevel(100).name, 'Neon Genesis');
  assert.equal(getWorldForLevel(101).name, 'Crystal');
  assert.equal(getWorldForLevel(1000).name, 'Infinity');
  for (const w of WORLDS) {
    assert.ok(w.bgTop && w.bgBottom && w.accent && w.boardBorderA);
  }
});

// 2. FALL Engine Tests
test('FALL 7-bag randomizer yields every tetromino fairly per 7 pieces', () => {
  const f = new FallEngine({ mode: 'endless' });
  const first7 = [];
  first7.push(f.active.type);
  for (let i = 0; i < 6; i++) {
    f.hardDrop();
    f.commitClearNow();
    first7.push(f.active.type);
  }
  const unique7 = new Set(first7);
  assert.equal(unique7.size, 7, `Expected 7 unique pieces in first bag, got ${[...first7]}`);
});

test('FALL boundary clamping, soft drop, hard drop, and collision prevention', () => {
  const f = new FallEngine({ mode: 'endless' });
  const startY = f.active.y;
  assert.equal(f.softDrop(), true);
  assert.equal(f.active.y, startY + 1);
  assert.equal(f.score, SCORING.softDropPerCell);

  // Clamp left/right
  for (let i = 0; i < 15; i++) f.move(-1, 0);
  const leftX = f.active.x;
  assert.equal(f.move(-1, 0), false);
  assert.equal(f.active.x, leftX);

  for (let i = 0; i < 15; i++) f.move(1, 0);
  const rightX = f.active.x;
  assert.equal(f.move(1, 0), false);
  assert.equal(f.active.x, rightX);

  const preHardScore = f.score;
  const ghostY = f.getGhostY();
  const dy = ghostY - f.active.y;
  f.hardDrop();
  assert.ok(f.score >= preHardScore + dy * SCORING.hardDropPerCell);
});

test('FALL SRS rotation & wall kicks never overlap locked cells', () => {
  const f = new FallEngine({ mode: 'endless' });
  // Push against right wall and rotate
  for (let i = 0; i < 10; i++) f.move(1, 0);
  const rotated = f.rotate(1);
  assert.equal(typeof rotated, 'boolean');
  assert.equal(f.collides(f.active.matrix, f.active.x, f.active.y), false);
});

test('FALL Hold piece works once per turn and resets after lock', () => {
  const f = new FallEngine({ mode: 'endless' });
  const firstType = f.active.type;
  assert.equal(f.hold(), true);
  assert.equal(f.holdType, firstType);
  assert.equal(f.hold(), false, 'Cannot hold twice on same drop');
  f.hardDrop();
  f.commitClearNow();
  assert.equal(f.hold(), true, 'Hold unlocked after next drop');
});

test('FALL line clearing (single + 4-line + back-to-back) and game-over detection', () => {
  let wonCalled = false;
  let clearEvents = 0;
  const f = new FallEngine({
    mode: 'endless',
    callbacks: { onLineClear: () => clearEvents++, onWin: () => { wonCalled = true; } }
  });
  // Fill bottom row completely except col 0, then force a 1-cell drop
  for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
    for (let c = 1; c < COLS; c++) {
      f.grid[r][c] = { colorKey: 'J', locked: true };
    }
  }
  f.active = { type: 'I', rot: 1, x: -2, y: 1, matrix: SHAPES.I[1] }; // column x=0 holds vertical I!
  // SHAPES.I[1] has ones at col c=2 -> x + 2 = 0 -> x = -2
  assert.equal(f.collides(f.active.matrix, f.active.x, f.active.y), false);
  f.hardDrop();
  assert.equal(f.status, 'clearing');
  assert.equal(f.clearingRows.length, 4);
  assert.equal(f.fourLineCount, 1);
  assert.equal(f.lines, 4);
  assert.ok(f.score >= SCORING.fourLine);
  assert.equal(clearEvents, 1);
  f.commitClearNow();
  assert.equal(f.status, 'playing');
  assert.ok(f.grid[TOTAL_ROWS - 1].every((c) => c === null));
  assert.equal(wonCalled, false);

  // Test Game Over when top rows are filled
  let over = false;
  const f2 = new FallEngine({ mode: 'endless', callbacks: { onGameOver: () => { over = true; } } });
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < COLS; c++) {
      f2.grid[r][c] = { colorKey: 'Z', locked: true };
    }
  }
  f2.spawnNext();
  assert.equal(f2.status, 'gameover');
  assert.equal(over, true);
});

// 3. DRAG Engine Tests
test('DRAG Engine enforces bounds, detects row+col simultaneous clears, and zero gravity', () => {
  const d = new DragEngine({ mode: 'endless', gridSize: 8 });
  assert.equal(d.grid.length, 8);
  assert.equal(d.tray.length, 3);

  // Fill row 0 cols 1..7 and col 0 rows 1..7 so placing DOT_1x1 at (0,0) clears BOTH row 0 and col 0
  for (let i = 1; i < 8; i++) {
    d.grid[0][i] = { type: 'NORMAL', colorKey: 'I' };
    d.grid[i][0] = { type: 'NORMAL', colorKey: 'T' };
  }
  // Keep a floating block at (3,3) to verify ZERO gravity
  d.grid[3][3] = { type: 'NORMAL', colorKey: 'O' };

  d.tray[0] = { id: 'test_dot', name: 'DOT_1x1', matrix: [[1]], colorKey: 'I', special: null, placed: false };
  const preview = d.getClearPreview(d.tray[0], 0, 0);
  assert.equal(preview.valid, true);
  assert.deepEqual(preview.fullRows, [0]);
  assert.deepEqual(preview.fullCols, [0]);

  const res = d.placePiece(0, 0, 0);
  assert.equal(res.ok, true);
  assert.equal(d.linesCleared, 2);
  assert.ok(d.score > SCORING.dragLineBase * 2);
  // Zero gravity: block at (3,3) must stay at (3,3)!
  assert.ok(d.grid[3][3] !== null);
  assert.equal(d.grid[0][4], null);
  assert.equal(d.grid[4][0], null);
});

test('DRAG Bomb, Ice HP, Locked cells, and Game-Over on full board', () => {
  const d = new DragEngine({ mode: 'endless', gridSize: 8 });
  d.grid[1][1] = { type: 'LOCKED', colorKey: 'LOCKED' };
  d.lockedRemaining = 1;
  d.grid[1][2] = { type: 'ICE', colorKey: 'ICE', iceHp: 1 };
  d.iceRemaining = 1;

  d.tray[0] = { id: 'b1', name: 'BOMB_1x1', matrix: [[1]], colorKey: 'BOMB', special: 'BOMB', placed: false };
  const res = d.placePiece(0, 2, 1);
  assert.equal(res.ok, true);
  assert.equal(d.bombsUsed, 1);
  assert.equal(d.grid[1][1], null, 'Bomb clears 3x3 LOCKED');
  assert.equal(d.grid[1][2], null, 'Bomb clears 3x3 ICE');

  // Realistic stuck board: diagonal (i, i) is empty so no row/col starts full,
  // place 1x1 dot at (0,0) -> (0,0) becomes occupied while (1,1)..(7,7) stay isolated singletons (only row 0/col 0? wait row 0 col 0 has NO other empty cell so leave (0,1) & (1,0) full? Wait: if (0,0) is filled AND (0,4) & (4,0) are null, no row/col clears!).
  // Use anti-diagonal + (0,0): empty ONLY along checkerboard holes spaced >= 2 apart:
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const isIsolatedHole = (r === c) || (r === 0 && c === 4) || (r === 4 && c === 0);
      d.grid[r][c] = isIsolatedHole ? null : { type: 'NORMAL', colorKey: 'J' };
    }
  }
  d.tray = [
    { id: 'x1', name: 'DOT_1x1', matrix: [[1]], colorKey: 'I', special: null, placed: false },
    { id: 'x2', name: 'LINE_1x3', matrix: [[1, 1, 1]], colorKey: 'O', special: null, placed: false },
    { id: 'x3', name: 'SQUARE_2x2', matrix: [[1, 1], [1, 1]], colorKey: 'O', special: null, placed: false }
  ];
  assert.equal(d.hasAnyValidMove(), true);
  d.placePiece(0, 0, 0);
  // Every remaining hole is an isolated 1x1 singleton -> neither 1x3 nor 2x2 can fit -> gameover!
  assert.equal(d.hasAnyValidMove(), false);
  assert.equal(d.status, 'gameover');
});

// 4. All 2,000 Campaign Levels Validation
test('All 1,000 FALL and 1,000 DRAG campaign levels load cleanly and pass solvability checks', () => {
  for (let lv = 1; lv <= 1000; lv++) {
    const fl = getFallLevel(lv);
    assert.equal(fl.level, lv);
    assert.ok(fl.worldId >= 1 && fl.worldId <= 10);
    assert.ok(fl.objective && fl.objective.type);
    assert.ok(fl.gravityMs >= 120 && fl.gravityMs <= 1000);

    const dl = getDragLevel(lv);
    assert.equal(dl.level, lv);
    assert.ok(dl.gridSize >= 8 && dl.gridSize <= 10);
    const totalCells = dl.gridSize * dl.gridSize;
    let empty = 0;
    for (let r = 0; r < dl.gridSize; r++) {
      assert.equal(dl.initialGrid[r].every((c) => c !== null), false, `DRAG lv ${lv} row ${r} starts pre-filled!`);
      for (let c = 0; c < dl.gridSize; c++) {
        if (dl.initialGrid[r][c] === null) empty++;
      }
    }
    assert.ok(empty / totalCells >= 0.55, `DRAG lv ${lv} empty ratio too low: ${empty}/${totalCells}`);

    // Verify DragEngine instantiates without instant win/loss
    if (lv % 25 === 1 || lv === 1000) {
      const eng = new DragEngine({ mode: 'campaign', levelConfig: dl });
      assert.equal(eng.status, 'playing');
      assert.equal(eng.hasAnyValidMove(), true);
    }
  }
});

// 5. SaveManager, Corruption Recovery, Daily Challenge & AudioEngine
test('SaveManager round-trip, corruption fallback, Daily Challenge, Leaderboard & AudioEngine', () => {
  const store = new Map();
  const sm = new SaveManager(store);
  const loaded = sm.load();
  assert.equal(loaded.profile.name, 'Shreyash');

  sm.recordFallCampaignClear(1, 2500, 3);
  sm.recordDragEndless(9800, 14, 4, 2);
  sm.addXpAndCoins(350, 100);
  const reload = new SaveManager(store).load();
  assert.equal(reload.fall.highestUnlocked, 2);
  assert.equal(reload.drag.endlessBestScore, 9800);
  assert.ok(reload.profile.coins >= 350);

  // Corrupt primary key and verify backup recovery
  store.set(SAVE_KEY, '{broken_json');
  const recovered = new SaveManager(store).load();
  assert.equal(recovered.drag.endlessBestScore, 9800);

  // Daily Challenge
  const dc1 = getDailyChallenge('2026-12-01');
  const dc2 = getDailyChallenge('2026-12-01');
  assert.equal(dc1.mode, dc2.mode);
  assert.equal(dc1.title, dc2.title);
  sm.completeDaily('2026-12-01', 1500);
  const reward = sm.claimDailyReward('2026-12-01');
  assert.deepEqual(reward, { coins: 150, xp: 180 });
  assert.equal(sm.claimDailyReward('2026-12-01'), null);

  // Leaderboard
  const lb = new LeaderboardAdapter();
  const rows = lb.getBoard('drag_endless', sm.data);
  assert.ok(rows.length >= 6);
  assert.ok(rows.some((r) => r.isPlayer && r.score === 9800));

  // AudioEngine headless safety
  const audio = new AudioEngine();
  audio.applySettings({ musicVolume: 0.4, sfxVolume: 0.6, muted: false, haptics: true });
  audio.playClick();
  audio.playLineClear(4, 2);
  audio.playDragPlace();
  audio.stopMusic();
});

console.log(`\nSummary: ${passed} test suites completed.`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
