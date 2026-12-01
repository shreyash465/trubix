import { WORLDS, BLOCK_COLORS, BLOCK_SKINS, BOARD_THEMES, ACHIEVEMENTS, AVATARS, getWorldForLevel } from './core/config.js';
import { SaveManager, LeaderboardAdapter } from './core/save.js';
import { AudioEngine } from './audio/audio.js';
import { getFallLevel, getDragLevel, getDailyChallenge } from './campaigns/campaigns.js';
import { FallEngine } from './fall/fallEngine.js';
import { DragEngine } from './drag/dragEngine.js';
import { TrubixRenderer, drawCrystalBlock } from './ui/renderer.js';

const saveMgr = new SaveManager();
saveMgr.load();
const lb = new LeaderboardAdapter();
const audio = new AudioEngine();
const renderer = new TrubixRenderer();

let currentScreen = 'home';
let fallSubmode = 'campaign';
let dragSubmode = 'campaign';
let worldsMode = 'fall';
let lbCategory = 'fall_endless';

let activeEngine = null;
let activeMode = null; // 'fall' | 'drag'
let activeRunType = 'campaign'; // 'campaign' | 'endless' | 'daily'
let activeLevelConfig = null;
let activeWorld = WORLDS[0];

let lastFallBoardMetrics = null;
let lastDragBoardMetrics = null;
let lastFrameTime = performance.now();
let lastRenderStamp = 0;

let dragState = {
  active: false,
  slotIdx: -1,
  piece: null,
  hoverRow: -1,
  hoverCol: -1,
  clearPreview: null,
  isTouch: false
};

// --- Helpers ---
function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

function syncCanvasDpr(canvas) {
  if (!canvas) return { ctx: null, w: 0, h: 0 };
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function applySettings() {
  const s = saveMgr.data.settings;
  audio.applySettings(s);
  const fallRow = document.getElementById('fall-controls-row');
  if (fallRow) {
    fallRow.classList.toggle('left-handed', s.handedness === 'left');
  }
}

function getWorldForContext() {
  if ((activeMode === 'fall' || activeMode === 'drag') && activeLevelConfig?.world) {
    return activeLevelConfig.world;
  }
  return WORLDS[0];
}

function formatObjective(cfg, engine) {
  if (!cfg || !cfg.objective) return 'ENDLESS FLOW';
  const tier = cfg.difficultyTier ? `[${cfg.difficultyTier.toUpperCase()}] ` : '';
  const obj = cfg.objective;
  if (activeMode === 'fall') {
    if (obj.type === 'lines') return `${tier}Goal: Clear ${engine.lines} / ${obj.target} Lines`;
    if (obj.type === 'score') return `${tier}Goal: Score ${engine.score.toLocaleString()} / ${obj.target.toLocaleString()}`;
    if (obj.type === 'fourLines') return `${tier}Goal: 4-Line Clears ${engine.fourLineCount} / ${obj.target}`;
    if (obj.type === 'combo') return `${tier}Goal: Reach ${obj.target}x Combo (Best ${engine.maxCombo + 1}x)`;
    if (obj.type === 'timeLimit') return `${tier}Goal: ${engine.lines} / ${obj.lines} Lines`;
    if (obj.type === 'moveLimit') return `${tier}Goal: ${engine.lines} / ${obj.lines} Lines (${Math.max(0, obj.moveLimit - engine.piecesPlaced)} left)`;
  } else {
    if (obj.type === 'score') return `${tier}Goal: Score ${engine.score.toLocaleString()} / ${obj.target.toLocaleString()}`;
    if (obj.type === 'lines') return `${tier}Goal: Clears ${engine.linesCleared} / ${obj.target}`;
    if (obj.type === 'clearIce') return `${tier}Goal: Clear Ice (${engine.iceRemaining} left)`;
    if (obj.type === 'clearLocked') return `${tier}Goal: Unlock Blocks (${engine.lockedRemaining} left)`;
    if (obj.type === 'moveLimit') return `${tier}Goal: Score ${(obj.target || 800)} (${Math.max(0, (obj.moveLimit || 35) - engine.movesUsed)} moves left)`;
  }
  return 'COMPLETE OBJECTIVE';
}

// --- Screen Switching ---
function showScreen(name) {
  currentScreen = name;
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  const target = document.getElementById(`screen-${name}`);
  if (target) target.classList.add('active');

  const bottomNav = document.getElementById('bottom-nav');
  const isTabScreen = name === 'home' || name === 'worlds' || name === 'leaderboard' || name === 'profile';
  bottomNav.classList.toggle('hidden', !isTabScreen);

  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === name);
  });

  if (audio.isMusicPlaying) {
    audio.startMusic(isTabScreen ? 'menu' : 'gameplay');
  }

  if (name === 'home') {
    activeWorld = WORLDS[0];
    updateHomeUI();
  } else if (name === 'worlds') {
    document.getElementById('world-levels-panel').classList.add('hidden');
    updateWorldsUI();
  } else if (name === 'leaderboard') {
    updateLeaderboardUI();
  } else if (name === 'profile') {
    updateProfileUI();
  }
}

// --- Home UI ---
function updateHomeUI() {
  const d = saveMgr.data;
  const avatarObj = AVATARS.find((a) => a.id === d.profile.avatarId) || AVATARS[0];
  document.getElementById('home-avatar').textContent = avatarObj.emoji;
  document.getElementById('home-player-name').textContent = d.profile.name;
  document.getElementById('home-player-lv').textContent = `Lv. ${d.profile.level}`;
  const xpNeeded = d.profile.level * 150;
  document.getElementById('home-xp-fill').style.width = `${Math.min(100, (d.profile.xp / xpNeeded) * 100)}%`;

  document.getElementById('home-fall-lv').textContent = d.fall.highestUnlocked;
  document.getElementById('home-drag-lv').textContent = d.drag.highestUnlocked;

  document.getElementById('pill-fall-campaign').classList.toggle('active', fallSubmode === 'campaign');
  document.getElementById('pill-fall-endless').classList.toggle('active', fallSubmode === 'endless');
  document.getElementById('pill-drag-campaign').classList.toggle('active', dragSubmode === 'campaign');
  document.getElementById('pill-drag-endless').classList.toggle('active', dragSubmode === 'endless');

  const dailyState = saveMgr.getDailyState(getTodayKey());
  const statusEl = document.getElementById('home-daily-status');
  const giftEl = document.getElementById('home-daily-gift');
  if (dailyState.completed && !dailyState.claimed) {
    statusEl.textContent = 'COMPLETED — TAP TO CLAIM 🎁';
    statusEl.style.color = '#4ade80';
    giftEl.style.transform = 'scale(1.15)';
  } else if (dailyState.completed && dailyState.claimed) {
    statusEl.textContent = `CLAIMED · STREAK ${dailyState.streak}🔥`;
    statusEl.style.color = '#00e5ff';
    giftEl.style.transform = 'scale(1)';
  } else {
    statusEl.textContent = `NEW CHALLENGE · STREAK ${dailyState.streak}`;
    statusEl.style.color = '#facc15';
    giftEl.style.transform = 'scale(1)';
  }

  const progLv = Math.max(d.fall.highestUnlocked, d.drag.highestUnlocked);
  document.getElementById('home-total-level-label').textContent = `LEVEL ${String(progLv).padStart(2, '0')} / 1000`;
  document.getElementById('home-total-level-fill').style.width = `${Math.max(2, (progLv / 1000) * 100)}%`;
}

// --- Worlds UI ---
function updateWorldsUI() {
  const list = document.getElementById('worlds-list');
  list.innerHTML = '';
  const highest = worldsMode === 'fall' ? saveMgr.data.fall.highestUnlocked : saveMgr.data.drag.highestUnlocked;
  const levelsMap = worldsMode === 'fall' ? saveMgr.data.fall.levels : saveMgr.data.drag.levels;

  document.getElementById('worlds-mode-fall').classList.toggle('active', worldsMode === 'fall');
  document.getElementById('worlds-mode-drag').classList.toggle('active', worldsMode === 'drag');

  WORLDS.forEach((world) => {
    const unlocked = highest >= world.startLevel || world.id === 1;
    let clearedInWorld = 0;
    for (let lv = world.startLevel; lv <= world.endLevel; lv++) {
      if (levelsMap[lv]?.completed) clearedInWorld++;
    }

    const card = document.createElement('div');
    card.className = `world-card ${unlocked ? '' : 'locked'}`;
    card.style.borderLeft = `4px solid ${world.accent}`;
    card.innerHTML = `
      <div>
        <div style="font-weight:900;font-size:15px;color:${world.accent}">${world.id}. ${world.name}</div>
        <div style="font-size:11px;color:#93a8cf">${world.tagline} · Lv ${world.startLevel}–${world.endLevel}</div>
        <div style="font-size:10px;color:#cfe6ff;margin-top:3px">Cleared: ${clearedInWorld} / 100 · Reward: ${world.unlockReward}</div>
      </div>
      <div style="font-size:18px">${unlocked ? '▶' : '🔒'}</div>
    `;
    if (unlocked) {
      card.onclick = () => {
        audio.playClick();
        openWorldDetail(world);
      };
    } else {
      card.onclick = () => showToast(`Reach Level ${world.startLevel} to unlock ${world.name}`);
    }
    list.appendChild(card);
  });
}

function openWorldDetail(world) {
  const panel = document.getElementById('world-levels-panel');
  const grid = document.getElementById('world-levels-grid');
  document.getElementById('world-detail-title').textContent = `${world.id}. ${world.name}`;
  document.getElementById('world-detail-sub').textContent = `${worldsMode.toUpperCase()} · Levels ${world.startLevel}–${world.endLevel}`;
  grid.innerHTML = '';

  const highest = worldsMode === 'fall' ? saveMgr.data.fall.highestUnlocked : saveMgr.data.drag.highestUnlocked;
  const levelsMap = worldsMode === 'fall' ? saveMgr.data.fall.levels : saveMgr.data.drag.levels;

  for (let lv = world.startLevel; lv <= world.endLevel; lv++) {
    const unlocked = lv <= highest;
    const rec = levelsMap[lv];
    const stars = rec?.stars || 0;
    const btn = document.createElement('button');
    btn.className = `level-tile ${unlocked ? '' : 'locked'}`;
    btn.style.borderColor = unlocked ? world.accent : 'rgba(255,255,255,0.12)';
    btn.innerHTML = `
      <span>${lv}</span>
      <span class="stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</span>
    `;
    if (unlocked) {
      btn.onclick = () => {
        audio.playClick();
        audio.startMusic();
        panel.classList.add('hidden');
        if (worldsMode === 'fall') startFallGame({ runType: 'campaign', levelNum: lv });
        else startDragGame({ runType: 'campaign', levelNum: lv });
      };
    }
    grid.appendChild(btn);
  }
  panel.classList.remove('hidden');
}

// --- Leaderboard UI ---
function updateLeaderboardUI() {
  const list = document.getElementById('leaderboard-list');
  list.innerHTML = '';
  document.querySelectorAll('[data-lb]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lb === lbCategory);
  });

  const rows = lb.getBoard(lbCategory, saveMgr.data);
  rows.forEach((entry) => {
    const av = AVATARS.find((a) => a.id === entry.avatarId) || AVATARS[0];
    const row = document.createElement('div');
    row.className = `lb-row ${entry.isPlayer ? 'me' : ''}`;
    const unit = lbCategory === 'campaign_stars' ? ' ★' : ' pts';
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-weight:900;width:28px;color:${entry.rank <= 3 ? '#ffab00' : '#8ea4cc'}">#${entry.rank}</span>
        <span style="font-size:18px">${av.emoji}</span>
        <span style="font-weight:800;font-size:13px">${entry.name}${entry.isPlayer ? ' (YOU)' : ''}</span>
      </div>
      <span style="font-weight:900;color:#00e5ff">${entry.score.toLocaleString()}${unit}</span>
    `;
    list.appendChild(row);
  });
}

// --- Profile UI ---
function updateProfileUI() {
  const d = saveMgr.data;
  document.getElementById('profile-coins').textContent = d.profile.coins;
  const container = document.getElementById('profile-content');
  const totalStars = saveMgr.getTotalStars();

  container.innerHTML = `
    <div class="panel-card">
      <div style="font-size:11px;color:#8ea4cc;font-weight:800;margin-bottom:6px">PLAYER NAME</div>
      <div style="display:flex;gap:8px">
        <input id="prof-name-inp" type="text" maxlength="16" value="${d.profile.name}" style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid rgba(0,229,255,0.4);background:#070d22;color:#fff;font-weight:700" />
        <button id="prof-name-save" class="tab-chip active" style="flex:0 0 auto;padding:8px 14px">SAVE</button>
      </div>
      <div style="font-size:11px;color:#8ea4cc;font-weight:800;margin:10px 0 6px">CHOOSE AVATAR</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px" id="prof-avatars"></div>
    </div>

    <div class="panel-card">
      <div style="font-size:11px;color:#8ea4cc;font-weight:800;margin-bottom:6px">CAREER STATS</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px">
        <div>FALL Endless: <strong style="color:#00e5ff">${d.fall.endlessBestScore.toLocaleString()}</strong></div>
        <div>DRAG Endless: <strong style="color:#e040fb">${d.drag.endlessBestScore.toLocaleString()}</strong></div>
        <div>Total Stars: <strong style="color:#ffab00">${totalStars} ★</strong></div>
        <div>Games Played: <strong>${d.fall.stats.gamesPlayed + d.drag.stats.gamesPlayed}</strong></div>
      </div>
    </div>

    <div class="panel-card">
      <div style="font-size:11px;color:#8ea4cc;font-weight:800;margin-bottom:6px">BLOCK SKINS</div>
      <div style="display:flex;flex-direction:column;gap:6px" id="prof-skins"></div>
    </div>

    <div class="panel-card">
      <div style="font-size:11px;color:#8ea4cc;font-weight:800;margin-bottom:6px">ACHIEVEMENTS (${d.achievements.unlocked.length}/${ACHIEVEMENTS.length})</div>
      <div style="display:flex;flex-direction:column;gap:6px" id="prof-achs"></div>
    </div>
  `;

  document.getElementById('prof-name-save').onclick = () => {
    const val = document.getElementById('prof-name-inp').value.trim();
    if (val) {
      d.profile.name = val;
      saveMgr.save();
      audio.playClick();
      updateHomeUI();
      showToast('Profile name updated');
    }
  };

  const avWrap = document.getElementById('prof-avatars');
  AVATARS.forEach((av) => {
    const b = document.createElement('button');
    b.className = `tab-chip ${d.profile.avatarId === av.id ? 'active' : ''}`;
    b.style.fontSize = '20px';
    b.textContent = av.emoji;
    b.onclick = () => {
      d.profile.avatarId = av.id;
      saveMgr.save();
      audio.playClick();
      updateProfileUI();
      updateHomeUI();
    };
    avWrap.appendChild(b);
  });

  const skinWrap = document.getElementById('prof-skins');
  BLOCK_SKINS.forEach((skin) => {
    const owned = d.profile.unlockedSkins.includes(skin.id);
    const active = d.profile.activeSkin === skin.id;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:12px';
    row.innerHTML = `<span><strong>${skin.name}</strong> — <span style="color:#8ea4cc">${skin.description}</span></span>`;
    const btn = document.createElement('button');
    btn.className = `tab-chip ${active ? 'active' : ''}`;
    btn.style.flex = '0 0 auto';
    btn.textContent = active ? 'EQUIPPED' : owned ? 'EQUIP' : `💎 ${skin.unlockCost}`;
    btn.onclick = () => {
      audio.playClick();
      if (owned) {
        d.profile.activeSkin = skin.id;
        saveMgr.save();
        updateProfileUI();
      } else {
        const res = saveMgr.unlockSkin(skin.id, skin.unlockCost);
        if (res) {
          d.profile.activeSkin = skin.id;
          saveMgr.save();
          audio.playReward();
          showToast(`Unlocked ${skin.name}!`);
          updateProfileUI();
        } else {
          showToast(`Need ${skin.unlockCost} 💎`);
        }
      }
    };
    row.appendChild(btn);
    skinWrap.appendChild(row);
  });

  const achWrap = document.getElementById('prof-achs');
  ACHIEVEMENTS.forEach((ach) => {
    const done = d.achievements.unlocked.includes(ach.id);
    const row = document.createElement('div');
    row.style.cssText = `display:flex;justify-content:space-between;align-items:center;font-size:11px;opacity:${done ? 1 : 0.55}`;
    row.innerHTML = `<span>${done ? '🏆' : '🔒'} <strong>${ach.title}</strong> — ${ach.description}</span><span style="color:#ffab00">+${ach.rewardCoins}💎</span>`;
    achWrap.appendChild(row);
  });
}

// --- Modals ---
function showModal(htmlBuilder) {
  const back = document.getElementById('modal-backdrop');
  const card = document.getElementById('modal-card');
  card.innerHTML = '';
  htmlBuilder(card, closeModal);
  back.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

function showPauseModal() {
  if (!activeEngine) return;
  activeEngine.paused = true;
  showModal((card) => {
    card.innerHTML = `<div class="modal-title">PAUSED</div>`;
    const resume = document.createElement('button');
    resume.className = 'modal-btn';
    resume.textContent = '▶ RESUME';
    resume.onclick = () => {
      audio.playClick();
      closeModal();
      if (activeEngine) activeEngine.paused = false;
    };

    const restart = document.createElement('button');
    restart.className = 'modal-btn secondary';
    restart.textContent = '↻ RESTART';
    restart.onclick = () => {
      audio.playClick();
      closeModal();
      if (activeMode === 'fall') startFallGame({ runType: activeRunType, levelNum: activeLevelConfig?.level || 1, customConfig: activeRunType === 'daily' ? activeLevelConfig : null });
      else startDragGame({ runType: activeRunType, levelNum: activeLevelConfig?.level || 1, customConfig: activeRunType === 'daily' ? activeLevelConfig : null });
    };

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'modal-btn secondary';
    settingsBtn.textContent = '⚙ SETTINGS';
    settingsBtn.onclick = () => {
      audio.playClick();
      showSettingsModal(true);
    };

    const home = document.createElement('button');
    home.className = 'modal-btn danger';
    home.textContent = '⌂ EXIT TO HOME';
    home.onclick = () => {
      audio.playClick();
      closeModal();
      activeEngine = null;
      activeMode = null;
      showScreen('home');
    };

    card.append(resume, restart, settingsBtn, home);
  });
}

function showSettingsModal(fromPause = false) {
  const s = saveMgr.data.settings;
  showModal((card) => {
    card.innerHTML = `
      <div class="modal-title">SETTINGS</div>
      <div class="setting-row"><span>Music Volume</span><input id="set-music" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}"></div>
      <div class="setting-row"><span>SFX Volume</span><input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}"></div>
      <div class="setting-row"><span>Mute All</span><input id="set-mute" type="checkbox" ${s.muted ? 'checked' : ''}></div>
      <div class="setting-row"><span>Haptics</span><input id="set-haptics" type="checkbox" ${s.haptics ? 'checked' : ''}></div>
      <div class="setting-row"><span>Target FPS</span><select id="set-fps"><option value="60" ${s.fpsCap === 60 ? 'selected' : ''}>60</option><option value="90" ${s.fpsCap === 90 ? 'selected' : ''}>90</option><option value="120" ${s.fpsCap === 120 ? 'selected' : ''}>120</option></select></div>
      <div class="setting-row"><span>Graphics</span><select id="set-gfx"><option value="high" ${s.graphics === 'high' ? 'selected' : ''}>High</option><option value="medium" ${s.graphics === 'medium' ? 'selected' : ''}>Medium</option><option value="low" ${s.graphics === 'low' ? 'selected' : ''}>Low</option></select></div>
      <div class="setting-row"><span>Controls</span><select id="set-hand"><option value="right" ${s.handedness === 'right' ? 'selected' : ''}>Right Handed</option><option value="left" ${s.handedness === 'left' ? 'selected' : ''}>Left Handed</option></select></div>
      <div class="setting-row"><span>Touch Sensitivity</span><input id="set-sens" type="range" min="0.6" max="1.4" step="0.1" value="${s.touchSensitivity}"></div>
    `;

    card.querySelector('#set-music').oninput = (e) => { s.musicVolume = parseFloat(e.target.value); applySettings(); saveMgr.save(); };
    card.querySelector('#set-sfx').oninput = (e) => { s.sfxVolume = parseFloat(e.target.value); applySettings(); saveMgr.save(); };
    card.querySelector('#set-mute').onchange = (e) => { s.muted = e.target.checked; applySettings(); saveMgr.save(); };
    card.querySelector('#set-haptics').onchange = (e) => { s.haptics = e.target.checked; applySettings(); saveMgr.save(); };
    card.querySelector('#set-fps').onchange = (e) => { s.fpsCap = parseInt(e.target.value, 10); saveMgr.save(); };
    card.querySelector('#set-gfx').onchange = (e) => { s.graphics = e.target.value; saveMgr.save(); };
    card.querySelector('#set-hand').onchange = (e) => { s.handedness = e.target.value; applySettings(); saveMgr.save(); };
    card.querySelector('#set-sens').oninput = (e) => { s.touchSensitivity = parseFloat(e.target.value); saveMgr.save(); };

    let resetArmed = false;
    const resetBtn = document.createElement('button');
    resetBtn.className = 'modal-btn danger';
    resetBtn.textContent = 'RESET SAVE PROGRESS';
    resetBtn.onclick = () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'TAP AGAIN TO CONFIRM WIPE';
      } else {
        saveMgr.resetProgress();
        closeModal();
        updateHomeUI();
        showToast('Progress reset');
      }
    };

    const doneBtn = document.createElement('button');
    doneBtn.className = 'modal-btn';
    doneBtn.textContent = 'DONE';
    doneBtn.onclick = () => {
      audio.playClick();
      if (fromPause) showPauseModal();
      else closeModal();
    };

    card.append(resetBtn, doneBtn);
  });
}

function showResultModal({ won, score, xpGain, coinGain, subtitle }) {
  showModal((card) => {
    const title = won ? 'LEVEL COMPLETE!' : (activeRunType === 'endless' ? 'RUN COMPLETE' : 'GAME OVER');
    const col = won ? '#4ade80' : '#ff2a85';
    card.innerHTML = `
      <div class="modal-title" style="color:${col}">${title}</div>
      <div style="text-align:center;color:#93a8cf;font-size:12px">${subtitle}</div>
      <div style="text-align:center;font-size:28px;font-weight:900;color:#fff">${score.toLocaleString()} pts</div>
      <div style="display:flex;justify-content:center;gap:16px;font-size:13px;font-weight:800">
        <span style="color:#00e5ff">+${xpGain} XP</span>
        <span style="color:#ffab00">+${coinGain} 💎</span>
      </div>
    `;

    if (won && activeRunType === 'campaign' && (activeLevelConfig?.level || 1) < 1000) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'modal-btn';
      nextBtn.textContent = `NEXT LEVEL (${activeLevelConfig.level + 1}) ▶`;
      nextBtn.onclick = () => {
        audio.playClick();
        closeModal();
        const nextLv = activeLevelConfig.level + 1;
        if (activeMode === 'fall') startFallGame({ runType: 'campaign', levelNum: nextLv });
        else startDragGame({ runType: 'campaign', levelNum: nextLv });
      };
      card.appendChild(nextBtn);
    }

    const retryBtn = document.createElement('button');
    retryBtn.className = 'modal-btn secondary';
    retryBtn.textContent = '↻ PLAY AGAIN';
    retryBtn.onclick = () => {
      audio.playClick();
      closeModal();
      if (activeMode === 'fall') startFallGame({ runType: activeRunType, levelNum: activeLevelConfig?.level || 1, customConfig: activeRunType === 'daily' ? activeLevelConfig : null });
      else startDragGame({ runType: activeRunType, levelNum: activeLevelConfig?.level || 1, customConfig: activeRunType === 'daily' ? activeLevelConfig : null });
    };

    const homeBtn = document.createElement('button');
    homeBtn.className = 'modal-btn danger';
    homeBtn.textContent = '⌂ HOME';
    homeBtn.onclick = () => {
      audio.playClick();
      closeModal();
      activeEngine = null;
      activeMode = null;
      showScreen('home');
    };

    card.append(retryBtn, homeBtn);
  });
}

// --- Gameplay Launchers ---
function startFallGame({ runType = 'campaign', levelNum = 1, customConfig = null }) {
  activeMode = 'fall';
  activeRunType = runType;
  activeLevelConfig = customConfig || (runType === 'endless' ? null : getFallLevel(levelNum));
  activeWorld = activeLevelConfig?.world || WORLDS[0];

  showScreen('fall');
  document.getElementById('fall-mode-badge').textContent =
    runType === 'endless' ? 'ENDLESS FALL' : runType === 'daily' ? 'DAILY FALL' : `${activeWorld.name.toUpperCase()} · LV ${activeLevelConfig.level}`;

  const banner = document.getElementById('fall-objective-banner');
  banner.classList.toggle('hidden', runType === 'endless');

  activeEngine = new FallEngine({
    mode: runType,
    levelConfig: activeLevelConfig,
    callbacks: {
      onMove: () => audio.playMove(),
      onRotate: () => audio.playRotate(),
      onLand: () => audio.playLand(),
      onHardDrop: ({ col, startY, endY, widthCells, piece }) => {
        audio.playHardDrop();
        if (lastFallBoardMetrics) {
          const pCol = BLOCK_COLORS[piece]?.glow || '#00e5ff';
          renderer.spawnHardDropTrail(col, Math.max(0, startY), Math.max(0, endY), widthCells, lastFallBoardMetrics, pCol);
          renderer.triggerShake(3.5, 0.12);
        }
      },
      onLineClear: ({ rows, count, score, combo }) => {
        audio.playLineClear(count, combo);
        if (lastFallBoardMetrics) {
          renderer.spawnLineClearEffect(rows, [], lastFallBoardMetrics, activeWorld.accent);
          const label = combo > 1 ? `COMBO ×${combo}` : count >= 4 ? 'QUAD LASER!' : `${count} LINE${count > 1 ? 'S' : ''}`;
          renderer.spawnPopup(label, `+${score.toLocaleString()}`, lastFallBoardMetrics.boardX + lastFallBoardMetrics.boardW / 2, lastFallBoardMetrics.boardY + (rows[0] || 8) * lastFallBoardMetrics.cellSize, count >= 4 ? '#ffab00' : '#00e5ff');
          if (count >= 4 || combo > 1) renderer.triggerShake(6, 0.22);
        }
      },
      onLevelUp: ({ level }) => {
        audio.playLevelUp();
        if (lastFallBoardMetrics) {
          renderer.spawnPopup(`LEVEL ${level}`, 'FLOW ACCELERATED', lastFallBoardMetrics.boardX + lastFallBoardMetrics.boardW / 2, lastFallBoardMetrics.boardY + lastFallBoardMetrics.boardH * 0.35, '#e040fb');
        }
      },
      onWin: () => {
        audio.playWin();
        const xp = 60 + (activeLevelConfig?.worldId || 1) * 15;
        const coins = activeLevelConfig?.rewardCoins || 50;
        if (activeRunType === 'daily') saveMgr.completeDaily(getTodayKey(), activeEngine.score);
        else saveMgr.recordFallCampaignClear(activeLevelConfig.level, activeEngine.score, 3);
        saveMgr.addXpAndCoins(xp, coins);
        showResultModal({ won: true, score: activeEngine.score, xpGain: xp, coinGain: coins, subtitle: activeLevelConfig?.title || 'TRUBIX FALL' });
      },
      onGameOver: () => {
        audio.playGameOver();
        const xp = Math.max(15, Math.floor(activeEngine.lines * 5));
        const coins = Math.max(5, Math.floor(activeEngine.lines * 2));
        if (activeRunType === 'endless') saveMgr.recordFallEndless(activeEngine.score, activeEngine.lines, activeEngine.fourLineCount, activeEngine.maxCombo + 1);
        saveMgr.addXpAndCoins(xp, coins);
        showResultModal({ won: false, score: activeEngine.score, xpGain: xp, coinGain: coins, subtitle: `Lines Cleared: ${activeEngine.lines}` });
      }
    }
  });
  updateFallHUD();
}

function updateFallHUD() {
  if (!activeEngine || activeMode !== 'fall') return;
  document.getElementById('fall-hud-level').textContent = activeRunType === 'endless' ? activeEngine.level : (activeLevelConfig?.level || 1);
  document.getElementById('fall-hud-score').textContent = activeEngine.score.toLocaleString();
  document.getElementById('fall-hud-lines').textContent = activeEngine.lines;
  if (activeRunType !== 'endless' && activeLevelConfig) {
    document.getElementById('fall-objective-text').textContent = formatObjective(activeLevelConfig, activeEngine);
    const tLim = activeLevelConfig.objective?.timeLimitSec;
    document.getElementById('fall-objective-timer').textContent = tLim ? `${Math.max(0, Math.ceil(tLim - activeEngine.elapsedSec))}s` : '';
  }
}

function startDragGame({ runType = 'campaign', levelNum = 1, customConfig = null }) {
  activeMode = 'drag';
  activeRunType = runType;
  activeLevelConfig = customConfig || (runType === 'endless' ? null : getDragLevel(levelNum));
  activeWorld = activeLevelConfig?.world || WORLDS[0];

  showScreen('drag');
  document.getElementById('drag-mode-badge').textContent =
    runType === 'endless' ? 'ENDLESS DRAG' : runType === 'daily' ? 'DAILY DRAG' : `${activeWorld.name.toUpperCase()} · LV ${activeLevelConfig.level}`;

  const banner = document.getElementById('drag-objective-banner');
  banner.classList.toggle('hidden', runType === 'endless');

  activeEngine = new DragEngine({
    mode: runType,
    levelConfig: activeLevelConfig,
    gridSize: activeLevelConfig?.gridSize || 9,
    callbacks: {
      onPlace: () => audio.playDragPlace(),
      onBomb: (cells) => {
        audio.playBomb();
        if (lastDragBoardMetrics && cells[0]) {
          renderer.spawnPopup('BLAST!', '+150', lastDragBoardMetrics.boardX + (cells[0].c + 0.5) * lastDragBoardMetrics.cellSize, lastDragBoardMetrics.boardY + cells[0].r * lastDragBoardMetrics.cellSize, '#ff3d00');
          renderer.triggerShake(7, 0.25);
        }
      },
      onClear: ({ rows, cols, combo, score }) => {
        audio.playLineClear(rows.length + cols.length, combo);
        if (lastDragBoardMetrics) {
          renderer.spawnLineClearEffect(rows, cols, lastDragBoardMetrics, '#e040fb');
          const label = combo > 1 ? `COMBO ×${combo}` : `${rows.length + cols.length} LINE${rows.length + cols.length > 1 ? 'S' : ''}!`;
          renderer.spawnPopup(label, `+${score.toLocaleString()}`, lastDragBoardMetrics.boardX + lastDragBoardMetrics.boardW / 2, lastDragBoardMetrics.boardY + lastDragBoardMetrics.boardH * 0.45, '#00e5ff');
          renderer.triggerShake(5, 0.18);
        }
      },
      onInvalid: () => audio.playInvalid(),
      onWin: () => {
        audio.playWin();
        const xp = 65 + (activeLevelConfig?.worldId || 1) * 15;
        const coins = activeLevelConfig?.rewardCoins || 50;
        if (activeRunType === 'daily') saveMgr.completeDaily(getTodayKey(), activeEngine.score);
        else saveMgr.recordDragCampaignClear(activeLevelConfig.level, activeEngine.score, 3);
        saveMgr.addXpAndCoins(xp, coins);
        showResultModal({ won: true, score: activeEngine.score, xpGain: xp, coinGain: coins, subtitle: activeLevelConfig?.title || 'TRUBIX DRAG' });
      },
      onGameOver: () => {
        audio.playGameOver();
        const xp = Math.max(15, Math.floor(activeEngine.linesCleared * 8));
        const coins = Math.max(5, Math.floor(activeEngine.linesCleared * 3));
        if (activeRunType === 'endless') saveMgr.recordDragEndless(activeEngine.score, activeEngine.linesCleared, activeEngine.maxCombo, activeEngine.bombsUsed);
        saveMgr.addXpAndCoins(xp, coins);
        showResultModal({ won: false, score: activeEngine.score, xpGain: xp, coinGain: coins, subtitle: `Lines Cleared: ${activeEngine.linesCleared}` });
      }
    }
  });
  updateDragHUD();
  renderDragTraySlots();
}

function updateDragHUD() {
  if (!activeEngine || activeMode !== 'drag') return;
  document.getElementById('drag-hud-level').textContent = activeRunType === 'endless' ? Math.max(1, 1 + Math.floor(activeEngine.linesCleared / 5)) : (activeLevelConfig?.level || 1);
  document.getElementById('drag-hud-score').textContent = activeEngine.score.toLocaleString();
  document.getElementById('drag-hud-lines').textContent = activeEngine.linesCleared;
  if (activeRunType !== 'endless' && activeLevelConfig) {
    document.getElementById('drag-objective-text').textContent = formatObjective(activeLevelConfig, activeEngine);
  }
}

function renderDragTraySlots() {
  if (!activeEngine || activeMode !== 'drag') return;
  const skin = saveMgr.data.profile.activeSkin;
  const t = performance.now() / 1000;
  document.querySelectorAll('#drag-tray .tray-slot').forEach((slotEl) => {
    const idx = parseInt(slotEl.dataset.slot, 10);
    const piece = activeEngine.tray[idx];
    const hiddenByDrag = dragState.active && dragState.slotIdx === idx;
    slotEl.classList.toggle('empty', !piece || piece.placed || hiddenByDrag);
    const c = slotEl.querySelector('canvas');
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (piece && !piece.placed && !hiddenByDrag) {
      renderer.renderDragTrayPiece(ctx, c.width, c.height, piece, skin, t);
    }
  });
}

// --- Main Animation Loop ---
function mainLoop(now) {
  requestAnimationFrame(mainLoop);
  const fpsCap = saveMgr.data.settings.fpsCap || 60;
  const minInterval = 1000 / fpsCap - 1.5;
  if (now - lastRenderStamp < minInterval) return;
  lastRenderStamp = now;

  const dtMs = Math.min(50, now - lastFrameTime);
  lastFrameTime = now;
  const timeSec = now / 1000;
  const s = saveMgr.data.settings;
  const skin = saveMgr.data.profile.activeSkin;

  renderer.update(dtMs);

  // Backdrop across whole app
  const bg = syncCanvasDpr(document.getElementById('bg-canvas'));
  if (bg.ctx) renderer.renderBackdrop(bg.ctx, bg.w, bg.h, getWorldForContext(), s.graphics);

  if (currentScreen === 'home') {
    const hero = syncCanvasDpr(document.getElementById('hero-blocks-canvas'));
    if (hero.ctx) renderer.renderHomeHeroCanvas(hero.ctx, hero.w, hero.h, timeSec, skin);

    const pFall = syncCanvasDpr(document.getElementById('preview-fall-canvas'));
    if (pFall.ctx) renderer.renderCardPreview(pFall.ctx, pFall.w, pFall.h, 'fall', timeSec, skin);

    const pDrag = syncCanvasDpr(document.getElementById('preview-drag-canvas'));
    if (pDrag.ctx) renderer.renderCardPreview(pDrag.ctx, pDrag.w, pDrag.h, 'drag', timeSec, skin);
  } else if (currentScreen === 'fall' && activeEngine) {
    activeEngine.update(dtMs);
    updateFallHUD();
    const fb = syncCanvasDpr(document.getElementById('fall-board-canvas'));
    if (fb.ctx) {
      lastFallBoardMetrics = renderer.renderFallBoard(fb.ctx, fb.w, fb.h, activeEngine, activeWorld, { ...s, activeSkin: skin });
    }
    const nextC = document.getElementById('fall-next-canvas');
    if (nextC) {
      const nCtx = nextC.getContext('2d');
      nCtx.clearRect(0, 0, nextC.width, nextC.height);
      const upcoming = activeEngine.queue.slice(0, 3);
      upcoming.forEach((tKey, i) => {
        nCtx.save();
        nCtx.translate(0, i * 62);
        renderer.renderPiecePreview(nCtx, nextC.width, 58, tKey, skin);
        nCtx.restore();
      });
    }
    const holdC = document.getElementById('fall-hold-canvas');
    if (holdC) {
      const hCtx = holdC.getContext('2d');
      renderer.renderPiecePreview(hCtx, holdC.width, holdC.height, activeEngine.holdType, skin);
    }
  } else if (currentScreen === 'drag' && activeEngine) {
    activeEngine.update(dtMs);
    updateDragHUD();
    const db = syncCanvasDpr(document.getElementById('drag-board-canvas'));
    if (db.ctx) {
      lastDragBoardMetrics = renderer.renderDragBoard(db.ctx, db.w, db.h, activeEngine, activeWorld, dragState, { ...s, activeSkin: skin });
    }
  }
}

// --- Boot & Event Wiring ---
document.addEventListener('DOMContentLoaded', () => {
  applySettings();
  showScreen('home');

  // Bottom Navigation
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.onclick = () => {
      audio.playClick();
      showScreen(btn.dataset.tab);
    };
  });

  document.getElementById('btn-header-profile').onclick = () => { audio.playClick(); showScreen('profile'); };
  document.getElementById('btn-home-settings').onclick = () => { audio.playClick(); showSettingsModal(false); };

  // Home Submodes
  document.getElementById('pill-fall-campaign').onclick = () => { audio.playClick(); fallSubmode = 'campaign'; updateHomeUI(); };
  document.getElementById('pill-fall-endless').onclick = () => { audio.playClick(); fallSubmode = 'endless'; updateHomeUI(); };
  document.getElementById('pill-drag-campaign').onclick = () => { audio.playClick(); dragSubmode = 'campaign'; updateHomeUI(); };
  document.getElementById('pill-drag-endless').onclick = () => { audio.playClick(); dragSubmode = 'endless'; updateHomeUI(); };

  // Boot soothing menu retro track on first interaction
  const unlockMenuAudio = () => {
    audio.ensureContext();
    if (!audio.isMusicPlaying) {
      audio.startMusic(currentScreen === 'fall' || currentScreen === 'drag' ? 'gameplay' : 'menu');
    }
    window.removeEventListener('pointerdown', unlockMenuAudio);
    window.removeEventListener('keydown', unlockMenuAudio);
  };
  window.addEventListener('pointerdown', unlockMenuAudio, { once: true });
  window.addEventListener('keydown', unlockMenuAudio, { once: true });

  // Home Play CTAs
  document.getElementById('btn-play-fall').onclick = () => {
    audio.ensureContext();
    audio.playClick();
    startFallGame({ runType: fallSubmode, levelNum: saveMgr.data.fall.highestUnlocked });
    audio.startMusic('gameplay');
  };
  document.getElementById('btn-play-drag').onclick = () => {
    audio.ensureContext();
    audio.playClick();
    startDragGame({ runType: dragSubmode, levelNum: saveMgr.data.drag.highestUnlocked });
    audio.startMusic('gameplay');
  };

  // Daily Challenge
  document.getElementById('btn-daily-challenge').onclick = () => {
    audio.ensureContext();
    const today = getTodayKey();
    const st = saveMgr.getDailyState(today);
    if (st.completed && !st.claimed) {
      const reward = saveMgr.claimDailyReward(today);
      if (reward) {
        audio.playReward();
        showToast(`Claimed +${reward.coins} 💎 & +${reward.xp} XP!`);
        updateHomeUI();
      }
    } else if (st.completed && st.claimed) {
      showToast('Today’s challenge already claimed! Come back tomorrow.');
    } else {
      const daily = getDailyChallenge(today);
      audio.playClick();
      if (daily.mode === 'fall') startFallGame({ runType: 'daily', customConfig: daily.config });
      else startDragGame({ runType: 'daily', customConfig: daily.config });
      audio.startMusic('gameplay');
    }
  };

  // Worlds controls
  document.getElementById('worlds-mode-fall').onclick = () => { audio.playClick(); worldsMode = 'fall'; updateWorldsUI(); };
  document.getElementById('worlds-mode-drag').onclick = () => { audio.playClick(); worldsMode = 'drag'; updateWorldsUI(); };
  document.getElementById('btn-back-worlds').onclick = () => { audio.playClick(); document.getElementById('world-levels-panel').classList.add('hidden'); };

  // Leaderboard tabs
  document.querySelectorAll('[data-lb]').forEach((btn) => {
    btn.onclick = () => { audio.playClick(); lbCategory = btn.dataset.lb; updateLeaderboardUI(); };
  });

  // Pause buttons
  document.getElementById('btn-fall-pause').onclick = () => { audio.playClick(); showPauseModal(); };
  document.getElementById('btn-drag-pause').onclick = () => { audio.playClick(); showPauseModal(); };

  // FALL On-Screen Arrow & Drop Controls (DAS/ARR repeat — zero horizontal touch drag!)
  let dasTimer = null;
  let arrTimer = null;
  const clearArrowRepeat = () => {
    clearTimeout(dasTimer);
    clearInterval(arrTimer);
    dasTimer = null;
    arrTimer = null;
  };
  const bindArrowBtn = (btnId, dx) => {
    const el = document.getElementById(btnId);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      clearArrowRepeat();
      if (!activeEngine || activeMode !== 'fall' || activeEngine.paused) return;
      activeEngine.move(dx, 0);
      const dasMs = saveMgr.data.settings.dasMs || 145;
      const arrMs = saveMgr.data.settings.arrMs || 55;
      dasTimer = setTimeout(() => {
        arrTimer = setInterval(() => {
          if (activeEngine && activeMode === 'fall' && !activeEngine.paused) activeEngine.move(dx, 0);
        }, arrMs);
      }, dasMs);
    });
    el.addEventListener('pointerup', clearArrowRepeat);
    el.addEventListener('pointerleave', clearArrowRepeat);
    el.addEventListener('pointercancel', clearArrowRepeat);
  };

  bindArrowBtn('btn-fall-left', -1);
  bindArrowBtn('btn-fall-right', 1);

  document.getElementById('btn-fall-rotate').onclick = () => activeEngine && activeMode === 'fall' && !activeEngine.paused && activeEngine.rotate(1);
  document.getElementById('btn-fall-hold').onclick = () => {
    if (activeEngine && activeMode === 'fall' && !activeEngine.paused && activeEngine.hold()) audio.playClick();
  };
  document.getElementById('btn-fall-hard').onclick = () => activeEngine && activeMode === 'fall' && !activeEngine.paused && activeEngine.hardDrop();

  let softRepeatTimer = null;
  const softBtn = document.getElementById('btn-fall-soft');
  softBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activeEngine && activeMode === 'fall' && !activeEngine.paused) activeEngine.softDrop();
    clearInterval(softRepeatTimer);
    softRepeatTimer = setInterval(() => {
      if (activeEngine && activeMode === 'fall' && !activeEngine.paused) activeEngine.softDrop();
    }, 65);
  });
  window.addEventListener('pointerup', () => { clearInterval(softRepeatTimer); clearArrowRepeat(); });
  window.addEventListener('pointercancel', () => { clearInterval(softRepeatTimer); clearArrowRepeat(); });

  // FALL Board: clean tap-to-rotate only (simple left/right arrows control horizontal placement)
  const fallCanvas = document.getElementById('fall-board-canvas');
  fallCanvas.addEventListener('pointerdown', (e) => {
    if (!activeEngine || activeMode !== 'fall' || activeEngine.paused) return;
    e.preventDefault();
    activeEngine.rotate(1);
  });

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (!activeEngine) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      const modalOpen = !document.getElementById('modal-backdrop').classList.contains('hidden');
      if (modalOpen) {
        closeModal();
        activeEngine.paused = false;
      } else {
        showPauseModal();
      }
      return;
    }
    if (activeMode !== 'fall' || activeEngine.paused) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') activeEngine.move(-1, 0);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') activeEngine.move(1, 0);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') activeEngine.rotate(1);
    else if (e.code === 'KeyZ') activeEngine.rotate(-1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') activeEngine.softDrop();
    else if (e.code === 'Space') { e.preventDefault(); activeEngine.hardDrop(); }
    else if (e.code === 'KeyC' || e.code === 'ShiftLeft') activeEngine.hold();
  });

  // DRAG Interactive Tray & Pointer Drag
  const floatCanvas = document.getElementById('drag-floating-canvas');
  const floatCtx = floatCanvas.getContext('2d');
  const dragBoardCanvas = document.getElementById('drag-board-canvas');

  function updateDragHover(clientX, clientY) {
    if (!dragState.active || !dragState.piece || !lastDragBoardMetrics) return;
    const liftY = dragState.isTouch ? 54 : 0;
    const px = clientX;
    const py = clientY - liftY;
    const cs = lastDragBoardMetrics.cellSize;
    const mat = dragState.piece.matrix;
    const rows = mat.length;
    const cols = mat[0].length;

    // Position floating preview canvas
    const fw = Math.ceil(cols * cs + 12);
    const fh = Math.ceil(rows * cs + 12);
    if (floatCanvas.width !== fw || floatCanvas.height !== fh) {
      floatCanvas.width = fw;
      floatCanvas.height = fh;
    }
    floatCanvas.style.width = `${fw}px`;
    floatCanvas.style.height = `${fh}px`;
    floatCanvas.style.left = `${px - fw / 2}px`;
    floatCanvas.style.top = `${py - fh / 2}px`;

    floatCtx.clearRect(0, 0, fw, fh);
    const skin = saveMgr.data.profile.activeSkin;
    const tSec = performance.now() / 1000;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mat[r][c]) {
          drawCrystalBlock(floatCtx, 6 + c * cs, 6 + r * cs, cs, dragState.piece.colorKey, {
            type: dragState.piece.special || 'NORMAL',
            glow: true,
            skin,
            time: tSec
          });
        }
      }
    }

    // Snap math relative to board canvas client rect
    const rect = dragBoardCanvas.getBoundingClientRect();
    const localX = px - rect.left - lastDragBoardMetrics.boardX;
    const localY = py - rect.top - lastDragBoardMetrics.boardY;
    const startCol = Math.round(localX / cs - cols / 2);
    const startRow = Math.round(localY / cs - rows / 2);

    if (localX >= -cs && localY >= -cs && localX <= lastDragBoardMetrics.boardW + cs && localY <= lastDragBoardMetrics.boardH + cs) {
      dragState.hoverRow = startRow;
      dragState.hoverCol = startCol;
      dragState.clearPreview = activeEngine.getClearPreview(dragState.piece, startRow, startCol);
    } else {
      dragState.hoverRow = -1;
      dragState.hoverCol = -1;
      dragState.clearPreview = null;
    }
  }

  document.querySelectorAll('#drag-tray .tray-slot').forEach((slotEl) => {
    slotEl.addEventListener('pointerdown', (e) => {
      if (!activeEngine || activeMode !== 'drag' || activeEngine.paused || activeEngine.status !== 'playing') return;
      const idx = parseInt(slotEl.dataset.slot, 10);
      const piece = activeEngine.tray[idx];
      if (!piece || piece.placed) return;
      e.preventDefault();
      audio.playDragPickup();
      dragState = {
        active: true,
        slotIdx: idx,
        piece,
        hoverRow: -1,
        hoverCol: -1,
        clearPreview: null,
        isTouch: e.pointerType === 'touch'
      };
      floatCanvas.classList.remove('hidden');
      renderDragTraySlots();
      updateDragHover(e.clientX, e.clientY);
    });
  });

  window.addEventListener('pointermove', (e) => {
    if (dragState.active && activeMode === 'drag') {
      updateDragHover(e.clientX, e.clientY);
    }
  });

  function finishDragPointer() {
    if (!dragState.active) return;
    if (activeEngine && activeMode === 'drag' && dragState.hoverRow >= 0 && dragState.hoverCol >= 0) {
      activeEngine.placePiece(dragState.slotIdx, dragState.hoverRow, dragState.hoverCol);
    }
    dragState = { active: false, slotIdx: -1, piece: null, hoverRow: -1, hoverCol: -1, clearPreview: null, isTouch: false };
    floatCanvas.classList.add('hidden');
    floatCtx.clearRect(0, 0, floatCanvas.width, floatCanvas.height);
    renderDragTraySlots();
  }

  window.addEventListener('pointerup', finishDragPointer);
  window.addEventListener('pointercancel', finishDragPointer);

  // Android Native Back & Lifecycle Hooks
  window.handleNativeBack = () => {
    if (!document.getElementById('modal-backdrop').classList.contains('hidden')) {
      closeModal();
      if (activeEngine) activeEngine.paused = false;
      return true;
    }
    if (!document.getElementById('world-levels-panel').classList.contains('hidden')) {
      document.getElementById('world-levels-panel').classList.add('hidden');
      return true;
    }
    if (currentScreen === 'fall' || currentScreen === 'drag') {
      showPauseModal();
      return true;
    }
    if (currentScreen !== 'home') {
      showScreen('home');
      return true;
    }
    return false;
  };
  window.onAndroidBack = window.handleNativeBack;
  window.onAppPause = () => { if (activeEngine) activeEngine.paused = true; };
  window.onAppResume = () => { applySettings(); };

  requestAnimationFrame(mainLoop);
});
