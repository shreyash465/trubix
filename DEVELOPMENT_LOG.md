# TRUBIX — DEVELOPMENT LOG

**Studio:** AENROX STUDIOS  
**Tagline:** SHAPE THE FLOW  
**Package:** `com.aenrox.trubix`  
**Live Website:** https://trubix.aenrox.com  
**Play in Browser:** https://trubix.aenrox.com/play/  
**Android Release APK:** https://trubix.aenrox.com/download/TRUBIX-v1.0.0.apk (`6,765,995` bytes)  
**GitHub Repository:** https://github.com/shreyash465/trubix  

## Architecture & Build Format
- Modular ES6 gameplay engines (`src/core/`, `src/fall/`, `src/drag/`, `src/campaigns/`, `src/audio/`, `src/ui/`), with core modules generated locally via **`Qwen3.6-35B-A3B`** (`llama-server.exe` at `http://127.0.0.1:8080`, sustained ~22.6–23.5 tok/s).
- Bundled cleanly with `esbuild` into `game/js/trubix.js` (`88.6kb` minified IIFE) for instantaneous browser execution and offline-first native Android playback via Kotlin Compose + `WebViewAssetLoader`.

## Verification Summary
- **Automated Engine & Campaign Tests (`node tests/test_trubix.mjs`):** 10/10 test suites passed:
  - 10 Worlds spanning Levels 1–1000 (`Neon Genesis` → `Infinity`)
  - FALL 7-bag fair randomizer, SRS rotation + wall kicks, boundary clamping, soft/hard drop scoring, Hold swap, single/multi/4-line clears, Back-to-Back bonuses, and game-over detection
  - DRAG bounds/overlap checks, zero gravity, simultaneous row + column clears, Bomb 3x3 explosions, Ice/Locked clearing, and full-board game-over detection
  - All 1,000 FALL campaign levels and all 1,000 DRAG campaign levels validated for schema, palettes, and solvability
  - Versioned `SaveManager` persistence (`trubix_save_v1`), corrupt JSON backup fallback, Daily Challenge reward claims, `LeaderboardAdapter`, and headless `AudioEngine` safety
- **Android Build (`assembleRelease`):** Built & signed `com.aenrox.trubix` (`versionCode 1`, `versionName 1.0.0`) with Gradle in 52s (`6,765,995` bytes).
- **Live Browser Verification:** Verified Home Screen, FALL gameplay (ROTATE + HARD DROP score update `0 → 70`), DRAG 8×8 gameplay + 3-piece tray, Worlds tab, Profile tab, and `0` JS/network errors.

## Phase Checklist
- [x] Phase 1: Project scaffold & local AI verification (`Qwen3.6-35B-A3B`)
- [x] Phase 2: Core engines & 2,000 campaign levels (`1,000 FALL` + `1,000 DRAG`)
- [x] Phase 3: High-DPI neon crystalline renderer & portrait 9:16 UI
- [x] Phase 4: Automated engine/campaign/save test suite (`10/10 PASS`)
- [x] Phase 5: Signed Android release APK (`com.aenrox.trubix`)
- [x] Phase 6: GitHub repo, dedicated website, Cloudflare Pages & `trubix.aenrox.com`
- [x] Phase 7: Live browser gameplay & visual verification
