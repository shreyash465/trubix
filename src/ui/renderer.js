import { BLOCK_COLORS, WORLDS } from '../core/config.js';
import { HIDDEN_ROWS, SHAPES } from '../fall/fallEngine.js';

// --- Helper Utilities ---
const rand = (min, max) => Math.random() * (max - min) + min;

// --- 4K Backdrop & 512px Crystal Block Asset Caches ---
const bgCache = new Map();
const spriteMap = new Map();

if (typeof Image !== 'undefined') {
    for (let i = 1; i <= 10; i++) {
        const img = new Image();
        img.src = `assets/bg/world_${i}.webp`;
        bgCache.set(i, img);
    }
    ['I', 'O', 'T', 'S', 'Z', 'J', 'L', 'BOMB', 'RAINBOW', 'ICE', 'LOCKED'].forEach((k) => {
        const img = new Image();
        img.src = `assets/blocks/${k}.png`;
        spriteMap.set(k, img);
    });
}

// --- 1. drawCrystalBlock ---
export function drawCrystalBlock(ctx, x, y, size, colorKey, options = {}) {
    const {
        glow = true,
        skin = 'crystal',
        alpha = 1,
        ghost = false,
        time = 0,
        type = 'NORMAL',
        iceHp = 1
    } = options;

    const palette = BLOCK_COLORS[colorKey] || BLOCK_COLORS.I;
    const baseHex = palette.fillTop || '#00f0ff';
    const botHex = palette.fillBottom || '#0088cc';
    const glowHex = palette.glow || baseHex;
    const rimHex = palette.highlight || '#ffffff';
    const r = Math.max(2, size * (skin === 'plasma' ? 0.34 : skin === 'cyber' ? 0.08 : 0.16));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    if (ghost) {
        ctx.setLineDash([Math.max(2, size * 0.14), Math.max(2, size * 0.12)]);
        ctx.strokeStyle = glowHex;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88, r * 0.8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = glowHex + '22';
        ctx.fill();
        ctx.restore();
        return;
    }

    const isIce = type === 'ICE' || colorKey === 'ICE';
    const isLocked = type === 'LOCKED' || colorKey === 'LOCKED';
    const isBomb = type === 'BOMB' || colorKey === 'BOMB';
    const isRainbow = type === 'RAINBOW' || colorKey === 'RAINBOW' || skin === 'prism';

    const spriteKey = isIce ? 'ICE' : isLocked ? 'LOCKED' : isBomb ? 'BOMB' : isRainbow ? 'RAINBOW' : (BLOCK_COLORS[colorKey] ? colorKey : 'I');
    const sprite = spriteMap.get(spriteKey);
    if (sprite && sprite.complete && sprite.naturalWidth > 0 && skin !== 'cyber') {
        const bleed = size * 0.075;
        if (isBomb || isRainbow) {
            ctx.globalAlpha = alpha * (0.9 + 0.1 * Math.sin(time * 5));
        }
        ctx.drawImage(sprite, -bleed, -bleed, size + bleed * 2, size + bleed * 2);
        if (isIce && iceHp > 1) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(size * 0.22, size * 0.22);
            ctx.lineTo(size * 0.5, size * 0.5);
            ctx.lineTo(size * 0.78, size * 0.78);
            ctx.stroke();
        }
        ctx.restore();
        return;
    }

    const pad = Math.max(0.8, size * 0.04);
    const bs = size - pad * 2;
    ctx.translate(pad, pad);

    if (glow) {
        ctx.shadowBlur = size * (skin === 'solar' ? 0.55 : 0.36);
        ctx.shadowColor = isBomb ? '#ff3d00' : isIce ? '#84ffff' : glowHex;
    }

    // Soft drop shadow beneath block
    ctx.beginPath();
    ctx.roundRect(0, 0, bs, bs, r);

    if (isRainbow) {
        const hue = (time * 100) % 360;
        const grad = ctx.createLinearGradient(0, 0, bs, bs);
        grad.addColorStop(0, `hsl(${hue}, 95%, 68%)`);
        grad.addColorStop(1, `hsl(${(hue + 85) % 360}, 95%, 52%)`);
        ctx.fillStyle = grad;
    } else if (isIce) {
        const grad = ctx.createLinearGradient(0, 0, bs, bs);
        grad.addColorStop(0, '#e0ffff');
        grad.addColorStop(0.5, '#64ffda');
        grad.addColorStop(1, '#00838f');
        ctx.fillStyle = grad;
    } else if (isBomb) {
        const pulse = 0.82 + 0.18 * Math.sin(time * 9);
        const grad = ctx.createRadialGradient(bs / 2, bs / 2, bs * 0.08, bs / 2, bs / 2, bs * 0.72);
        grad.addColorStop(0, `rgba(255, 255, 255, ${pulse})`);
        grad.addColorStop(0.32, `rgba(255, 95, 20, ${pulse})`);
        grad.addColorStop(1, '#7f0000');
        ctx.fillStyle = grad;
    } else {
        const grad = ctx.createLinearGradient(0, 0, bs * 0.3, bs);
        grad.addColorStop(0, rimHex);
        grad.addColorStop(0.22, baseHex);
        grad.addColorStop(1, botHex);
        ctx.fillStyle = grad;
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    // Inner crystal bevel facet
    const inset = bs * 0.16;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(bs, r);
    ctx.lineTo(bs - inset, inset);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset, bs - inset);
    ctx.lineTo(0, bs - r);
    ctx.closePath();
    ctx.fill();

    // Inner dark bottom facet for 3D crystal depth
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(bs, inset);
    ctx.lineTo(bs, bs);
    ctx.lineTo(inset, bs);
    ctx.lineTo(inset * 1.4, bs - inset);
    ctx.lineTo(bs - inset, bs - inset);
    ctx.closePath();
    ctx.fill();

    // Crisp neon outer rim stroke
    ctx.strokeStyle = isLocked ? '#90a4ae' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1, bs * 0.055);
    ctx.beginPath();
    ctx.roundRect(0.5, 0.5, bs - 1, bs - 1, r);
    ctx.stroke();

    // Specular sheen dot top-left
    const sheenR = bs * 0.22;
    const sheenGrad = ctx.createRadialGradient(inset * 0.9, inset * 0.9, 0, inset * 0.9, inset * 0.9, sheenR);
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.beginPath();
    ctx.arc(inset * 0.9, inset * 0.9, sheenR, 0, Math.PI * 2);
    ctx.fill();

    if (isIce) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bs * 0.2, bs * 0.78);
        ctx.lineTo(bs * 0.52, bs * 0.48);
        ctx.lineTo(bs * 0.78, bs * 0.22);
        if (iceHp > 1) {
            ctx.moveTo(bs * 0.28, bs * 0.25);
            ctx.lineTo(bs * 0.52, bs * 0.48);
        }
        ctx.stroke();
    }

    if (isLocked) {
        ctx.strokeStyle = '#cfd8dc';
        ctx.lineWidth = Math.max(1.5, bs * 0.09);
        const b = bs * 0.22;
        ctx.beginPath();
        ctx.moveTo(1, b); ctx.lineTo(1, 1); ctx.lineTo(b, 1);
        ctx.moveTo(bs - b, 1); ctx.lineTo(bs - 1, 1); ctx.lineTo(bs - 1, b);
        ctx.moveTo(1, bs - b); ctx.lineTo(1, bs - 1); ctx.lineTo(b, bs - 1);
        ctx.moveTo(bs - b, bs - 1); ctx.lineTo(bs - 1, bs - 1); ctx.lineTo(bs - 1, bs - b);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bs * 0.26, bs * 0.26, bs * 0.48, bs * 0.48);
    }

    if (isBomb) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(bs * 0.5, bs * 0.5, bs * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2 + time * 5;
            ctx.beginPath();
            ctx.moveTo(bs * 0.5, bs * 0.5);
            ctx.lineTo(bs * 0.5 + Math.cos(ang) * bs * 0.34, bs * 0.5 + Math.sin(ang) * bs * 0.34);
            ctx.stroke();
        }
    }

    ctx.restore();
}


// --- 2. TrubixRenderer Class ---
export class TrubixRenderer {
    constructor() {
        this.particles = [];
        this.beams = [];
        this.popups = [];
        this.shakeTime = 0;
        this.shakeMag = 0;
        this.stars = [];
        this.motes = [];
        
        // Initialize ambient stars/motes
        for(let i=0; i<50; i++) this.stars.push(this.createStar());
        for(let i=0; i<20; i++) this.motes.push(this.createMote());
    }

    createStar() {
        return {
            x: Math.random(), y: Math.random(),
            size: Math.random() * 2 + 0.5,
            alpha: Math.random(),
            twinkleSpeed: Math.random() * 0.05 + 0.01
        };
    }

    createMote() {
        return {
            x: Math.random(), y: Math.random(),
            vx: (Math.random() - 0.5) * 0.001,
            vy: -Math.random() * 0.002 - 0.001,
            size: Math.random() * 3 + 1,
            alpha: Math.random() * 0.5
        };
    }

    // --- Effects Spawners ---

    spawnLineClearEffect(rows = [], cols = [], boardMetrics, color) {
        const { boardX, boardY, cellSize, boardW, boardH } = boardMetrics;
        const glowColor = color || '#00e5ff';

        // Horizontal laser beams
        rows.forEach((row) => {
            if (row < 0) return;
            this.beams.push({
                x: boardX - 8,
                y: boardY + row * cellSize,
                w: boardW + 16,
                h: cellSize,
                life: 1.0,
                type: 'horizontal',
                color: '#ffffff',
                glow: glowColor
            });
            for (let i = 0; i < 16; i++) {
                const px = boardX + Math.random() * boardW;
                const py = boardY + (row + 0.5) * cellSize;
                this.particles.push({
                    x: px,
                    y: py,
                    vx: rand(-5, 5),
                    vy: rand(-5, 3),
                    size: rand(2.5, 6),
                    color: i % 2 === 0 ? '#ffffff' : glowColor,
                    alpha: 1,
                    decay: rand(0.02, 0.045),
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.25
                });
            }
        });

        // Vertical laser beams (for DRAG mode column clears)
        cols.forEach((col) => {
            if (col < 0) return;
            this.beams.push({
                x: boardX + col * cellSize,
                y: boardY - 8,
                w: cellSize,
                h: boardH + 16,
                life: 1.0,
                type: 'vertical',
                color: '#ffffff',
                glow: '#e040fb'
            });
            for (let i = 0; i < 16; i++) {
                const px = boardX + (col + 0.5) * cellSize;
                const py = boardY + Math.random() * boardH;
                this.particles.push({
                    x: px,
                    y: py,
                    vx: rand(-5, 5),
                    vy: rand(-4, 4),
                    size: rand(2.5, 6),
                    color: i % 2 === 0 ? '#ffffff' : '#e040fb',
                    alpha: 1,
                    decay: rand(0.02, 0.045),
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.25
                });
            }
        });
    }

    spawnHardDropTrail(col, startRow, endRow, widthCells, boardMetrics, color) {
        const { boardX, boardY, cellSize } = boardMetrics;
        const x = boardX + col * cellSize;
        const yStart = boardY + startRow * cellSize;
        const yEnd = boardY + endRow * cellSize;
        
        this.beams.push({
            x: x + cellSize * 0.2,
            y: yStart,
            w: cellSize * 0.6,
            h: yEnd - yStart,
            life: 0.5,
            type: 'vertical',
            color: color || '#FFF'
        });

        // Impact sparks
        for(let i=0; i<10; i++) {
            this.particles.push({
                x: x + cellSize/2,
                y: yEnd,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 3,
                size: rand(1, 3),
                color: color || '#FFF',
                alpha: 1,
                decay: 0.05,
                rotation: 0,
                rotSpeed: 0
            });
        }
    }

    spawnPopup(text, subtext, x, y, color) {
        this.popups.push({
            text, subtext, x, y,
            color: color || '#FFF',
            life: 1.0,
            vy: -1.5
        });
    }

    triggerShake(mag, duration) {
        this.shakeMag = Math.max(this.shakeMag, mag);
        this.shakeTime = duration;
    }

    // --- Update Loop ---

    update(dtMs) {
        const dtSec = Math.min(0.05, dtMs / 1000);
        const time = performance.now() / 1000;

        // Update Shake
        if (this.shakeTime > 0) {
            this.shakeTime -= dtSec;
            if (this.shakeTime <= 0) this.shakeMag = 0;
        }

        // Update Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1; // Gravity
            p.alpha -= p.decay;
            p.rotation += p.rotSpeed;
            if (p.alpha <= 0) this.particles.splice(i, 1);
        }

        // Update Beams
        for (let i = this.beams.length - 1; i >= 0; i--) {
            this.beams[i].life -= dtSec * 2;
            if (this.beams[i].life <= 0) this.beams.splice(i, 1);
        }

        // Update Popups
        for (let i = this.popups.length - 1; i >= 0; i--) {
            const p = this.popups[i];
            p.y += p.vy;
            p.life -= dtSec;
            if (p.life <= 0) this.popups.splice(i, 1);
        }

        // Update Ambient
        this.stars.forEach(s => s.alpha = 0.3 + 0.7 * Math.abs(Math.sin(time * s.twinkleSpeed * 10)));
        this.motes.forEach(m => {
            m.x += m.vx;
            m.y += m.vy;
            if (m.y < -0.1) m.y = 1.1;
            if (m.x < -0.1) m.x = 1.1;
            if (m.x > 1.1) m.x = -0.1;
        });
    }

    // --- Rendering Methods ---

    renderBackdrop(ctx, w, h, world, graphicsQuality) {
        const bgImg = bgCache.get(world?.id || 1);
        const t = performance.now() / 1000;
        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
            // Cover-fit 4K cosmic artwork with subtle slow breathing parallax
            const breath = graphicsQuality === 'low' ? 1 : 1.018 + 0.014 * Math.sin(t * 0.24);
            const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight) * breath;
            const dw = bgImg.naturalWidth * scale;
            const dh = bgImg.naturalHeight * scale;
            const dx = (w - dw) * 0.5 + (graphicsQuality === 'low' ? 0 : Math.sin(t * 0.17) * 5);
            const dy = (h - dh) * 0.5;
            ctx.drawImage(bgImg, dx, dy, dw, dh);
        } else {
            const grad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h));
            grad.addColorStop(0, world.bgTop || '#0a0a2a');
            grad.addColorStop(1, world.bgBottom || '#000000');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            this.renderMountains(ctx, w, h, world);
        }

        // Animated twinkling starlight & floating energy motes over 4K scene
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#FFF';
        const starStep = graphicsQuality === 'low' ? 3 : graphicsQuality === 'medium' ? 2 : 1;
        for (let i = 0; i < this.stars.length; i += starStep) {
            const s = this.stars[i];
            ctx.globalAlpha = s.alpha * (graphicsQuality === 'low' ? 0.25 : 0.72);
            ctx.beginPath();
            ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = graphicsQuality === 'low' ? 0.15 : 0.35;
        this.motes.forEach(m => {
            ctx.fillStyle = world.accent || '#00e5ff';
            ctx.beginPath();
            ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    renderMountains(ctx, w, h, world) {
        const crystalLeft = world.crystalLeft || '#00FFFF';
        const crystalRight = world.crystalRight || '#FF00FF';
        
        ctx.globalCompositeOperation = 'screen';
        
        // Left Mountain
        ctx.fillStyle = crystalLeft + '20';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w * 0.1, h * 0.6);
        ctx.lineTo(w * 0.2, h * 0.7);
        ctx.lineTo(w * 0.3, h * 0.5);
        ctx.lineTo(w * 0.4, h * 0.8);
        ctx.lineTo(0, h);
        ctx.fill();
        
        // Right Mountain
        ctx.fillStyle = crystalRight + '20';
        ctx.beginPath();
        ctx.moveTo(w, h);
        ctx.lineTo(w * 0.9, h * 0.6);
        ctx.lineTo(w * 0.8, h * 0.7);
        ctx.lineTo(w * 0.7, h * 0.5);
        ctx.lineTo(w * 0.6, h * 0.8);
        ctx.lineTo(w, h);
        ctx.fill();

        // Horizon floor reflection
        const floorGrad = ctx.createLinearGradient(0, h * 0.8, 0, h);
        floorGrad.addColorStop(0, 'transparent');
        floorGrad.addColorStop(1, '#000000');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, h * 0.8, w, h * 0.2);
        
        ctx.globalCompositeOperation = 'source-over';
    }

    renderFallBoard(ctx, canvasW, canvasH, engine, world, settings = {}) {
        const COLS = 10;
        const ROWS = 20;
        const pad = 8;
        const cellSize = Math.max(10, Math.floor(Math.min((canvasW - pad * 2) / COLS, (canvasH - pad * 2) / ROWS)));
        const boardW = cellSize * COLS;
        const boardH = cellSize * ROWS;
        const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        const boardX = Math.floor((canvasW - boardW) / 2 + shakeX);
        const boardY = Math.floor((canvasH - boardH) / 2 + shakeY);
        const skin = settings.activeSkin || 'crystal';
        const allowGlow = settings.graphics !== 'low';
        const timeSec = performance.now() / 1000;

        // Neon glowing dual-border frame
        ctx.save();
        if (allowGlow) {
            ctx.shadowBlur = 18;
            ctx.shadowColor = world.boardBorderA || '#00e5ff';
        }
        ctx.strokeStyle = world.boardBorderA || '#00e5ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(boardX - 3, boardY - 3, boardW + 6, boardH + 6, 8);
        ctx.stroke();

        ctx.shadowBlur = allowGlow ? 10 : 0;
        ctx.shadowColor = world.boardBorderB || '#e040fb';
        ctx.strokeStyle = world.boardBorderB || '#e040fb';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(boardX - 6, boardY - 6, boardW + 12, boardH + 12, 10);
        ctx.stroke();
        ctx.restore();

        // Dark glass board interior
        ctx.fillStyle = 'rgba(5, 9, 24, 0.84)';
        ctx.beginPath();
        ctx.roundRect(boardX, boardY, boardW, boardH, 5);
        ctx.fill();

        // Crisp inner grid lines
        ctx.strokeStyle = world.gridLine || 'rgba(80, 140, 255, 0.14)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = 1; i < COLS; i++) {
            ctx.moveTo(boardX + i * cellSize, boardY);
            ctx.lineTo(boardX + i * cellSize, boardY + boardH);
        }
        for (let i = 1; i < ROWS; i++) {
            ctx.moveTo(boardX, boardY + i * cellSize);
            ctx.lineTo(boardX + boardW, boardY + i * cellSize);
        }
        ctx.stroke();

        // Draw Locked Blocks
        const grid = engine.getVisibleGrid();
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                const cell = grid[r][c];
                if (cell) {
                    drawCrystalBlock(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize, cell.colorKey, {
                        glow: allowGlow,
                        skin,
                        time: timeSec
                    });
                }
            }
        }

        // Draw Ghost & Active Piece
        const active = engine.active;
        if (active && active.matrix) {
            const ghostVisY = engine.getGhostY() - HIDDEN_ROWS;
            const activeVisY = active.y - HIDDEN_ROWS;
            const mat = active.matrix;
            const palette = BLOCK_COLORS[active.type] || BLOCK_COLORS.I;

            // Vertical motion trail above active piece
            let minC = mat[0].length, maxC = -1, minR = mat.length;
            for (let r = 0; r < mat.length; r++) {
                for (let c = 0; c < mat[r].length; c++) {
                    if (mat[r][c]) {
                        minC = Math.min(minC, c);
                        maxC = Math.max(maxC, c);
                        minR = Math.min(minR, r);
                    }
                }
            }
            if (maxC >= minC && activeVisY + minR > 0) {
                const tx = boardX + (active.x + minC) * cellSize;
                const tw = (maxC - minC + 1) * cellSize;
                const tyEnd = boardY + Math.max(0, activeVisY + minR) * cellSize;
                const tyStart = Math.max(boardY, tyEnd - cellSize * 4.5);
                const tGrad = ctx.createLinearGradient(0, tyStart, 0, tyEnd);
                tGrad.addColorStop(0, 'transparent');
                tGrad.addColorStop(1, palette.glow + '36');
                ctx.fillStyle = tGrad;
                ctx.fillRect(tx, tyStart, tw, tyEnd - tyStart);
            }

            // Ghost cells
            for (let r = 0; r < mat.length; r++) {
                for (let c = 0; c < mat[r].length; c++) {
                    if (mat[r][c] && ghostVisY + r >= 0) {
                        drawCrystalBlock(
                            ctx,
                            boardX + (active.x + c) * cellSize,
                            boardY + (ghostVisY + r) * cellSize,
                            cellSize,
                            active.type,
                            { ghost: true }
                        );
                    }
                }
            }

            // Active piece cells
            for (let r = 0; r < mat.length; r++) {
                for (let c = 0; c < mat[r].length; c++) {
                    if (mat[r][c] && activeVisY + r >= 0) {
                        drawCrystalBlock(
                            ctx,
                            boardX + (active.x + c) * cellSize,
                            boardY + (activeVisY + r) * cellSize,
                            cellSize,
                            active.type,
                            { glow: allowGlow, skin, time: timeSec }
                        );
                    }
                }
            }
        }

        // Highlight Clearing Rows (engine stores indices in 0..23)
        if (engine.clearingRows && engine.clearingRows.length > 0) {
            const flashAlpha = 0.45 + 0.45 * Math.sin(timeSec * 36);
            engine.clearingRows.forEach((rawR) => {
                const visR = rawR - HIDDEN_ROWS;
                if (visR < 0 || visR >= ROWS) return;
                const ry = boardY + visR * cellSize;
                const bGrad = ctx.createLinearGradient(boardX, ry, boardX + boardW, ry);
                bGrad.addColorStop(0, 'rgba(0, 229, 255, 0.85)');
                bGrad.addColorStop(0.5, `rgba(255, 255, 255, ${flashAlpha})`);
                bGrad.addColorStop(1, 'rgba(224, 64, 251, 0.85)');
                ctx.fillStyle = bGrad;
                ctx.fillRect(boardX, ry, boardW, cellSize);
            });
        }

        this.renderEffects(ctx, boardX, boardY, cellSize, boardW, boardH);

        return { boardX, boardY, cellSize, boardW, boardH };
    }

    renderDragBoard(ctx, canvasW, canvasH, engine, world, dragState, settings = {}) {
        const SIZE = engine.gridSize || 9;
        const pad = 10;
        const cellSize = Math.max(14, Math.floor(Math.min(canvasW - pad * 2, canvasH - pad * 2) / SIZE));
        const boardW = cellSize * SIZE;
        const boardH = cellSize * SIZE;
        const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
        const boardX = Math.floor((canvasW - boardW) / 2 + shakeX);
        const boardY = Math.floor((canvasH - boardH) / 2 + shakeY);
        const skin = settings.activeSkin || 'crystal';
        const allowGlow = settings.graphics !== 'low';
        const timeSec = performance.now() / 1000;

        // Neon frame
        ctx.save();
        if (allowGlow) {
            ctx.shadowBlur = 18;
            ctx.shadowColor = world.boardBorderB || '#e040fb';
        }
        ctx.strokeStyle = world.boardBorderA || '#00e5ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(boardX - 3, boardY - 3, boardW + 6, boardH + 6, 10);
        ctx.stroke();
        ctx.restore();

        // Interior glass
        ctx.fillStyle = 'rgba(6, 10, 26, 0.85)';
        ctx.beginPath();
        ctx.roundRect(boardX, boardY, boardW, boardH, 6);
        ctx.fill();

        // Grid lines
        ctx.strokeStyle = world.gridLine || 'rgba(130, 170, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < SIZE; i++) {
            ctx.moveTo(boardX + i * cellSize, boardY);
            ctx.lineTo(boardX + i * cellSize, boardY + boardH);
            ctx.moveTo(boardX, boardY + i * cellSize);
            ctx.lineTo(boardX + boardW, boardY + i * cellSize);
        }
        ctx.stroke();

        // Placed blocks
        const grid = engine.grid;
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const cell = grid[r]?.[c];
                if (cell) {
                    drawCrystalBlock(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize, cell.colorKey, {
                        type: cell.type,
                        iceHp: cell.iceHp || 1,
                        glow: allowGlow,
                        skin,
                        time: timeSec
                    });
                }
            }
        }

        // Drag Hover Snap & Full Line Clear Anticipation Preview
        if (dragState && dragState.active && dragState.piece && dragState.hoverRow >= 0 && dragState.hoverCol >= 0) {
            const { piece, hoverRow, hoverCol, clearPreview } = dragState;
            const mat = piece.matrix;
            const isValid = !!clearPreview?.valid;

            if (isValid) {
                // Highlight rows/cols that will clear upon drop
                ctx.save();
                ctx.fillStyle = 'rgba(0, 229, 255, 0.18)';
                ctx.strokeStyle = '#00e5ff';
                ctx.lineWidth = 2;
                (clearPreview.fullRows || []).forEach((r) => {
                    ctx.fillRect(boardX, boardY + r * cellSize, boardW, cellSize);
                    ctx.strokeRect(boardX, boardY + r * cellSize, boardW, cellSize);
                });
                (clearPreview.fullCols || []).forEach((c) => {
                    ctx.fillRect(boardX + c * cellSize, boardY, cellSize, boardH);
                    ctx.strokeRect(boardX + c * cellSize, boardY, cellSize, boardH);
                });
                ctx.restore();
            }

            // Draw dragged piece footprint on board
            for (let r = 0; r < mat.length; r++) {
                for (let c = 0; c < mat[r].length; c++) {
                    if (!mat[r][c]) continue;
                    const gr = hoverRow + r;
                    const gc = hoverCol + c;
                    if (gr < 0 || gr >= SIZE || gc < 0 || gc >= SIZE) continue;
                    const cx = boardX + gc * cellSize;
                    const cy = boardY + gr * cellSize;
                    if (isValid) {
                        drawCrystalBlock(ctx, cx, cy, cellSize, piece.colorKey, {
                            alpha: 0.62,
                            type: piece.special || 'NORMAL',
                            skin,
                            time: timeSec
                        });
                    } else {
                        ctx.fillStyle = 'rgba(255, 42, 133, 0.42)';
                        ctx.fillRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
                        ctx.strokeStyle = '#ff2a85';
                        ctx.lineWidth = 1.5;
                        ctx.strokeRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
                    }
                }
            }
        }

        this.renderEffects(ctx, boardX, boardY, cellSize, boardW, boardH);

        return { boardX, boardY, cellSize, boardW, boardH };
    }

    renderEffects(ctx, boardX, boardY, cellSize, boardW, boardH) {
        // Dual-pass Additive Laser Beams
        this.beams.forEach(b => {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = b.life;
            ctx.fillStyle = b.glow || b.color;
            ctx.shadowBlur = 28;
            ctx.shadowColor = b.glow || b.color;
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = Math.min(1, b.life * 1.15);
            if (b.type === 'horizontal') ctx.fillRect(b.x, b.y + b.h * 0.3, b.w, b.h * 0.4);
            else ctx.fillRect(b.x + b.w * 0.3, b.y, b.w * 0.4, b.h);
            ctx.restore();
        });

        // Particles
        this.particles.forEach(p => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 5;
            ctx.shadowColor = p.color;
            ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
            ctx.restore();
        });

        // Popups
        this.popups.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(p.text, p.x, p.y);
            if (p.subtext) {
                ctx.font = '14px Arial';
                ctx.fillStyle = '#FFF';
                ctx.fillText(p.subtext, p.x, p.y + 20);
            }
            ctx.restore();
        });
    }

    renderPiecePreview(ctx, w, h, type, skin = 'crystal') {
        ctx.clearRect(0, 0, w, h);
        if (!type || !SHAPES[type]) return;
        const mat = SHAPES[type][0];
        let minR = mat.length, maxR = -1, minC = mat[0].length, maxC = -1;
        for (let r = 0; r < mat.length; r++) {
            for (let c = 0; c < mat[r].length; c++) {
                if (mat[r][c]) {
                    minR = Math.min(minR, r); maxR = Math.max(maxR, r);
                    minC = Math.min(minC, c); maxC = Math.max(maxC, c);
                }
            }
        }
        const pw = maxC - minC + 1;
        const ph = maxR - minR + 1;
        const cellSize = Math.floor(Math.min((w - 12) / pw, (h - 12) / ph, 22));
        const ox = (w - pw * cellSize) / 2;
        const oy = (h - ph * cellSize) / 2;
        const t = performance.now() / 1000;
        for (let r = minR; r <= maxR; r++) {
            for (let c = minC; c <= maxC; c++) {
                if (mat[r][c]) {
                    drawCrystalBlock(ctx, ox + (c - minC) * cellSize, oy + (r - minR) * cellSize, cellSize, type, { glow: true, skin, time: t });
                }
            }
        }
    }

    renderDragTrayPiece(ctx, w, h, piece, skin = 'crystal', timeSec = 0) {
        ctx.clearRect(0, 0, w, h);
        if (!piece || !piece.matrix || piece.placed) return;
        const mat = piece.matrix;
        const rows = mat.length;
        const cols = mat[0].length;
        const cellSize = Math.max(10, Math.floor(Math.min((w - 14) / cols, (h - 14) / rows, 22)));
        const ox = (w - cols * cellSize) / 2;
        const oy = (h - rows * cellSize) / 2;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (mat[r][c]) {
                    drawCrystalBlock(ctx, ox + c * cellSize, oy + r * cellSize, cellSize, piece.colorKey, {
                        type: piece.special || 'NORMAL',
                        glow: true,
                        skin,
                        time: timeSec
                    });
                }
            }
        }
    }

    renderHomeHeroCanvas(ctx, w, h, timeSec, skin = 'crystal') {
        ctx.clearRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h * 0.46;
        const s = Math.min(w * 0.145, h * 0.24);

        // Luminous magenta + cyan core floor energy reflection (concept image centerpiece)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const horizonY = h * 0.86;
        const core = ctx.createRadialGradient(cx, horizonY - 8, 2, cx, horizonY, w * 0.46);
        core.addColorStop(0, 'rgba(255, 220, 255, 0.72)');
        core.addColorStop(0.22, 'rgba(224, 64, 251, 0.42)');
        core.addColorStop(0.55, 'rgba(0, 229, 255, 0.20)');
        core.addColorStop(1, 'transparent');
        ctx.fillStyle = core;
        ctx.fillRect(0, h * 0.2, w, h * 0.8);
        ctx.restore();

        // Translucent dark-navy crystal cubes resting on reflective glass floor
        const floorY = h * 0.74;
        for (let i = -2; i <= 2; i++) {
            const alpha = 0.42 - Math.abs(i) * 0.08;
            drawCrystalBlock(ctx, cx + i * s * 1.18 - s * 0.45, floorY, s * 0.9, i % 2 === 0 ? 'J' : 'T', {
                alpha, glow: true, skin, time: timeSec
            });
        }

        // Left large floating Cyan I-piece (4 blocks glowing)
        ctx.save();
        ctx.translate(cx - w * 0.29, cy - 2 + Math.sin(timeSec * 1.7) * 6);
        ctx.rotate(-0.24);
        const is = s * 0.92;
        for (let i = 0; i < 4; i++) {
            drawCrystalBlock(ctx, -is * 0.5, (i - 1.5) * is, is, 'I', { glow: true, skin, time: timeSec });
        }
        ctx.restore();

        // Center massive floating Magenta T-piece
        ctx.save();
        ctx.translate(cx, cy - s * 0.15 + Math.sin(timeSec * 1.3 + 1) * 7);
        ctx.rotate(0.05 * Math.sin(timeSec * 0.8));
        const cs = s * 1.26;
        [[-1.5, -0.8], [-0.5, -0.8], [0.5, -0.8], [-0.5, 0.2]].forEach(([bx, by]) => {
            drawCrystalBlock(ctx, bx * cs, by * cs, cs, 'T', { glow: true, skin, time: timeSec });
        });
        ctx.restore();

        // Right floating Gold O-piece
        ctx.save();
        ctx.translate(cx + w * 0.28, cy + Math.cos(timeSec * 1.5) * 6);
        ctx.rotate(0.2);
        const gs = s * 0.96;
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([bx, by]) => {
            drawCrystalBlock(ctx, (bx - 1) * gs, (by - 1) * gs, gs, 'O', { glow: true, skin, time: timeSec });
        });
        ctx.restore();
    }

    renderCardPreview(ctx, w, h, mode, timeSec, skin = 'crystal') {
        ctx.clearRect(0, 0, w, h);
        const cols = 6;
        const rows = 5;
        const cs = Math.floor(Math.min((w - 10) / cols, (h - 8) / rows));
        const ox = (w - cols * cs) / 2;
        const oy = (h - rows * cs) / 2;

        // Subtle grid
        ctx.strokeStyle = mode === 'fall' ? 'rgba(0, 229, 255, 0.14)' : 'rgba(224, 64, 251, 0.14)';
        ctx.lineWidth = 0.7;
        for (let r = 0; r <= rows; r++) {
            ctx.beginPath(); ctx.moveTo(ox, oy + r * cs); ctx.lineTo(ox + cols * cs, oy + r * cs); ctx.stroke();
        }
        for (let c = 0; c <= cols; c++) {
            ctx.beginPath(); ctx.moveTo(ox + c * cs, oy); ctx.lineTo(ox + c * cs, oy + rows * cs); ctx.stroke();
        }

        if (mode === 'fall') {
            // Static stack at bottom + falling cyan I-piece loop
            const stack = [
                [4, 0, 'Z'], [4, 1, 'Z'], [4, 2, 'I'], [4, 3, 'I'], [4, 4, 'T'],
                [3, 1, 'Z'], [3, 3, 'I'], [3, 4, 'T'], [2, 4, 'J']
            ];
            stack.forEach(([r, c, k]) => drawCrystalBlock(ctx, ox + c * cs, oy + r * cs, cs, k, { glow: false, skin }));
            const dropProgress = (timeSec * 0.65) % 1;
            const fy = -0.5 + dropProgress * 2.4;
            drawCrystalBlock(ctx, ox + 2 * cs, oy + fy * cs, cs, 'I', { glow: true, skin, time: timeSec });
            drawCrystalBlock(ctx, ox + 2 * cs, oy + (fy + 1) * cs, cs, 'I', { glow: true, skin, time: timeSec });
        } else {
            // Static base + hovering animated gold L-piece
            const base = [
                [4, 0, 'T'], [4, 1, 'T'], [4, 3, 'I'], [4, 4, 'I'],
                [3, 0, 'T'], [3, 1, 'T'], [2, 1, 'T']
            ];
            base.forEach(([r, c, k]) => drawCrystalBlock(ctx, ox + c * cs, oy + r * cs, cs, k, { glow: false, skin }));
            const hover = Math.sin(timeSec * 2.2) * 3;
            const lx = ox + 2.5 * cs;
            const ly = oy + 0.6 * cs + hover;
            // Snap ghost
            [[0, 0], [0, 1], [1, 1], [2, 1]].forEach(([dc, dr]) => {
                drawCrystalBlock(ctx, ox + (3 + dc) * cs, oy + (1 + dr) * cs, cs, 'O', { ghost: true });
                drawCrystalBlock(ctx, lx + dc * cs, ly + dr * cs, cs, 'O', { glow: true, skin, time: timeSec });
            });
        }
    }
}
