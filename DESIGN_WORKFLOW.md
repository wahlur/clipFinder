# ClipFinder Design Workflow

This is the working process for UI/UX changes on ClipFinder. The durable decisions live
in `DESIGN_SYSTEM.md`; this file describes how to apply and evolve them.

## 1. Read and audit

1. Read `AGENTS.md` (Next.js version notes), `DESIGN_WORKFLOW.md`, and
   `DESIGN_SYSTEM.md`.
2. Walk the current UI at desktop (1440 / 1280) and mobile (390) in both themes.
3. Inventory the product behaviors and test contracts that must survive:
   - Search, validation, duplicates, Enter-to-add-channel, unlimited date range.
   - Live Twitch search, pagination, sorting, grouping by channel, filtering.
   - Selection, clipboard export wiring, clip viewer select/deselect.
   - Theme persistence, no-flash script, reduced motion, keyboard access.
4. Name the problems with the current interface before touching code.

## 2. Establish or refine the visual direction

1. Start from the product story (Twitch clip search and URL export for people scanning
   multiple channels), not from a component-library mood board. The current craft pass
   follows the **unslop** workflow in `.agents/skills/unslop` (credit: unslop by Damir
   Sokolovsky, CC BY 4.0).
2. Write the direction into `DESIGN_SYSTEM.md` first: the five-line direction
   (product, character, world, moments, signature), principles, explicit anti-patterns,
   palette with contrast, type roles, layout, motion, component anatomy, responsive
   rules, and accessibility.
3. Keep the system specific enough that every component decision can be traced to it.
4. Put richness into real product material (clip thumbnails, selected ranges) and keep
   chrome quiet: one accent, neutral graphite surfaces, sentence-case type, calm
   spacing. Avoid slop effects (purple-tinted/neon chrome, gradient text, colored
   shadows/glows, glassmorphism, uppercase tracked labels, pill clusters, pulsing or
   looping motion, decorative textures/barcodes/rulers).

## 3. Implement

1. Update tokens/base/component classes in `src/app/globals.css` before rebuilding
   components.
2. Work outward from primitives: masthead/footer → search console → results chrome →
   cards/filters/sort → export tray → viewer.
3. Preserve functionality and markup contracts while changing presentation. Do not
   weaken or delete existing tests; adjust only if behavior intentionally changes.
4. Keep decoration `aria-hidden`, motion CSS-only, and every interactive control
   keyboard-operable with visible focus.
5. Maintain both light and dark themes from the same token set.

## 4. Review the rendered site

1. Build and serve the production bundle.
2. Capture and inspect light + dark renders at 1440, 1280, 768, and 390px, including:
   hero/search, empty state, loaded results, grouped view, selection tray, viewer.
3. Check visual hierarchy, alignment, contrast, overflow, focus states, hover states,
   and whether the result actually reflects `DESIGN_SYSTEM.md` rather than a generic
   template.
4. Perform a refinement pass: fix any weak spacing, inconsistent radii, low-contrast
   text, clipping, noisy effects, or competing accents.

## 5. Verify

1. Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
2. Browser-verify at all four widths and both themes:
   - no horizontal overflow; header/toggle in viewport;
   - theme toggle by keyboard, persistence, no flash;
   - Enter-to-next-channel and validation;
   - search, grouping/collapse, clip selection from card and viewer, copy URLs;
   - reduced-motion disables animations.
3. Confirm removed UI (Phase 4 labels, header nav, clipboard marketing section) stays
   removed.
4. Report files changed and verification results. Do not commit, push, or deploy unless
   explicitly asked.
