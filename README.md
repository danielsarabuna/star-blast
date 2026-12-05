# StarBlast

A Blast puzzle game prototype built with **TypeScript** and **Cocos Creator 2.4.15** (`web-mobile`, desktop and mobile browsers), implemented without a physics engine.

**Live Demo (GitHub Pages):** https://danielsarabuna.github.io/star-blast/

## Features

- **Core Blast mechanics:** configurable `9x9` grid, 5 tile colors, orthogonal flood-fill matching (`minGroupSize = 2`), discrete column gravity and top refill under `cc.Mask`, move counter (`37`), target score (`500`), win/lose flow, and clean level restart.
- **Auto-shuffle on deadlock:** detects boards with no valid moves and reshuffles existing tiles while guaranteeing at least one valid move (up to 3 shuffles, then loss).
- **Boosters:**
  - **Bomb (`3` charges):** clears tiles within radius `R = 2` and triggers chain reactions on hit super-tiles.
  - **Teleport (`5` charges):** swaps any two tiles on the board, supports cancellation and switching boosters without consuming charges, and checks for deadlock after swapping.
- **Super-tiles and chain reactions:**
  - `5-6` tiles: Horizontal or Vertical Rocket (clears row or column)
  - `7-8` tiles: Radius Bomb (`R = 2`)
  - `9+` tiles: Full-Board Bomb (clears the entire board)
  - Multi-wave chain detonation with cycle protection and deduplicated tile removal.
- **Data-driven configuration:** all gameplay rules and balance live in `assets/resources/config/level_1.json` (`cc.JsonAsset`, linked via Inspector on `GameBootstrap` and validated by `parseLevelConfig`), while scene visual geometry (`tileWidth`, `tileHeight`, `pitchX`, `pitchY`, `desktopSafeScale`) is configured directly in the Cocos Inspector on `BoardView` and `ResponsiveLayoutController`.
- **Responsive layout:** `1080x1920` portrait design resolution with `FIXED_WIDTH` on narrow mobile screens and `FIXED_HEIGHT` with framed side vignettes on desktop/landscape viewports.

## Architecture

The codebase is split into 5 layers with strict dependency direction (`common` -> `domain` -> `application` -> `infrastructure` -> `presentation`):

| Layer | Path | Notes |
|---|---|---|
| **Common** | `assets/scripts/common/` | Shared DTOs, value objects, event contracts, `IDisposable` |
| **Domain** | `assets/scripts/domain/` | Grid model, match finder, scoring, gravity, deadlock/shuffle, super-tiles, boosters |
| **Application** | `assets/scripts/application/` | `GameSessionController` FSM, `TurnResolver`, input lock, session ports |
| **Infrastructure** | `assets/scripts/infrastructure/` | `ServiceContainer` / `ServiceScope`, `TypedEventBus`, `LevelConfigParser`, `SystemRandom` |
| **Presentation** | `assets/scripts/presentation/` | Only layer referencing `cc.*` (views, `cc.tween` sequencer, `cc.NodePool`, VFX, responsive layout) |

### Boundary Enforcement & DI Notes

- `tsconfig.core.json` compiles `common/`, `domain/`, `application/`, and `infrastructure/` with `"types": []` and no `creator.d.ts` or DOM types, preventing engine references from leaking into core logic.
- `.eslintrc.cjs` enforces layer import rules via `eslint-plugin-boundaries`, disallows `Math.random()` inside core layers (deterministic `IRandom` injection), and forbids `cc.PhysicsManager` / `cc.RigidBody`.
- **Zero-reflection DI:** Cocos Creator 2.4's built-in Babel pipeline does not emit `emitDecoratorMetadata`, and `reflect-metadata`-based containers add unnecessary bundle overhead and decorator coupling in `domain/`. A lightweight typed `ServiceContainer` (`RootScope` -> `LevelScope` with LIFO `dispose()` and cycle detection) keeps `domain/` and `application/` framework-free and resets level state cleanly on restart.
- Physics, Collider, and 3D engine modules are excluded in `settings/project.json`.

## Development & Verification

```bash
npm install
npm run typecheck:core   # verify core layers compile with zero cc.* or DOM references
npm run typecheck:all    # typecheck full project including Presentation
npm run typecheck:tests  # typecheck test suite under strict TypeScript
npm run lint             # ESLint + architecture boundary checks
npm test                 # run headless Vitest unit tests (tests/)
npm run check            # run all checks above
```

### Local Preview of `web-mobile` Build

```bash
npx http-server build/web-mobile -p 8080 -c-1
```

Then open `http://localhost:8080`.
