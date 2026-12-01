# TRUBIX — DEVELOPMENT LOG

**Studio:** AENROX STUDIOS  
**Tagline:** SHAPE THE FLOW  
**Package:** `com.aenrox.trubix`  

## Architecture & Format
- Modular ES6 gameplay engines (`src/core/`, `src/fall/`, `src/drag/`, `src/campaigns/`, `src/audio/`, `src/ui/`), core logic generated using local `Qwen3.6-35B-A3B` (`llama-server.exe`).
- Bundled with `esbuild` into `game/js/trubix.js` for instantaneous WebGL/Canvas2D execution at `trubix.aenrox.com/play/` and inside the native Android offline shell (`com.aenrox.trubix`).

## Phase Checklist
- [x] Phase 1: Project scaffold & local AI verification
- [ ] Phase 2: Core engines & 2,000 campaign levels (`Qwen3.6-35B-A3B`)
- [ ] Phase 3: High-DPI neon crystalline renderer & portrait 9:16 UI
- [ ] Phase 4: Automated engine/campaign/save test suite
- [ ] Phase 5: Signed Android release APK (`com.aenrox.trubix`)
- [ ] Phase 6: GitHub repository, dedicated landing site, Cloudflare Pages & `trubix.aenrox.com`
- [ ] Phase 7: Live browser gameplay & visual verification
