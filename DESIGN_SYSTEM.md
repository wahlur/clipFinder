# ClipFinder Design System

## 1. Visual direction — “Broadcast Contact Sheet”

ClipFinder is a working tool for finding the moment, cutting it out of the noise, and
copying the link. The interface is designed like a **late-night broadcast desk crossed
with a printer’s contact sheet**, rendered in **black with bright purple accents**:
soft violet-charcoal in the default theme, pure black in dark mode, electric violet
for anything live or actionable, lavender-white type, heavy condensed headlines,
monospaced index metadata, ruled ledgers, timecode ticks, crop marks, and hard offset
shadows.

It should feel like a small independent studio’s clip archive — opinionated, tactile,
and legible — not a generic SaaS dashboard and not a blurred neon “AI” landing page.

### Principles

1. **The tool is the hero.** The query builder sits beside the headline, not buried
   below three marketing sections. Search, results, selection, and export are always
   one glance apart.
2. **Print, not glass.** Solid black/violet surfaces, 1px rules, solid fills, square
   corners, and offset print-style shadows replace translucency, blur, and gradients.
3. **Type does the decoration.** Anton (display) + Archivo (UI/body) + IBM Plex Mono
   (metadata) create hierarchy without illustration or effects.
4. **Bright purple means action or live state.** Violet is reserved for primary CTAs,
   the live tally, active chips, selection markers, rank badges, focus, and offset
   print shadows. It is never used as a low-contrast wash behind body copy.
5. **Metadata is visible.** Channel, creator, duration, views, dates, counts, and
   feed status are set in mono uppercase like a slate or tape label.
6. **Deliberate motion only.** Short rise/fade entrances, a blinking tally, and hover
   offsets. Motion is CSS-only and fully disabled under `prefers-reduced-motion`.

### Explicitly avoided

- Aurora orbs, blurred gradient blobs, mesh gradients, and animated gradient text.
- Glassmorphism, translucent docked bars, and backdrop blur.
- Rotating conic “border beams”, shimmer sweeps, and infinite marquees.
- Rounded pill buttons/chips, oversized rounded cards, and soft drop-shadow blobs.
- Serif italic hero clichés, emoji icons, and generic three-feature marketing cards.
- Low-contrast gray-on-gray monotony, rainbow accents, and blurry neon glow halos.

## 2. Color system

All colors are CSS custom properties in `src/app/globals.css`, exposed to Tailwind via
`@theme inline` as `--color-*`. Dark mode is toggled by `.dark` on `<html>`.

### Light / default — “soft black”

| Token | Value | Use |
| --- | --- | --- |
| `--cf-background` | `#0B0812` | Soft violet-charcoal page |
| `--cf-surface` | `#130F1D` | Cards, console, panels |
| `--cf-surface-2` | `#1B1529` | Hover / raised cells |
| `--cf-surface-3` | `#261D38` | Inputs, thumbnail wells, skeleton base |
| `--cf-border` | `#362B4D` | Hairline rules |
| `--cf-border-strong` | `#7C63B0` | Control borders |
| `--cf-foreground` | `#F7F2FF` | Lavender-white text, rules, inverted fills |
| `--cf-muted` | `#B3A7CC` | Secondary copy (8.8:1 on bg, 8.4:1 on surface) |
| `--cf-muted-strong` | `#D9D0EC` | Emphasised metadata |
| `--cf-accent` | `#C28DFF` | Bright purple text/icons (7.7:1 on surface) |
| `--cf-accent-strong` | `#D8B4FE` | Accent hover / borders |
| `--cf-accent-soft` | `#2A1745` | Deep violet block highlight |
| `--cf-accent-fill` | `#B45CFF` | Bright purple fills (live tally, CTA, active chips, selection) |
| `--cf-accent-fill-fg` | `#0C0515` | Near-black text/icons on bright purple (5.6:1) |
| `--cf-danger` | `#FF8FA3` | Validation errors |
| `--cf-warning` | `#F2C17D` | Notice icons |
| `--cf-live` | `#B45CFF` | Live tally (alias of signal fill) |

### Dark — “pure black”

| Token | Value | Use |
| --- | --- | --- |
| `--cf-background` | `#030207` | Pure violet-black page |
| `--cf-surface` | `#090611` | Panels and cards |
| `--cf-surface-2` | `#0F0A1A` | Hover / raised cells |
| `--cf-surface-3` | `#171024` | Inputs, wells |
| `--cf-border` | `#281D3D` | Hairlines |
| `--cf-border-strong` | `#7657B3` | Control borders |
| `--cf-foreground` | `#FAF7FF` | Lavender-white text |
| `--cf-muted` | `#B3A6CC` | Secondary copy (9.1:1 on bg, 8.8:1 on surface) |
| `--cf-muted-strong` | `#DDD3F0` | Emphasised metadata |
| `--cf-accent` | `#CF9BFF` | Brighter purple text/icons (9.4:1 on surface) |
| `--cf-accent-strong` | `#E4C7FF` | Accent hover / borders |
| `--cf-accent-soft` | `#241238` | Deep violet block highlight |
| `--cf-accent-fill` | `#B564FF` | Bright purple fills |
| `--cf-accent-fill-fg` | `#090312` | Text on bright purple (6.0:1) |
| `--cf-danger` | `#FF8FA3` | Validation errors |
| `--cf-warning` | `#F2C17D` | Notice icons |

Shared tokens:

- `--cf-hard-shadow`: `#B45CFF` / `#B564FF` (offset print shadow on console, cards,
  week/channel headers, viewer, selection tray).
- `--cf-dot`: subtle halftone dot texture on the page (purple-tinted 7–8%).
- `--cf-hatch`: violet diagonal hatch for skeleton/stamp surfaces.
- `--cf-eq-1..5`: equalizer meter bars use `--cf-accent-fill`.
- Theme metadata (`<meta name="theme-color">`) matches `#0B0812` / `#030207`.

### Contrast rules

- Lavender-white on soft black: 18:1+. Lavender-white on pure black: 19.5:1+.
- Muted copy: 8.8:1+ soft black, 9.1:1+ pure black.
- Bright purple text (`--cf-accent`) only on dark/surface tokens, never on purple fill.
- Text on `--cf-accent-fill` must use `--cf-accent-fill-fg`.
- Do not put muted text on `surface-3`.

## 3. Typography

Loaded with `next/font/google` (self-hosted, CSP-safe):

| Family | Role | Token / class |
| --- | --- | --- |
| **Anton** | Display: hero headline, result count, empty-state titles, footer mark. Always uppercase, tight leading (0.84–0.92). | `--font-anton` / `font-display` |
| **Archivo** | UI, body, card titles, buttons, inputs. Weights 400–900. | `--font-archivo` / default sans |
| **IBM Plex Mono** | Labels, counts, timecode, dates, buttons-small, eyebrows, status. Uppercase, tracking 0.06–0.18em. | `--font-plex-mono` / `font-mono` |

Rules:

- Display headings are uppercase Anton and never letter-spaced positively.
- Eyebrow labels: mono 10px, weight 600, tracking 0.16em, uppercase, usually prefixed
  with a small bright-purple square or `[ 01 ]` index.
- Buttons: Archivo 600 at 12–14px; small utility buttons may use mono uppercase 10px.
- Numbers (counts, durations, views): always `font-variant-numeric: tabular-nums`.
- Body copy max width 46–62ch; no center-aligned paragraphs.

## 4. Spacing, grid, shape

- Content max-width: `max-w-7xl` (1280px), gutters `px-4 / sm:px-6 / lg:px-8`.
- Desktop hero: 12-column feel via `grid lg:grid-cols-[minmax(0,1fr)_460px]` with
  `gap-10 lg:gap-12 xl:gap-16`.
- Vertical rhythm: 8px base; section padding 40–64px; panel padding 16–24px.
- **Corners:** 0–2px only. No pill or large-radius geometry. Avatars/dots are square.
- **Borders:** 1px `border` for hairlines, 1px `border-strong`/`foreground` for controls
  and panels. Section dividers use `border-b border-foreground` (2px only for export
  tray and footer top).
- **Offset shadows:** `box-shadow: 4px 4px 0 var(--cf-hard-shadow)` on hover cards and
  viewer; `6px 6px 0` on the query console. Never blurred glows.
- **Texture:** page-level halftone dot field (`body` background-image) plus 1px rules.
  No full-screen grid overlay or blob background.
- **Motifs:** timecode ruler ticks; `[ 01 ]` section indices; tally square; barcode in
  footer; diagonal hatch in empty/skeleton states; crop marks on the query console.

## 5. Component anatomy

### Masthead (`Header`)

- Sticky, solid page color, 68px tall, 3px bright-purple top bar, 1px lavender bottom
  rule.
- Left: bright-purple square clapperboard tile with offset shadow + Anton “CLIPFINDER”
  wordmark + mono subline “TWITCH CLIP INDEX / DESK 01”.
- Right: optional live tally text (`HELIX LIVE`, mono, lg+), rectangular primary CTA
  “Search clips”, square `ThemeToggle`. No navigation links.

### Hero + Query console (`SearchPanel`)

- Full-width top microbar: `[ 01 — CLIP DESK ]` left, `HELIX FEED / UTC` right.
- Left column: bright-purple eyebrow; 3-line Anton headline:
  `EVERY CLIP.` / outlined `ONE CLEAN` / `SEARCH.` with bright-purple period; body copy;
  three-column ruled feature strip (`01 / 9 CHANNELS`, `02 / NO LOGIN`,
  `03 / BATCH SELECTION`); mono process line `A / ADD CHANNELS · B / PICK A WINDOW ·
  C / CUT & COPY`.
- Right column: **query console** - 1px lavender/foreground border, dark surface, 6px
  offset bright-purple shadow, inverted light header band with dark mono title and
  purple live icon. Inside:
  `01 / CHANNELS` (9-square capacity meter, flat inputs, square remove buttons,
  dashed "Add channel" button) and `02 / DATE RANGE` (segmented rectangular presets,
  one `Start — End` trigger box, "NO LIMIT" tag). Active chips use bright-purple
  fill with near-black text.
- **Date range calendar popover:** the single trigger box shows mono `START — END`
  over the formatted range (e.g. `Dec 21, 2026 – Dec 27, 2026`). Opening it reveals a
  bordered surface popover (`6px` bright-purple offset shadow) with previous/next
  month buttons, month and year selects, Monday-first weekday header, and a fixed
  6×7 grid of day buttons. Click a first date to set the draft start (purple selected
  cell; helper changes to `Pick an end date`), then click a second date to set the
  sorted range and close the popover. Days between endpoints use `accent-soft`;
  endpoints use `accent-fill` with dark text; today has a purple border; a `Today`
  action jumps the view to the current month. Escape, outside click, and blur close
  the popover; Escape/selection return focus to the trigger. The popover scrolls into
  view on open and fits inside the 390px viewport.
- Footer of console: helper copy + full-width bright-purple “Search clips” button.
- Below hero: **dataset slate** — bordered 4-cell spec table (Channels, Source, Window,
  Mode) with a live header row and a note row with animated equalizer meter. Replaces
  the old floating “Dataset” card.
- Decorative console note below the panel: `FORM 01 — QUERY BUILDER / PRESS ENTER TO
  ADD A SLOT`.

### Results (`ClipExplorer`)

- Section header: `[ 02 — RESULTS ]` microbar, giant Anton count (`37 CLIPS`,
  `READY TO SEARCH`), mono “from N channels” tag, and `ClipSort` controls aligned
  right.
- Summary `ul`: wrapped ledger cells (gap-px on border background) with mono values.
- Status tags: flat rectangular 1px bordered tags (`LIVE TWITCH DATA`,
  `MORE CLIPS AVAILABLE`, `NO FURTHER PAGES`) — no pills.
- Sort menu includes `Top clips by week` plus the eight existing sorts. Selecting
  it switches the grid into weekly buckets; `Group by channel` is disabled with a
  tooltip while weekly sort is active to keep grouping modes unambiguous.
- Filter panel: flat ink-bordered panel; mono header; channel filters are rectangular
  `cf-chip` toggles; selection buttons are rectangular secondary `cf-btn`; selected
  count at right; helper copy below.
- Live data note: flat bordered strip with purple left rule and mono `LIVE DATA` label.
- Empty/failed states: foreground-bordered dark panel with a huge ghost index numeral
  on the right, mono tag, Anton headline, left-aligned copy, and an action button.

### Weekly top clips (`ClipGrid` week mode)

- Weeks are Monday–Sunday UTC buckets, newest week first. Headers match channel
  headers but swap the inverted index block for a bright-purple index block, overline
  `Week`, a date-range title such as `January 5–11` (or `December 29, 2025 –
  January 4, 2026`), and a right-hand mono stat (`N clips / top 1.2M views`).
- Clips inside each week are ordered by view count descending (newest tiebreak)
  and carry a small bright-purple `#1`, `#2`, … rank badge beside the view count.
- Collapse uses the same `aria-expanded`/`aria-controls` pattern and stable
  `week:YYYY-MM-DD` keys. Unusable timestamps fall into a trailing `Unknown date`
  group. Header buttons carry a UTC calendar-week tooltip.

### Clip card (`ClipCard`)

- Contact-sheet cell: 1px `border-strong` border, dark surface, zero radius.
- Thumbnail: 16:9, lazy `<img>`, subtle scale (1.04) on hover; center play button is a
  square bright-purple tile that appears on hover/focus.
- Top-left selection checkbox: 28px dark square with white border; checked state is
  bright purple with near-black check. Selected card gains purple border, offset
  purple shadow, and a small “SELECTED” tape label on the thumbnail.
- Top-right/bottom-right overlays: mono duration tab on a black chip.
- Body: mono channel/date line, bold two-line title, mono creator line, ruled footer
  with view count and `OPEN CLIP ↗`. Hover lifts the card by 2px and applies a 4px
  bright-purple offset shadow.

### Channel grouping (`ClipGrid`)

- Group header is a full-width bordered channel ledger row: chevron, bright-purple
  square index (`01`), mono “CHANNEL” caption, bold channel name, mono `N shown` box.
- Collapsed group shows a dashed bordered hidden-clips note.
- Grid footer: ruled `Load more clips` secondary button and `Load all clips` primary
  button (or “No further pages” caption) + mono “Showing X of Y filtered clips”.
- **Load all clips** repeats the next-page request until healthy cursors run out,
  requesting only channels that still have a cursor. While running it becomes a
  disabled `Loading all clips…` control with a `Stop` button and a live status line
  (`Loading all clips… N loaded so far.`). On finish it announces loaded totals,
  reveals every loaded clip, skips failed/invalid channels, stops on a no-progress
  page, and enforces a 25-page safety cap per click. `Load more clips` and `Stop`
  remain 40px square/rectangular buttons in the same footer cluster.

### Export tray (`SelectionBar`)

- Fixed bottom, solid surface, 2px lavender top border, subtle upward shadow. Not
  floating, not translucent.
- Left: bright-purple square count tile, bold “N clip(s) selected / M loaded”, helper
  copy, and an `aria-live` notice line (or mono reminder).
- Right: rectangular primary “Copy selected URLs”, secondary “Copy all loaded URLs”,
  and square clear button. 40px+ targets.

### Clip viewer (`ClipPlayer`)

- Solid dark scrim, zero radius dark modal, 1px lavender border, 8px offset purple
  shadow.
- Header band with bright-purple play tile, mono `CLIP VIEWER` label, channel/creator
  line, and square close button.
- 16:9 Twitch embed or fallback panel; body with bold title and bordered 5-cell data
  grid (Channel, Creator, Views, Duration, Created).
- Footer: selected/unselected helper copy, primary Select clip / Selected button
  (`aria-pressed`), boxed Open on Twitch link, secondary Close button.

### Theme toggle

- 36px square, 1px border, surface fill; hover fills bright purple with dark icon.
  Sun/Moon icons via `dark:` CSS; `aria-label` and `title` swap after hydration.
  Inline pre-paint script keeps theme flash-free.

### Footer

- 2px lavender top border, dark surface. Left: mono kicker, large Anton
  “FIND THE CUT.”, short copy. Right: bright-purple decorative CSS barcode, mono link
  row. Bottom microbar: “NO DOWNLOAD. URLS ONLY.” / “DESK 01 / 2026”.

## 6. Motion

| Motion | Duration / easing | Notes |
| --- | --- | --- |
| Hero reveal `.cf-reveal` | 0.5s `cubic-bezier(0.22,1,0.36,1)` backwards, 60–90ms stagger | opacity + 12px rise |
| Card entrance `.cf-card-in` | 0.45s same ease backwards, 40ms stagger capped at index 11 | opacity + 10px rise |
| Hover card lift | 180ms ease | translate(-2px,-2px) + 4px offset shadow |
| Live tally `.cf-live-dot` | 1.8s step blink | square LED |
| Equalizer `.cf-eq span` | 1.1s ease-in-out alternate | decorative only |
| Viewer / export tray `.animate-enter` | 180ms ease-out | opacity + 8px rise |

`prefers-reduced-motion: reduce` disables all animations, transitions on decorative
elements, and smooth scrolling.

## 7. Responsive behavior

- **1440 / 1280:** hero copy left, 460px query console right; 4-column card grid (xl).
- **1024:** same two-column hero via `lg`; display headline scales with
  `clamp(3.2rem, 8.1vw, 7rem)`. 3-column grid (md).
- **768:** hero stacks; console full width; dataset slate 4 columns; grid 2 columns.
  Header shows compact CTA.
- **390:** single column; hero headline min 3.2rem; feature strip stays 3 columns with
  compact copy; console inputs 44px tall; preset chips wrap; sort/group stack; grid
  1 column; export tray wraps into two rows with full-width action buttons; viewer
  fills viewport with 12px inset and internal scroll.
- Header never wraps or overflows; theme toggle remains top-right; all controls remain
  keyboard reachable with 2px bright-purple/lavender focus outlines; minimum touch
  target 36–44px.

## 8. Content & voice

- Terse, broadcast-desk language: “Clip desk”, “Query builder”, “In bin”, “Cut &
  copy”, “No download. URLs only.” Concrete labels beat slogans.
- Preserve functional microcopy required by tests and users: “Search clips”,
  “Add channel”, “Ready to search”, “Group by channel”, “Select clip”, “Selected”,
  “Copy selected URLs”, “Copy all loaded URLs”, failure/validation messages, and the
  unlimited custom date range messaging.
- Never add a “Clipboard export” marketing section, Phase labels, or top-level nav
  links.

## 9. Accessibility

- Minimum AA contrast for all text; measured pairs are documented above.
- Focus-visible: 2px solid `--color-accent`, 2px offset (`--color-foreground` on
  bright-purple fills/active chips so the ring stays visible against purple).
- Native controls for inputs, select, checkboxes, and buttons; `sr-only` labels kept.
- Toggle button has dynamic `aria-label` + `title`; theme applies before paint.
- Selection checkbox is wrapped in a label and retains `aria-label`; group headers use
  `aria-expanded`/`aria-controls`; live regions remain on selection notice, summary
  counts, and pagination.
- Reduced-motion support as described in §6.
- Decorative elements (halftone, barcode, ruler ticks, ghost numerals, equalizer) are
  `aria-hidden`.

## 10. Implementation map

| Concern | File |
| --- | --- |
| Tokens, base, typography, components, motion | `src/app/globals.css` |
| Fonts, theme script, page shell | `src/app/layout.tsx` |
| Theme constants/storage/init script | `src/lib/theme/theme.ts` |
| Masthead, theme toggle, footer | `src/components/layout/Header.tsx`, `src/components/theme/ThemeToggle.tsx`, `src/components/layout/Footer.tsx` |
| Hero, query console, dataset slate | `src/components/search/SearchPanel.tsx`, `ChannelList.tsx`, `ChannelInput.tsx`, `DateRangePicker.tsx` |
| Date range calendar helpers | `src/utils/datePicker.ts` |
| Results orchestration, load-all UI/states | `src/components/ClipExplorer.tsx` |
| Load-all pagination loop | `src/lib/clips/load-all.ts`, `src/lib/clips/session.ts` |
| Sort/group, filters, grid, cards, skeleton | `src/components/clips/ClipSort.tsx`, `ClipFilters.tsx`, `ClipGrid.tsx`, `ClipCard.tsx`, `ClipSkeleton.tsx` |
| Export tray | `src/components/clips/SelectionBar.tsx` |
| Clip viewer | `src/components/clips/ClipPlayer.tsx` |
| Test contracts to keep green | `src/app/ui-cleanup.test.ts`, `src/app/clip-management.test.ts`, unit suites |
