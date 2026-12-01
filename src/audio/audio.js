/**
 * TRUBIX — SHAPE THE FLOW
 * Audio Engine Module
 * By AENROX STUDIOS
 * 
 * Pure ES6 Web Audio API implementation with MP3 support.
 */

export class AudioEngine {
  constructor() {
    // State
    this.musicVolume = 0.55;
    this.sfxVolume = 0.75;
    this.muted = false;
    this.haptics = true;
    
    // Audio Context & Nodes
    this.ctx = null;
    this.masterSfx = null;
    this.masterMusic = null;
    
    // Loop control
    this.musicTimer = null;
    this.isMusicPlaying = false;
    
    // Game state
    this.step = 0;

    // --- MP3 Audio Tracks ---
    this.menuTrack = null;
    this.gameplayTrack = null;
    this.currentMode = null;
  }

  /**
   * Lazily initializes the AudioContext and GainNodes on first user interaction.
   */
  ensureContext() {
    if (this.ctx) return this.ctx;

    try {
      const win = typeof window !== 'undefined' ? window : null;
      const AudioContextClass = win && (win.AudioContext || win.webkitAudioContext);
      if (!AudioContextClass) {
        return null;
      }

      this.ctx = new AudioContextClass();
      
      // Resume context if suspended (browser policy)
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(err => console.error('AudioContext resume failed:', err));
      }

      // Master SFX Gain
      this.masterSfx = this.ctx.createGain();
      this.masterSfx.gain.value = this.sfxVolume;
      this.masterSfx.connect(this.ctx.destination);

      // Master Music Gain
      this.masterMusic = this.ctx.createGain();
      this.masterMusic.gain.value = this.musicVolume;
      this.masterMusic.connect(this.ctx.destination);

      return this.ctx;
    } catch (e) {
      console.error('Failed to initialize audio:', e);
      return null;
    }
  }

  /**
   * Updates audio settings live with smooth transitions.
   */
  applySettings({ musicVolume, sfxVolume, muted, haptics }) {
    if (typeof musicVolume === 'number') this.musicVolume = musicVolume;
    if (typeof sfxVolume === 'number') this.sfxVolume = sfxVolume;
    if (typeof muted === 'boolean') this.muted = muted;
    if (typeof haptics === 'boolean') this.haptics = haptics;

    if (this.masterMusic) {
      const now = this.ctx.currentTime;
      const targetVol = this.muted ? 0 : this.musicVolume;
      this.masterMusic.gain.setTargetAtTime(targetVol, now, 0.1);
    }

    if (this.masterSfx) {
      const now = this.ctx.currentTime;
      const targetVol = this.muted ? 0 : this.sfxVolume;
      this.masterSfx.gain.setTargetAtTime(targetVol, now, 0.1);
    }

    const activeMp3Vol = this.muted ? 0 : this.musicVolume * 0.65;
    if (this.menuTrack && this.currentMode === 'menu') this.menuTrack.volume = activeMp3Vol;
    if (this.gameplayTrack && this.currentMode === 'gameplay') this.gameplayTrack.volume = activeMp3Vol;
  }

  /**
   * Triggers haptic feedback safely.
   */
  vibrate(pattern) {
    if (!this.haptics) return;

    const duration = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
    const win = typeof window !== 'undefined' ? window : null;
    const bridge = win && (win.AenroxBridge || win.AndroidBridge);

    if (bridge && typeof bridge.vibrate === 'function') {
      try {
        bridge.vibrate(duration);
      } catch (e) {
        console.warn('Native bridge vibrate failed:', e);
      }
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        console.warn('Vibration API failed:', e);
      }
    }
  }

  // --- Helper: Create Oscillator ---
  _createOsc(type, freq, startTime, duration) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    return osc;
  }

  // --- Helper: Create Gain Node ---
  _createGain(startTime, endTime, vol) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);
    return gain;
  }

  // --- Helper: Create Noise Buffer ---
  _createNoiseBuffer(duration) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // --- Procedural SFX Methods ---

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const osc = this._createOsc('sine', 1200, t, 0.05);
    const gain = this._createGain(t, t + 0.05, 0.8);
    
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playMove() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const osc = this._createOsc('triangle', 320, t, 0.04);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.04);
    
    const gain = this._createGain(t, t + 0.04, 0.6);
    
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  playRotate() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Sine component
    const osc1 = this._createOsc('sine', 520, t, 0.065);
    osc1.frequency.exponentialRampToValueAtTime(780, t + 0.065);
    const gain1 = this._createGain(t, t + 0.065, 0.5);
    osc1.connect(gain1);
    gain1.connect(this.masterSfx);
    osc1.start(t);
    osc1.stop(t + 0.065);

    // Triangle component (harmonic)
    const osc2 = this._createOsc('triangle', 1040, t, 0.065);
    osc2.frequency.exponentialRampToValueAtTime(1560, t + 0.065);
    const gain2 = this._createGain(t, t + 0.065, 0.3);
    osc2.connect(gain2);
    gain2.connect(this.masterSfx);
    osc2.start(t);
    osc2.stop(t + 0.065);
  }

  playSoftDrop() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const osc = this._createOsc('sine', 150, t, 0.1);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    
    const gain = this._createGain(t, t + 0.1, 0.4);
    
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playHardDrop() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Bass Thump
    const osc = this._createOsc('sine', 80, t, 0.15);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const gain = this._createGain(t, t + 0.15, 0.8);
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.15);

    // Shimmer
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.1);
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 2000;
    const noiseGain = this._createGain(t, t + 0.1, 0.3);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterSfx);
    noise.start(t);
    noise.stop(t + 0.1);

    this.vibrate(18);
  }

  playLand() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Thud
    const osc = this._createOsc('sine', 100, t, 0.08);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    const gain = this._createGain(t, t + 0.08, 0.6);
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.08);

    // Crystalline lock
    const osc2 = this._createOsc('triangle', 800, t, 0.05);
    const gain2 = this._createGain(t, t + 0.05, 0.2);
    osc2.connect(gain2);
    gain2.connect(this.masterSfx);
    osc2.start(t);
    osc2.stop(t + 0.05);

    this.vibrate(10);
  }

  playLineClear(lines = 1, combo = 1) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const baseFreq = 440 + (combo * 50); // Pitch scales with combo
    const duration = 0.1 + (lines * 0.05);
    
    // Arpeggio notes
    const notes = [1, 1.25, 1.5, 2]; // Major chord ratios
    const count = Math.min(lines, 4);

    for (let i = 0; i < count; i++) {
      const freq = baseFreq * notes[i];
      const osc = this._createOsc('sine', freq, t + (i * 0.05), duration);
      const gain = this._createGain(t + (i * 0.05), t + duration, 0.3);
      
      osc.connect(gain);
      gain.connect(this.masterSfx);
      osc.start(t + (i * 0.05));
      osc.stop(t + duration);
    }

    // Shimmer sweep
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(duration);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, t);
    filter.frequency.exponentialRampToValueAtTime(4000, t + duration);
    const noiseGain = this._createGain(t, t + duration, 0.2);
    
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterSfx);
    noise.start(t);
    noise.stop(t + duration);

    this.vibrate(lines >= 4 ? 35 : 20);
  }

  playDragPickup() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const osc = this._createOsc('sine', 440, t, 0.055);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.055);
    
    const gain = this._createGain(t, t + 0.055, 0.4);
    
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  playDragPlace() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Snap
    const osc = this._createOsc('triangle', 1500, t, 0.03);
    const gain = this._createGain(t, t + 0.03, 0.6);
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.03);

    // Chime
    const osc2 = this._createOsc('sine', 2200, t, 0.05);
    const gain2 = this._createGain(t, t + 0.05, 0.2);
    osc2.connect(gain2);
    gain2.connect(this.masterSfx);
    osc2.start(t);
    osc2.stop(t + 0.05);

    this.vibrate(12);
  }

  playInvalid() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Double buzz
    const osc1 = this._createOsc('sawtooth', 100, t, 0.15);
    const gain1 = this._createGain(t, t + 0.15, 0.3);
    osc1.connect(gain1);
    gain1.connect(this.masterSfx);
    osc1.start(t);
    osc1.stop(t + 0.15);

    const osc2 = this._createOsc('sawtooth', 105, t + 0.05, 0.15);
    const gain2 = this._createGain(t + 0.05, t + 0.2, 0.3);
    osc2.connect(gain2);
    gain2.connect(this.masterSfx);
    osc2.start(t + 0.05);
    osc2.stop(t + 0.2);

    this.vibrate([15, 25, 15]);
  }

  playBomb() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    
    // Sub drop
    const osc = this._createOsc('sine', 60, t, 0.4);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.4);
    const gain = this._createGain(t, t + 0.4, 0.8);
    osc.connect(gain);
    gain.connect(this.masterSfx);
    osc.start(t);
    osc.stop(t + 0.4);

    // Filtered noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.3);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, t);
    filter.frequency.exponentialRampToValueAtTime(100, t + 0.3);
    const noiseGain = this._createGain(t, t + 0.3, 0.5);
    
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterSfx);
    noise.start(t);
    noise.stop(t + 0.3);

    this.vibrate(40);
  }

  playLevelUp() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const duration = 0.6;
    
    // 4-note major9 shimmer
    const notes = [440, 554.37, 659.25, 880]; // A, C#, E, A
    notes.forEach((freq, i) => {
      const osc = this._createOsc('sine', freq, t + (i * 0.1), duration);
      const gain = this._createGain(t + (i * 0.1), t + duration, 0.3);
      osc.connect(gain);
      gain.connect(this.masterSfx);
      osc.start(t + (i * 0.1));
      osc.stop(t + duration);
    });

    this.vibrate([20, 30, 35]);
  }

  playWin() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const duration = 1.0;
    
    // Triumphant arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C major high
    notes.forEach((freq, i) => {
      const osc = this._createOsc('sine', freq, t + (i * 0.15), duration);
      const gain = this._createGain(t + (i * 0.15), t + duration, 0.4);
      osc.connect(gain);
      gain.connect(this.masterSfx);
      osc.start(t + (i * 0.15));
      osc.stop(t + duration);
    });
  }

  playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const duration = 1.2;
    
    // Descending cadence
    const notes = [440, 392, 349.23, 329.63];
    notes.forEach((freq, i) => {
      const osc = this._createOsc('sine', freq, t + (i * 0.3), duration);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, t + (i * 0.3) + duration);
      const gain = this._createGain(t + (i * 0.3), t + duration, 0.5);
      osc.connect(gain);
      gain.connect(this.masterSfx);
      osc.start(t + (i * 0.3));
      osc.stop(t + duration);
    });
  }

  playReward() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const t = ctx.currentTime;
    const duration = 0.8;
    
    // Golden bell cascade
    const notes = [880, 1108.73, 1318.51, 1760];
    notes.forEach((freq, i) => {
      const osc = this._createOsc('triangle', freq, t + (i * 0.1), duration);
      const gain = this._createGain(t + (i * 0.1), t + duration, 0.3);
      osc.connect(gain);
      gain.connect(this.masterSfx);
      osc.start(t + (i * 0.1));
      osc.stop(t + duration);
    });
  }

  // --- Music Engine (MP3 + Fallback) ---

  startMusic(mode = 'menu') {
    if (this.isMusicPlaying && this.currentMode === mode) return;
    
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    this.currentMode = mode;

    // 1. Handle MP3 Tracks (Browser)
    if (typeof Audio !== 'undefined') {
      this._handleMp3Playback(mode);
    } else {
      // 2. Fallback: Procedural Chord Pad (Node/Headless)
      this._startProceduralPad(mode);
    }
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
    this.currentMode = null;

    // Stop MP3 tracks
    if (typeof Audio !== 'undefined') {
      if (this.menuTrack) {
        this.menuTrack.pause();
        this.menuTrack = null;
      }
      if (this.gameplayTrack) {
        this.gameplayTrack.pause();
        this.gameplayTrack = null;
      }
    }
  }

  /**
   * Manages HTMLAudioElement tracks with crossfade logic.
   */
  _handleMp3Playback(mode) {
    const win = typeof window !== 'undefined' ? window : null;
    if (!win) return;

    // Determine active and inactive tracks
    const activeUrl = mode === 'menu' ? 'assets/audio/menu_retro.mp3' : 'assets/audio/gameplay_retro.mp3';
    const inactiveUrl = mode === 'menu' ? 'assets/audio/gameplay_retro.mp3' : 'assets/audio/menu_retro.mp3';

    // Initialize tracks if they don't exist
    if (!this.menuTrack) {
      this.menuTrack = new win.Audio('assets/audio/menu_retro.mp3');
      this.menuTrack.loop = true;
      this.menuTrack.preload = 'auto';
      this.menuTrack.volume = 0; // Start silent
    }
    if (!this.gameplayTrack) {
      this.gameplayTrack = new win.Audio('assets/audio/gameplay_retro.mp3');
      this.gameplayTrack.loop = true;
      this.gameplayTrack.preload = 'auto';
      this.gameplayTrack.volume = 0; // Start silent
    }

    const activeTrack = mode === 'menu' ? this.menuTrack : this.gameplayTrack;
    const inactiveTrack = mode === 'menu' ? this.gameplayTrack : this.menuTrack;

    // 1. Stop/Reset inactive track
    if (inactiveTrack) {
      inactiveTrack.pause();
      inactiveTrack.currentTime = 0;
      inactiveTrack.volume = 0;
    }

    // 2. Calculate target volume
    const targetVol = this.muted ? 0 : this.musicVolume * 0.65;

    // 3. Attempt Play
    const playPromise = activeTrack.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        console.warn('Autoplay blocked or file missing, falling back to procedural pad.', err);
        this._startProceduralPad(mode);
      });
    }

    // 4. Smooth Volume Fade In
    const fadeDuration = 1.0; // seconds
    const startTime = win.performance.now();
    const startVol = 0;
    
    const fadeInterval = win.setInterval(() => {
      const elapsed = (win.performance.now() - startTime) / 1000;
      const progress = Math.min(elapsed / fadeDuration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      activeTrack.volume = startVol + (targetVol - startVol) * eased;

      if (progress >= 1) {
        win.clearInterval(fadeInterval);
      }
    }, 16);
  }

  /**
   * Procedural fallback for Node.js or blocked autoplay environments.
   * Generates a calming ambient chord pad.
   */
  _startProceduralPad(mode) {
    if (!this.ctx) return;

    // Stop existing procedural loop if any
    if (this.musicTimer) clearInterval(this.musicTimer);

    // Define chords for ambient feel
    const chords = {
      menu: [
        [261.63, 329.63, 392.00, 523.25], // C Major
        [220.00, 261.63, 329.63, 440.00]  // A Minor
      ],
      gameplay: [
        [220.00, 261.63, 329.63, 440.00], // A Minor
        [196.00, 246.94, 293.66, 392.00]  // G Major
      ]
    };

    const selectedChords = chords[mode] || chords.menu;
    let chordIndex = 0;

    const playStep = () => {
      if (!this.isMusicPlaying || this.muted) {
        this.stopMusic();
        return;
      }

      const t = this.ctx.currentTime;
      const chord = selectedChords[chordIndex % selectedChords.length];
      chordIndex++;

      // Create Pad
      const oscs = [];
      const gain = this.ctx.createGain();
      
      // Smooth fade for the chord change
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.5);
      gain.gain.linearRampToValueAtTime(0.10, t + 2.0);
      gain.gain.linearRampToValueAtTime(0, t + 2.5);

      gain.connect(this.masterMusic);

      // Add detuned oscillators for "calming" texture
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        // Slight random detune for organic feel
        osc.frequency.value = freq * (1 + (Math.random() * 0.002 - 0.001));
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 2.5);
        oscs.push(osc);
      });
    };

    // Start loop
    this.musicTimer = setInterval(playStep, 2500);
  }
}
