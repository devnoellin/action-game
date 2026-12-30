# Action Game — Agent Instructions

Inherits the global `side-project-factory` engineering constitution (≤ 450 lines/file, semantic naming, zero `any`/`v-html`/empty `catch`, public-repo security) and `interactive-story-web` visual pipeline rules. Only project-specific rules are listed below.

## Stack & Layout
- **Stack**: Vue 3.5, TypeScript 5.8, Vite 8, Pinia, PixiJS 8, Tailwind CSS 3.4, Lucide, Vitest 5.
- **Core & Engine**: `src/core/` (`i18n`, `utils`), `src/engine/` (`assets`, `combat`, `core`, `data`, `stage`, `storage`, `webgl`), `src/components/dialog/`.
- **Capabilities & Assets**: `src/modules/` (`battle/{arena,controls,hud,outcome}`, `navigation`, `records`, `roster/{selection,showcase}`, `settings`, `title`), `public/art/`, `tests/`, `docs/`.

## Module & Boundary Rules
- **Enterprise Capability Tree**: Place features under `src/modules/<capability>/` or `src/modules/<domain>/<capability>/`; forbid `*Module` suffixes and `view/action/store/api` technical folders.
- **Shared Components**: Put cross-module pure UI in `src/components/<controlType>/` using direct `.vue` imports (zero `index.ts` barrels; zero imports from `@/modules/**`, engine, or stores).
- **Pure Core**: Keep `src/core/` strictly business-agnostic infrastructure (no `state/`, `stores/`, `use*Store/State/Action.ts`, or `__tests__/`).
- **Pure-State Stores**: `use*Store.ts` holds reactive state and `computed` only—zero functions or side effects.
- **Zero Lifecycle in Actions**: Never call `onMounted`/`onUnmounted` inside `use*Action.ts`; expose plain methods invoked by views.
- **Declarative Views & Tests**: Keep `*View.vue` and battle overlays presentation-only (read-only store access, zero business refs/watchers/control flow); keep all tests in `tests/`.

## Project Invariants
- **Decoupled 2.5D Engine**: Keep combat physics, hitboxes, AI state machines, input handling, and PixiJS 8 WebGL rendering strictly inside `src/engine/`, decoupled from Vue UI.
- **WebP Art Budget**: Store all art under `public/art/` as WebP files ≤ 420 KB each, maintaining 0 missing and 0 orphan assets via guardrails.
- **Strict Boolean Naming**: Prefix all boolean variables and properties with `is`, `has`, `can`, or `should`.
- **Visual Restraint**: Forbid high-saturation neon colors and any exposed `DEV MOCK` labels; honor `prefers-reduced-motion`.
- **Bilingual i18n**: Maintain 100% key parity between `zh-TW` and `en-US` locales under `src/core/i18n/` with zero inline locale checks in `.vue` files.

## Verification Commands
- Full DoD gate: `npm run verify` (`verify:i18n` → `verify:guardrails` → `typecheck` → `lint` → `test` → `build`).
- Individual checks: `npm run verify:i18n`, `npm run verify:guardrails`, `npm run typecheck`, `npm run lint`, `npm run test`.
- Commit check: `npm run verify:commit`.

## Commit & Forbidden Terms
- Format: `[Feature|Fix|Docs|Test|Chore] <verb><concise Taiwan Traditional Chinese description>` (≤ 40 chars; never `--no-verify`).
- Enforced by `commitlint.config.cjs` and `scripts/verify-commit-msg.mjs`.
- All UI copy, docs, and commits must pass the shared `side-project-factory` `rules/forbidden-terms.json` guardrails.
