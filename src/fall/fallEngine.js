import { SCORING } from '../core/config.js';

// --- Constants ---
export const COLS = 10;
export const ROWS = 20;
export const HIDDEN_ROWS = 4;
export const TOTAL_ROWS = ROWS + HIDDEN_ROWS;
export const VISIBLE_ROWS = ROWS;

// --- Tetromino Definitions ---
export const SHAPES = {
  I: {
    0: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    1: [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
    2: [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
    3: [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]
  },
  O: {
    0: [[1,1],[1,1]],
    1: [[1,1],[1,1]],
    2: [[1,1],[1,1]],
    3: [[1,1],[1,1]]
  },
  T: {
    0: [[0,1,0],[1,1,1],[0,0,0]],
    1: [[0,1,0],[0,1,1],[0,1,0]],
    2: [[0,0,0],[1,1,1],[0,1,0]],
    3: [[0,1,0],[1,1,0],[0,1,0]]
  },
  S: {
    0: [[0,1,1],[1,1,0],[0,0,0]],
    1: [[0,1,0],[0,1,1],[0,0,1]],
    2: [[0,0,0],[0,1,1],[1,1,0]],
    3: [[1,0,0],[1,1,0],[0,1,0]]
  },
  Z: {
    0: [[1,1,0],[0,1,1],[0,0,0]],
    1: [[0,0,1],[0,1,1],[0,1,0]],
    2: [[0,0,0],[1,1,0],[0,1,1]],
    3: [[0,1,0],[1,1,0],[1,0,0]]
  },
  J: {
    0: [[1,0,0],[1,1,1],[0,0,0]],
    1: [[0,1,1],[0,1,0],[0,1,0]],
    2: [[0,0,0],[1,1,1],[0,0,1]],
    3: [[0,1,0],[0,1,0],[1,1,0]]
  },
  L: {
    0: [[0,0,1],[1,1,1],[0,0,0]],
    1: [[0,1,0],[0,1,0],[0,1,1]],
    2: [[0,0,0],[1,1,1],[1,0,0]],
    3: [[1,1,0],[0,1,0],[0,1,0]]
  }
};

// SRS Wall Kick Data
const JLSTZ_KICKS = {
  '0>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '1>0': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  '1>2': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  '2>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '2>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  '3>2': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '3>0': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '0>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]]
};

const I_KICKS = {
  '0>1': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
  '1>0': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
  '1>2': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
  '2>1': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
  '2>3': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
  '3>2': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
  '3>0': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
  '0>3': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]]
};

// --- Helper Functions ---
function createGrid() {
  return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(null));
}

function rotateMatrix(matrix, dir) {
  const N = matrix.length;
  const res = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (dir === 1) res[c][N - 1 - r] = matrix[r][c];
      else res[N - 1 - c][r] = matrix[r][c];
    }
  }
  return res;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// --- Main Class ---
export class FallEngine {
  constructor(options = {}) {
    this.mode = options.mode || 'endless';
    this.levelConfig = options.levelConfig || null;
    this.callbacks = options.callbacks || {};

    this.grid = createGrid();
    this.active = null;
    this.holdType = null;
    this.canHold = true;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.fourLineCount = 0;
    this.maxCombo = 0;
    this.piecesPlaced = 0;
    this.elapsedSec = 0;
    this.paused = false;
    this.status = 'playing';

    this.clearingRows = [];
    this.clearTimer = 0;

    this.gravityAccumulator = 0;
    this.lockDelayAccumulator = 0;
    this.lockDelay = 500;
    this.lockResets = 0;

    this.bag = [];
    this.refillBag();
    this._seedGarbageRows();
    this.spawnNext();
  }

  _seedGarbageRows() {
    const gRows = this.levelConfig?.garbageRows || 0;
    if (gRows <= 0) return;
    const keys = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    const seedBase = (this.levelConfig?.level || 1) * 97;
    for (let i = 0; i < gRows; i++) {
      const r = TOTAL_ROWS - 1 - i;
      const holeA = (seedBase + i * 3) % COLS;
      const holeB = (holeA + 4 + i) % COLS;
      for (let c = 0; c < COLS; c++) {
        if (c === holeA || c === holeB) continue;
        this.grid[r][c] = { colorKey: keys[(c + i + seedBase) % keys.length], locked: true };
      }
    }
  }

  refillBag() {
    const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    this.bag = shuffleArray([...types]);
  }

  getNextPiece() {
    if (this.bag.length === 0) this.refillBag();
    return this.bag.shift();
  }

  spawnNext() {
    if (this.queue.length < 4) {
      while (this.queue.length < 4) this.queue.push(this.getNextPiece());
    }
    const type = this.queue.shift();
    const matrix = SHAPES[type][0];
    const startX = Math.floor((COLS - matrix[0].length) / 2);
    const startY = type === 'I' ? 1 : 2;

    this.active = {
      type,
      rot: 0,
      x: startX,
      y: startY,
      matrix
    };

    this.canHold = true;
    this.lockDelayAccumulator = 0;
    this.lockResets = 0;
    this.gravityAccumulator = 0;

    if (this.collides(this.active.matrix, this.active.x, this.active.y)) {
      this.status = 'gameover';
      if (this.callbacks.onGameOver) this.callbacks.onGameOver();
    }
  }

  getVisibleGrid() {
    return this.grid.slice(HIDDEN_ROWS);
  }

  collides(matrix, x, y) {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c] !== 0) {
          const newX = x + c;
          const newY = y + r;
          if (newX < 0 || newX >= COLS || newY >= TOTAL_ROWS) return true;
          if (newY >= 0 && this.grid[newY][newX] !== null) return true;
        }
      }
    }
    return false;
  }

  move(dx, dy) {
    if (!this.active || this.status !== 'playing') return false;
    const newX = this.active.x + dx;
    const newY = this.active.y + dy;

    if (!this.collides(this.active.matrix, newX, newY)) {
      this.active.x = newX;
      this.active.y = newY;
      if (dy === 0) {
        if (this.lockResets < 15) {
          this.lockDelayAccumulator = 0;
          this.lockResets++;
        }
      }
      if (this.callbacks.onMove) this.callbacks.onMove({ dx, dy });
      return true;
    }
    return false;
  }

  rotate(dir = 1) {
    if (!this.active || this.status !== 'playing') return false;
    const newRot = (this.active.rot + dir + 4) % 4;
    const newMatrix = SHAPES[this.active.type][newRot];
    const kickKey = `${this.active.rot}>${newRot}`;
    const kicks = this.active.type === 'I' ? I_KICKS[kickKey] : JLSTZ_KICKS[kickKey];

    for (const [kx, ky] of kicks) {
      const newX = this.active.x + kx;
      const newY = this.active.y - ky;
      if (!this.collides(newMatrix, newX, newY)) {
        this.active.matrix = newMatrix;
        this.active.rot = newRot;
        this.active.x = newX;
        this.active.y = newY;
        if (this.callbacks.onRotate) this.callbacks.onRotate({ dir });
        return true;
      }
    }
    return false;
  }

  softDrop() {
    if (!this.move(0, 1)) return false;
    this.score += SCORING.softDropPerCell;
    this.gravityAccumulator = 0;
    return true;
  }

  getGhostY() {
    if (!this.active) return 0;
    let ghostY = this.active.y;
    while (!this.collides(this.active.matrix, this.active.x, ghostY + 1)) {
      ghostY++;
    }
    return ghostY;
  }

  hardDrop() {
    if (!this.active || this.status !== 'playing') return false;
    const startY = this.active.y;
    const ghostY = this.getGhostY();
    const widthCells = this.active.matrix[0].length;
    const pieceType = this.active.type;
    const colX = this.active.x;
    this.active.y = ghostY;
    this.score += Math.max(0, ghostY - startY) * SCORING.hardDropPerCell;
    if (this.callbacks.onHardDrop) {
      this.callbacks.onHardDrop({ startY: startY - HIDDEN_ROWS, endY: ghostY - HIDDEN_ROWS, col: colX, widthCells, piece: pieceType });
    }
    this.lockPiece();
    return true;
  }

  hold() {
    if (!this.active || !this.canHold || this.status !== 'playing') return false;
    const currentType = this.active.type;
    if (this.holdType === null) {
      this.holdType = currentType;
      this.spawnNext();
    } else {
      const temp = this.holdType;
      this.holdType = currentType;
      this.active = {
        type: temp,
        rot: 0,
        x: Math.floor((COLS - SHAPES[temp][0][0].length) / 2),
        y: temp === 'I' ? 1 : 2,
        matrix: SHAPES[temp][0]
      };
      this.lockDelayAccumulator = 0;
      this.lockResets = 0;
    }
    this.canHold = false;
    if (this.callbacks.onHold) this.callbacks.onHold({ type: this.holdType });
    return true;
  }

  lockPiece() {
    const placedType = this.active.type;
    for (let r = 0; r < this.active.matrix.length; r++) {
      for (let c = 0; c < this.active.matrix[r].length; c++) {
        if (this.active.matrix[r][c] !== 0) {
          const gridY = this.active.y + r;
          const gridX = this.active.x + c;
          if (gridY >= 0 && gridY < TOTAL_ROWS) {
            this.grid[gridY][gridX] = { colorKey: placedType, locked: true };
          }
        }
      }
    }
    this.piecesPlaced++;
    if (this.callbacks.onLand) this.callbacks.onLand({ piece: placedType });
    this.active = null;
    this.detectLines();
  }

  detectLines() {
    const fullRows = [];
    for (let r = 0; r < TOTAL_ROWS; r++) {
      if (this.grid[r].every(cell => cell !== null)) {
        fullRows.push(r);
      }
    }

    if (fullRows.length > 0) {
      this.status = 'clearing';
      this.clearingRows = fullRows;
      this.clearTimer = 220;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      let baseScore = 0;
      if (fullRows.length === 1) {
        baseScore = SCORING.single;
        this.backToBack = false;
      } else if (fullRows.length === 2) {
        baseScore = SCORING.double;
        this.backToBack = false;
      } else if (fullRows.length === 3) {
        baseScore = SCORING.triple;
        this.backToBack = false;
      } else if (fullRows.length >= 4) {
        baseScore = SCORING.fourLine;
        this.fourLineCount++;
        if (this.backToBack) baseScore = Math.round(baseScore * SCORING.backToBackMult);
        this.backToBack = true;
      }

      const comboPts = this.combo > 0 ? this.combo * SCORING.comboBase * this.level : 0;
      const gained = baseScore * this.level + comboPts;
      this.score += gained;
      this.lines += fullRows.length;

      if (this.mode === 'endless') {
        const prevLv = this.level;
        this.level = 1 + Math.floor(this.lines / 10);
        if (this.level > prevLv && this.callbacks.onLevelUp) {
          this.callbacks.onLevelUp({ level: this.level });
        }
      }

      if (this.callbacks.onLineClear) {
        this.callbacks.onLineClear({
          rows: fullRows.map((r) => r - HIDDEN_ROWS),
          count: fullRows.length,
          score: gained,
          combo: this.combo + 1
        });
      }
    } else {
      this.combo = -1;
      if (!this._checkEndConditions()) {
        this.spawnNext();
      }
    }
  }

  _checkEndConditions() {
    if ((this.mode !== 'campaign' && this.mode !== 'daily') || !this.levelConfig?.objective) return false;
    const obj = this.levelConfig.objective;
    let won = false;
    if (obj.type === 'lines' && this.lines >= obj.target) won = true;
    else if (obj.type === 'score' && this.score >= obj.target) won = true;
    else if (obj.type === 'fourLines' && this.fourLineCount >= obj.target) won = true;
    else if (obj.type === 'combo' && this.maxCombo + 1 >= obj.target) won = true;
    else if (obj.type === 'timeLimit' && this.lines >= obj.lines) won = true;
    else if (obj.type === 'moveLimit' && this.lines >= obj.lines) won = true;

    if (won) {
      this.status = 'won';
      if (this.callbacks.onWin) this.callbacks.onWin({ score: this.score, lines: this.lines });
      return true;
    }
    if (obj.type === 'timeLimit' && this.elapsedSec >= obj.timeLimitSec) {
      this.status = 'gameover';
      if (this.callbacks.onGameOver) this.callbacks.onGameOver({ reason: 'time' });
      return true;
    }
    if (obj.type === 'moveLimit' && this.piecesPlaced >= obj.moveLimit) {
      this.status = 'gameover';
      if (this.callbacks.onGameOver) this.callbacks.onGameOver({ reason: 'moves' });
      return true;
    }
    return false;
  }

  finishLineClear() {
    if (this.clearingRows.length === 0) return;

    for (const r of this.clearingRows) {
      this.grid.splice(r, 1);
      this.grid.unshift(Array(COLS).fill(null));
    }
    this.clearingRows = [];
    this.status = 'playing';
    this.clearTimer = 0;

    if (!this._checkEndConditions()) {
      this.spawnNext();
    }
  }

  commitClearNow() {
    if (this.status === 'clearing') {
      this.finishLineClear();
    }
  }

  update(dtMs) {
    if (this.paused || this.status === 'gameover' || this.status === 'won') return;

    this.elapsedSec += dtMs / 1000;

    if (this.status === 'clearing') {
      this.clearTimer -= dtMs;
      if (this.clearTimer <= 0) {
        this.finishLineClear();
      }
      return;
    }

    if (this._checkEndConditions()) return;
    if (!this.active) return;

    // Gravity (campaign gravityMs or endless scaling)
    const gravitySpeed = (this.mode !== 'endless' && this.levelConfig?.gravityMs)
      ? Math.max(85, this.levelConfig.gravityMs)
      : Math.max(70, 820 - (this.level - 1) * 55);
    this.gravityAccumulator += dtMs;
    if (this.gravityAccumulator >= gravitySpeed) {
      this.move(0, 1);
      this.gravityAccumulator = 0;
    }

    // Lock Delay
    if (this.collides(this.active.matrix, this.active.x, this.active.y + 1)) {
      this.lockDelayAccumulator += dtMs;
      if (this.lockDelayAccumulator >= this.lockDelay) {
        this.lockPiece();
      }
    } else {
      this.lockDelayAccumulator = 0;
    }
  }
}
