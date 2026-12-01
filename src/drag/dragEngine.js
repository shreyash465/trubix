import { SCORING } from '../core/config.js';

/**
 * Comprehensive dictionary of polyominoes and special shapes for TRUBIX.
 */
export const DRAG_SHAPES = {
  // Monomino
  'DOT_1x1': { matrix: [[1]], colorKey: 'I' },
  
  // Dominoes
  'LINE_1x2': { matrix: [[1, 1]], colorKey: 'T' },
  'LINE_2x1': { matrix: [[1], [1]], colorKey: 'T' },
  
  // Trominoes
  'LINE_1x3': { matrix: [[1, 1, 1]], colorKey: 'O' },
  'LINE_3x1': { matrix: [[1], [1], [1]], colorKey: 'O' },
  'SQUARE_2x2': { matrix: [[1, 1], [1, 1]], colorKey: 'O' },
  'L_3_1': { matrix: [[1, 0], [1, 0], [1, 1]], colorKey: 'L' },
  'L_3_2': { matrix: [[0, 1], [0, 1], [1, 1]], colorKey: 'L' },
  'L_3_3': { matrix: [[1, 1], [1, 0], [1, 0]], colorKey: 'L' },
  'L_3_4': { matrix: [[1, 1], [0, 1], [0, 1]], colorKey: 'L' },
  'T_3_1': { matrix: [[1, 1, 1], [0, 1, 0]], colorKey: 'S' },
  'T_3_2': { matrix: [[0, 1, 0], [1, 1, 1]], colorKey: 'S' },
  'T_3_3': { matrix: [[1, 0], [1, 1], [1, 0]], colorKey: 'S' },
  'T_3_4': { matrix: [[0, 1], [1, 1], [0, 1]], colorKey: 'S' },
  
  // Tetrominoes
  'LINE_1x4': { matrix: [[1, 1, 1, 1]], colorKey: 'Z' },
  'LINE_4x1': { matrix: [[1], [1], [1], [1]], colorKey: 'Z' },
  'L_4_1': { matrix: [[1, 0, 0], [1, 0, 0], [1, 1, 1]], colorKey: 'J' },
  'L_4_2': { matrix: [[0, 0, 1], [0, 0, 1], [1, 1, 1]], colorKey: 'J' },
  'L_4_3': { matrix: [[1, 1, 1], [1, 0, 0], [1, 0, 0]], colorKey: 'J' },
  'L_4_4': { matrix: [[1, 1, 1], [0, 0, 1], [0, 0, 1]], colorKey: 'J' },
  'T_4_1': { matrix: [[1, 1, 1, 1], [0, 1, 0, 0]], colorKey: 'S' },
  'T_4_2': { matrix: [[0, 1, 0, 0], [1, 1, 1, 1]], colorKey: 'S' },
  'T_4_3': { matrix: [[1, 0, 0], [1, 1, 0], [1, 1, 1]], colorKey: 'T' },
  'T_4_4': { matrix: [[0, 0, 1], [0, 1, 1], [1, 1, 1]], colorKey: 'T' },
  'Z_4_1': { matrix: [[1, 1, 0], [0, 1, 1]], colorKey: 'Z' },
  'Z_4_2': { matrix: [[0, 1, 1], [1, 1, 0]], colorKey: 'Z' },
  
  // Pentominoes
  'LINE_1x5': { matrix: [[1, 1, 1, 1, 1]], colorKey: 'I' },
  'LINE_5x1': { matrix: [[1], [1], [1], [1], [1]], colorKey: 'I' },
  
  // Specials
  'BOMB_1x1': { matrix: [[1]], colorKey: 'BOMB', special: 'BOMB' },
  'RAINBOW_2x2': { matrix: [[1, 1], [1, 1]], colorKey: 'RAINBOW', special: 'RAINBOW' },
  'RAINBOW_1x1': { matrix: [[1]], colorKey: 'RAINBOW', special: 'RAINBOW' },
};

/**
 * Helper to deep clone level config to prevent mutation
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Helper to generate a random piece object from DRAG_SHAPES
 */
function generatePiece(typeKey) {
  const shape = DRAG_SHAPES[typeKey];
  if (!shape) return null;
  return {
    id: Math.random().toString(36).substr(2, 9),
    name: typeKey,
    matrix: shape.matrix,
    colorKey: shape.colorKey,
    special: shape.special || null,
    placed: false
  };
}

/**
 * Helper to get random piece type key
 */
function getRandomPieceType(allowBombs, allowRainbow) {
  const keys = Object.keys(DRAG_SHAPES);
  let candidates = keys.filter(k => {
    const s = DRAG_SHAPES[k];
    if (s.special === 'BOMB' && !allowBombs) return false;
    if (s.special === 'RAINBOW' && !allowRainbow) return false;
    return true;
  });
  
  // Fallback if filters remove everything
  if (candidates.length === 0) candidates = keys;
  
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * Main DragEngine Class
 */
export class DragEngine {
  constructor(options = {}) {
    this.mode = options.mode || 'endless';
    this.levelConfig = options.levelConfig || null;
    this.gridSize = options.gridSize || 9;
    this.callbacks = options.callbacks || {};
    
    // State
    this.grid = [];
    this.tray = [];
    this.score = 0;
    this.linesCleared = 0;
    this.movesUsed = 0;
    this.bombsUsed = 0;
    this.iceRemaining = 0;
    this.lockedRemaining = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.elapsedSec = 0;
    this.paused = false;
    this.status = 'playing';
    this.recentClearedCells = []; // For VFX
    
    // Campaign specific
    const obj = this.levelConfig?.objective || null;
    this.objective = obj;
    this.moveLimit = obj?.type === 'moveLimit' ? (obj.moveLimit || 35) : (obj?.moveLimit || 0);
    this.timeLimit = obj?.timeLimitSec || 0;
    this.iceCleared = 0;
    this.lockedCleared = 0;
    this.gridSize = this.levelConfig?.gridSize || this.gridSize;
    
    this.init();
  }

  init() {
    // Initialize Grid
    if (this.levelConfig && this.levelConfig.initialGrid) {
      this.grid = deepClone(this.levelConfig.initialGrid);
      // Count initial resources
      this.iceRemaining = 0;
      this.lockedRemaining = 0;
      for (let r = 0; r < this.gridSize; r++) {
        for (let c = 0; c < this.gridSize; c++) {
          const cell = this.grid[r][c];
          if (cell && cell.type === 'ICE') this.iceRemaining++;
          if (cell && cell.type === 'LOCKED') this.lockedRemaining++;
        }
      }
    } else {
      // Empty grid for endless
      this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
    }

    // Initial Tray
    this.refillTray();
  }

  refillTray() {
    const allowBombs = this.mode === 'endless' ? Math.random() > 0.72 : !!(this.levelConfig?.mechanics?.allowBombs && Math.random() > 0.72);
    const allowRainbow = this.mode === 'endless' ? Math.random() > 0.8 : !!(this.levelConfig?.mechanics?.allowRainbow && Math.random() > 0.8);
    
    // Anti-unfair-death check: ensure at least one piece can fit
    const tray = [];
    let hasValidPiece = false;
    
    for (let i = 0; i < 3; i++) {
      let typeKey = getRandomPieceType(allowBombs, allowRainbow);
      let piece = generatePiece(typeKey);
      
      // If we don't have a valid piece yet, try to find one that fits
      if (!hasValidPiece) {
        // Try up to 10 times to find a fitting piece
        let foundFit = false;
        for (let attempt = 0; attempt < 10; attempt++) {
          if (this.hasPieceFitAnywhere(piece)) {
            foundFit = true;
            break;
          }
          // Pick another random piece
          typeKey = getRandomPieceType(allowBombs, allowRainbow);
          piece = generatePiece(typeKey);
        }
        
        // If still no fit, force a 1x1 dot (guaranteed to fit if any empty cell exists)
        if (!foundFit) {
          // Check if there is ANY empty cell
          let hasEmpty = false;
          outer: for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
              if (!this.grid[r][c]) {
                hasEmpty = true;
                break outer;
              }
            }
          }
          
          if (hasEmpty) {
            piece = generatePiece('DOT_1x1');
          } else {
            // Board is full, game over likely, but just put a dummy
            piece = generatePiece('DOT_1x1');
          }
        }
        hasValidPiece = true;
      }
      
      tray.push(piece);
    }
    
    this.tray = tray;
  }

  hasPieceFitAnywhere(piece) {
    const h = piece.matrix.length;
    const w = piece.matrix[0].length;
    
    for (let r = 0; r <= this.gridSize - h; r++) {
      for (let c = 0; c <= this.gridSize - w; c++) {
        if (this.canPlace(piece, r, c)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Check if piece can be placed at (startRow, startCol)
   */
  canPlace(piece, startRow, startCol) {
    const h = piece.matrix.length;
    const w = piece.matrix[0].length;
    
    // Bounds check
    if (startRow < 0 || startCol < 0 || startRow + h > this.gridSize || startCol + w > this.gridSize) {
      return false;
    }
    
    // Collision check
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (piece.matrix[r][c] === 1) {
          const gridR = startRow + r;
          const gridC = startCol + c;
          const cell = this.grid[gridR][gridC];
          
          // Cannot place on occupied, ice, or locked cells
          if (cell) return false;
        }
      }
    }
    
    return true;
  }

  /**
   * Get preview of what will happen if placed
   */
  getClearPreview(piece, startRow, startCol) {
    if (!this.canPlace(piece, startRow, startCol)) {
      return { valid: false };
    }
    
    // Simulate placement
    const tempGrid = this.grid.map(row => row.map(cell => cell ? { ...cell } : null));
    const h = piece.matrix.length;
    const w = piece.matrix[0].length;
    
    // Place in temp grid
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (piece.matrix[r][c] === 1) {
          tempGrid[startRow + r][startCol + c] = { type: 'NORMAL', colorKey: piece.colorKey };
        }
      }
    }
    
    // Check for full rows/cols
    const fullRows = [];
    const fullCols = [];
    
    for (let r = 0; r < this.gridSize; r++) {
      if (tempGrid[r].every(cell => cell !== null)) {
        fullRows.push(r);
      }
    }
    
    for (let c = 0; c < this.gridSize; c++) {
      let colFull = true;
      for (let r = 0; r < this.gridSize; r++) {
        if (tempGrid[r][c] === null) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c);
    }
    
    // Bomb cells
    let bombCells = [];
    if (piece.special === 'BOMB') {
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const br = startRow + r;
          const bc = startCol + c;
          if (br >= 0 && br < this.gridSize && bc >= 0 && bc < this.gridSize) {
            bombCells.push({ r: br, c: bc });
          }
        }
      }
    }
    
    return {
      valid: true,
      fullRows,
      fullCols,
      bombCells
    };
  }

  /**
   * Place the piece from the tray
   */
  placePiece(trayIndex, startRow, startCol) {
    if (this.status !== 'playing') return { ok: false };
    if (this.paused) return { ok: false };
    
    const piece = this.tray[trayIndex];
    if (!piece || piece.placed) return { ok: false };
    
    if (!this.canPlace(piece, startRow, startCol)) {
      if (this.callbacks.onInvalid) this.callbacks.onInvalid(piece, startRow, startCol);
      return { ok: false };
    }
    
    // 1. Place piece on grid
    const h = piece.matrix.length;
    const w = piece.matrix[0].length;
    const placedCells = [];
    
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (piece.matrix[r][c] === 1) {
          const gridR = startRow + r;
          const gridC = startCol + c;
          
          // Handle RAINBOW special
          if (piece.special === 'RAINBOW') {
            // Clear adjacent ice
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = gridR + dr;
                const nc = gridC + dc;
                if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize) {
                  const cell = this.grid[nr][nc];
                  if (cell && cell.type === 'ICE') {
                    cell.type = 'NORMAL';
                    this.iceRemaining--;
                  }
                }
              }
            }
            // Add score for rainbow cells
            this.score += 50;
          }
          
          this.grid[gridR][gridC] = {
            type: 'NORMAL',
            colorKey: piece.special === 'RAINBOW' ? 'RAINBOW' : piece.colorKey,
            special: piece.special || null
          };
          placedCells.push({ r: gridR, c: gridC });
        }
      }
    }
    
    // 2. Handle BOMB special
    if (piece.special === 'BOMB') {
      const bombR = startRow;
      const bombC = startCol;
      const bombCells = [];
      
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const br = bombR + r;
          const bc = bombC + c;
          if (br >= 0 && br < this.gridSize && bc >= 0 && bc < this.gridSize) {
            const cell = this.grid[br][bc];
            if (cell) {
              if (cell.type === 'ICE') { this.iceRemaining = Math.max(0, this.iceRemaining - 1); this.iceCleared++; }
              if (cell.type === 'LOCKED') { this.lockedRemaining = Math.max(0, this.lockedRemaining - 1); this.lockedCleared++; }
              this.grid[br][bc] = null;
              bombCells.push({ r: br, c: bc });
            }
          }
        }
      }
      
      this.bombsUsed++;
      this.score += SCORING.dragBombBonus;
      if (this.callbacks.onBomb) this.callbacks.onBomb(bombCells);
    }
    
    // 3. Detect and Clear Lines
    const fullRows = [];
    const fullCols = [];
    
    // Check rows
    for (let r = 0; r < this.gridSize; r++) {
      if (this.grid[r].every(cell => cell !== null)) {
        fullRows.push(r);
      }
    }
    
    // Check cols
    for (let c = 0; c < this.gridSize; c++) {
      let colFull = true;
      for (let r = 0; r < this.gridSize; r++) {
        if (this.grid[r][c] === null) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c);
    }
    
    const totalLines = fullRows.length + fullCols.length;
    
    if (totalLines > 0) {
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      
      // Clear unique union of cells cleanly
      this.recentClearedCells = [];
      const toClear = new Set();
      for (const r of fullRows) {
        for (let c = 0; c < this.gridSize; c++) toClear.add(`${r},${c}`);
      }
      for (const c of fullCols) {
        for (let r = 0; r < this.gridSize; r++) toClear.add(`${r},${c}`);
      }

      for (const key of toClear) {
        const [r, c] = key.split(',').map(Number);
        const cell = this.grid[r][c];
        if (!cell) continue;
        if (cell.type === 'ICE' && (cell.iceHp || 1) > 1) {
          cell.iceHp -= 1;
          cell.type = 'NORMAL';
          this.iceRemaining = Math.max(0, this.iceRemaining - 1);
          this.iceCleared++;
        } else {
          if (cell.type === 'ICE') {
            this.iceRemaining = Math.max(0, this.iceRemaining - 1);
            this.iceCleared++;
          } else if (cell.type === 'LOCKED') {
            this.lockedRemaining = Math.max(0, this.lockedRemaining - 1);
            this.lockedCleared++;
          }
          this.grid[r][c] = null;
          this.recentClearedCells.push({ r, c });
        }
      }
      
      // Scoring
      const multiMult = totalLines > 1 ? Math.pow(SCORING.dragMultiMult, totalLines - 1) : 1;
      const baseScore = Math.round(totalLines * SCORING.dragLineBase * multiMult);
      const comboBonus = this.combo > 1 ? (this.combo - 1) * SCORING.comboBase : 0;
      const totalClearScore = baseScore + comboBonus;
      this.score += totalClearScore;
      this.linesCleared += totalLines;
      
      if (this.callbacks.onClear) {
        this.callbacks.onClear({ rows: fullRows, cols: fullCols, combo: this.combo, score: totalClearScore });
      }
    } else {
      this.combo = 0;
      if (this.callbacks.onPlace) {
        this.callbacks.onPlace({ cells: placedCells, piece });
      }
    }
    
    // 4. Update State
    this.score += placedCells.length * 10;
    this.movesUsed++;
    piece.placed = true;
    
    // 5. Refill Tray if needed
    if (this.tray.every(p => p.placed)) {
      this.tray = [];
      this.refillTray();
    }
    
    // 6. Check Win/Lose Conditions
    this.checkGameStatus();
    
    return { ok: true, score: this.score, linesCleared: this.linesCleared, fullRows, fullCols };
  }

  checkGameStatus() {
    // Campaign / Daily Win
    if ((this.mode === 'campaign' || this.mode === 'daily') && this.objective) {
      const obj = this.objective;
      let won = false;
      if (obj.type === 'score' && this.score >= obj.target) won = true;
      else if (obj.type === 'lines' && this.linesCleared >= obj.target) won = true;
      else if (obj.type === 'clearIce' && (this.iceCleared >= obj.target || this.iceRemaining === 0)) won = true;
      else if (obj.type === 'clearLocked' && (this.lockedCleared >= obj.target || this.lockedRemaining === 0)) won = true;
      else if (obj.type === 'moveLimit' && this.score >= (obj.target || 800)) won = true;

      if (won) {
        this.status = 'won';
        if (this.callbacks.onWin) this.callbacks.onWin({ score: this.score, linesCleared: this.linesCleared });
        return;
      }
    }
    
    // Lose Conditions
    let gameOver = false;
    
    // Move Limit
    if (this.moveLimit > 0 && this.movesUsed >= this.moveLimit) {
      gameOver = true;
    }
    
    // Time Limit
    if (this.timeLimit > 0 && this.elapsedSec >= this.timeLimit) {
      gameOver = true;
    }
    
    // No Valid Moves
    if (!gameOver && !this.hasAnyValidMove()) {
      gameOver = true;
    }
    
    if (gameOver) {
      this.status = 'gameover';
      if (this.callbacks.onGameOver) this.callbacks.onGameOver({ score: this.score });
    }
  }

  hasAnyValidMove() {
    const unplacedPieces = this.tray.filter(p => !p.placed);
    if (unplacedPieces.length === 0) return false;
    
    for (const piece of unplacedPieces) {
      const h = piece.matrix.length;
      const w = piece.matrix[0].length;
      
      for (let r = 0; r <= this.gridSize - h; r++) {
        for (let c = 0; c <= this.gridSize - w; c++) {
          if (this.canPlace(piece, r, c)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  update(dtMs) {
    if (this.paused || this.status !== 'playing') return;
    
    this.elapsedSec += dtMs / 1000;
    
    // Check time limit in campaign
    if (this.mode === 'campaign' && this.timeLimit > 0) {
      if (this.elapsedSec >= this.timeLimit) {
        this.status = 'gameover';
        if (this.callbacks.onGameOver) this.callbacks.onGameOver();
      }
    }
  }
}
