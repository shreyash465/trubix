# TRUBIX — DEVELOPMENT LOG

**Studio:** AENROX STUDIOS  
**Tagline:** SHAPE THE FLOW  
**Package:** `com.aenrox.trubix` (`versionCode 2`, `versionName 1.1.0`)  
**Live Website:** https://trubix.aenrox.com  
**Play in Browser:** https://trubix.aenrox.com/play/  
**Android Release APK (`v1.1.0`, `12,360,106` bytes):** https://trubix.aenrox.com/download/TRUBIX-v1.1.0.apk  
**GitHub Repository:** https://github.com/shreyash465/trubix (`9360a63`)  

## v1.1.0 Local AI + 4K Upgrade Summary
- **4K World Backdrops (`game/assets/bg/world_1.webp`..`world_10.webp`, `2160×3840`):** Multi-octave fractal nebula clouds, starfields, lens flares, reflective horizon floors, and glowing faceted crystal spires matching all 10 Worlds (`Neon Genesis` → `Infinity`).
- **512×512 Glossy Crystal Block Sprites (`game/assets/blocks/*.png`):** Pre-rendered 3D beveled translucent crystal cubes (`I, O, T, S, Z, J, L, BOMB, RAINBOW, ICE, LOCKED`) rendered with additive bloom and multi-pass laser line-clear beams.
- **Calming Retro Music (`game/assets/audio/menu_retro.mp3` `1,201 KB` & `gameplay_retro.mp3` `979 KB`):** Lush ambient retro Rhodes/DX7 pads with stereo chorus/reverb switching cleanly between Menu and Gameplay, with procedural WebAudio fallback.
- **Simple Left / Right Arrow Controls:** Replaced horizontal touch-drag steering with a dedicated 2-row ergonomic arcade control deck (`◀ LEFT`, `↻ ROTATE`, `▶ RIGHT`, `⇄ HOLD`, `⌄ SOFT DROP`, `⩔ HARD DROP`) with `145ms` DAS / `55ms` ARR hold-repeat.
- **1,000 + 1,000 Progressive Campaign Tiers:** Smooth low-to-high curve (`950–1000ms` novice onboarding down to `120ms` Infinity speed) across `Novice`, `Apprentice`, `Adept`, `Expert`, `Master`, `Grandmaster`, and `Infinity` difficulty tiers.
- **Local Model Autonomous Pipeline:** Synthesized assets via local Python (`numpy`/`Pillow`/`ffmpeg`) and upgraded + self-healed `audio.js`, `campaigns.js`, `renderer.js`, and `main.js` locally via **`Qwen3.6-35B-A3B`**.

## Verification
- `cmd.exe /c npm run build` → `game/js/trubix.js` (`91.8kb`)
- `node tests/test_trubix.mjs` → **10 / 10 PASS**
- `gradlew.bat assembleRelease` → `BUILD SUCCESSFUL in 34s`, signed `TRUBIX-v1.1.0.apk` (`12,360,106` bytes) uploaded to GitHub Releases `v1.1.0`.
- Live deployment pushed to `trubix-website` and `aenrox-studios` (`trubix.aenrox.com`).
