# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain static HTML5, CSS3, and Vanilla ES Modules JavaScript (no build step; compatible with static hosting such as Vercel, Netlify, or GitHub Pages). Online leaderboard backed by Supabase (unconfigured until user supplies project URL and anon key).

## Users

Desktop and mobile browser players who want quick, responsive 2D arcade survival gameplay themed around school exams—moving a student character left and right via keyboard (`ArrowLeft`/`ArrowRight` or `A`/`D`) or mobile touch controls to chase high scores and top-10 leaderboard rankings.

## Product Purpose

EXAMAGEDDON is a 2D side-view HTML5 Canvas school-exam survival catching game. Players catch falling positive school supplies and exam successes while dodging dangerous exam hazards, balancing score maximization against a 3-life survival limit under escalating speed and spawn pressure.

## Positioning

A complete, self-contained browser-native arcade game built cleanly with zero build-step friction, deterministic delta-time physics, original 2D cartoon arcade visual and audio assets, local high-score persistence, and Supabase online leaderboard integration.

## Operating Context

- **Gameplay Loop:** Main Menu -> Playing (HUD with score, high score, 3 lives, pause) -> Game Over (final score, high score, username submission to online leaderboard, Play Again / Main Menu).
- **Controls:** Desktop (`ArrowLeft`/`ArrowRight`, `A`/`D`, pause shortcut) and mobile (responsive touch input).
- **Persistence:** LocalStorage for local high score and audio settings; Supabase Postgres table for online top-10 leaderboard.
- **Asset Management:** Centralized asset manifest (`assets/manifest.json` + `src/config/assetManifest.js`) with every visual and audio slot populated by original files under `assets/images/` and `assets/audio/` (no `null` required slots).

## Capabilities and Constraints

- **Positive Falling Objects:** Pencil (+20), Notebook (+30), Calculator (+40), Study Notes (+50), Golden Exam Paper (+100), Perfect Score Badge (+150). Missing any positive object costs 1 life.
- **Negative Falling Objects:** Failed Exam Paper, Homework Stack, Broken Alarm Clock, Red Warning Paper, Unexpected Exam (catching any costs 1 life).
- **Lives & Difficulty:** Start with 3 lives; Game Over at 0 lives. Progressive difficulty scales falling speed, spawn frequency, and object combinations based on score and survival duration while remaining fair.
- **Audio:** Original arcade BGM and SFX (`catch`, `negative_hit`, `game_over`, `ui_click`), with separate music/SFX volume sliders and mute/unmute toggle.
- **Leaderboard Constraint:** Online top-10 leaderboard uses Supabase with username/score validation plus explicit loading, error, and unconfigured states. Never simulate or fake a working online leaderboard when credentials are absent.
- **Modular Architecture:** Separate ES modules (`Game.js`, `Player.js`, `InputManager.js`, `ObjectManager.js`, `CollisionManager.js`, `ScoreManager.js`, `LifeManager.js`, `DifficultyManager.js`, `AudioManager.js`, `AssetManager.js`, `UIManager.js`, `LeaderboardManager.js`, `SaveSystem.js`).

## Brand Commitments

- **Title:** EXAMAGEDDON
- **Visual Style:** Consistent 2D cartoon arcade art style with recognizable, distinct objects, transparent PNGs for characters/objects/UI icons/effects, and dedicated backgrounds.

## Evidence on Hand

- All 13 core ES modules, HTML5 Canvas engine, responsive UI, LocalStorage persistence, and Supabase REST structure are implemented and verified.
- Supabase URL and anon key remain unconfigured until supplied by the user.

## Product Principles

1. **Real Playability First:** Every button, control scheme, collision check, score/life rule, and state transition must be genuinely functional—never stubbed or mocked.
2. **Cohesive Self-Contained Assets:** All visual sprites, backgrounds, UI elements, effects, and audio are original, preloaded via a centralized manifest, and free of missing/null dependencies.
3. **Fair Arcade Responsiveness:** Use delta-time updates, clamped player boundaries, reliable hitboxes, object pooling, and responsive canvas scaling for smooth 60fps play on desktop and mobile.
4. **Honest Persistence & Integration:** Persist high scores and settings reliably in LocalStorage, and surface honest Supabase configuration, loading, validation, and error states for the online leaderboard.

## Accessibility & Inclusion

- Keyboard-first desktop controls (`ArrowLeft`/`ArrowRight`, `A`/`D`, `Escape`/`P` for pause) alongside responsive mobile touch controls.
- High-contrast 2D cartoon silhouettes against the classroom background, clear visual HUD feedback, score popups, and explicit unconfigured/loading/error states for the leaderboard.
