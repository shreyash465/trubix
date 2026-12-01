/**
 * TRUBIX — SHAPE THE FLOW
 * Audio Engine Module
 * By AENROX STUDIOS
 * 
 * Pure ES6 Web Audio API implementation.
 * No external assets. Procedural synthesis only.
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

  // --- Music Engine ---

  startMusic(mode = 'ambient') {
    if (this.isMusicPlaying) return;
    
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    this.step = 0;
    
    // Chord Progression: Am9 -> Fmaj7 -> Cmaj9 -> G6
    // Root frequencies for bass pad
    const chords = [
      [220, 261.63, 329.63, 392], // Am
      [174.61, 220, 261.63, 329.63], // F
      [261.63, 329.63, 392, 493.88], // C
      [196, 246.94, 293.66, 349.23]  // G
    ];

    const playStep = () => {
      if (!this.isMusicPlaying || this.muted) {
        this.stopMusic();
        return;
      }

      const t = ctx.currentTime;
      const chordIndex = Math.floor(this.step / 4) % 4;
      const stepInChord = this.step % 4;
      const chord = chords[chordIndex];

      // 1. Cosmic Neon Pad (Low, wide detuned oscillators)
      const padFreq = chord[0] / 2; // Bass octave
      const osc1 = this._createOsc('sine', padFreq, t, 0.25);
      const osc2 = this._createOsc('sine', padFreq * 1.005, t, 0.25); // Slight detune
      const padGain = this._createGain(t, t + 0.25, 0.15);
      
      osc1.connect(padGain);
      osc2.connect(padGain);
      padGain.connect(this.masterMusic);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.25);
      osc2.stop(t + 0.25);

      // 2. Crystalline Pentatonic Arpeggio (High, plucky)
      // Select note from chord based on step
      const arpFreq = chord[stepInChord] * 2; // High octave
      const osc3 = this._createOsc('triangle', arpFreq, t, 0.1);
      const arpGain = this._createGain(t, t + 0.1, 0.08);
      
      osc3.connect(arpGain);
      arpGain.connect(this.masterMusic);
      osc3.start(t);
      osc3.stop(t + 0.1);

      this.step++;
    };

    // Start loop (~260ms beat)
    this.musicTimer = setInterval(playStep, 260);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }
}
