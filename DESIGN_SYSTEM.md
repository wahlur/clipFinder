# ClipFinder Design System

Direction and craft pass informed by **unslop** by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0.

## Direction

- **Product:** a fast Twitch clip search and URL export desk: search up to nine
  channels, filter/sort/group the clips, select the moments worth keeping, copy
  their standard Twitch URLs.
- **Character:** exact, nocturnal, quietly technical.
- **World:** a broadcast archive at night — neutral graphite panels, soft hairlines,
  cool paper-like metadata, one violet tally light.
- **Moments:** the clip thumbnails themselves (real Twitch imagery carries the color),
  plus a restrained violet accent on the primary action, selected cards/ranges, and
  live tally.
- **Signature:** a small square violet tally mark used only for live/selected states,
  and one mono meta line for clip figures (duration, views, dates, counts).

### Principles

1. **Quiet chrome, rich content.** Surfaces are neutral graphite; thumbnails and the
   user’s selected clips carry the visual energy.
2. **One accent.** Bright violet (`#B79BFF` fill with `#16111F` ink) marks only the
   primary action, checked/selected states, active calendar endpoints, and one small
   live dot. It never fills the whole chrome.
3. **Sentence case, normal weight.** Hierarchy comes from size and color. One
   interface family (Archivo) plus a mono partner (IBM Plex Mono) for figures/meta.
   No tracked uppercase labels, no italic, no display all-caps.
4. **Surface steps, not shadows.** Dark themes use neutral graphite steps and 1px
   hairlines. Soft neutral shadows are reserved for floating layers (calendar popover,
   modal viewer, bottom export bar).
5. **Motion explains state only.** One 180ms ease-out rise for popovers/modals/tray;
   140ms color transitions for controls; press scale 0.98. No looping or decorative
   animation.

### Explicitly removed in the unslop pass

- Purple-tinted/neon surfaces, colored offset shadows, violet-filled active chips and
  glowing count tiles.
- Anton all-caps headlines, outlined text, uppercase mono labels with wide tracking,
  bracket section indexes (`[ 01 — CLIP DESK ]`), and numbered ledger cells.
- Dotted paper texture, hatch fills, crop marks, ruler ticks, equalizer bars, CSS
  barcode, ghost numerals, and pulsing live dots.
- `transition-all`, hover lift/scale on cards, staggered card fly-ins, and looping
  skeleton/animation effects.
- Marketing headline “Every clip. One clean search.”; the hero now states what the
  tool does for whom.

## Typography

Loaded via `next/font/google` (self-hosted).

| Family | Role | Token |
| --- | --- | --- |
| **Archivo** | Interface, body, buttons, headings, inputs, card copy. Weights 400–600 (500 for emphasis). | `--font-archivo` / `font-sans` |
| **IBM Plex Mono** | Only figures and meta: views, durations, dates, channel counters, reference IDs. | `--font-plex-mono` / `font-mono` |

Scale in use:

- Hero headline: `2.65rem` mobile → `3.4rem` tablet → `4.25rem` desktop, weight 500,
  line-height 1.04, tracking -0.03em, max 13ch.
- Results heading: 28px mobile / 34px desktop, weight 500, line-height 1.25.
- Section/card headings: 15–16px weight 500; body 13–15px; controls 12–13px; meta 12px.
- Negative tracking appears only on the 42px+ hero display heading. Small text has
  zero or normal tracking.
- Labels and buttons are sentence case. Mono uppercase is gone.

## Color system

Tokens are CSS variables in `src/app/globals.css`, mapped through `@theme inline`.

### Default — soft graphite

| Token | Value | Use |
| --- | --- | --- |
| `--cf-background` | `#141416` | Page background |
| `--cf-surface` | `#19191C` | Panels, cards |
| `--cf-surface-2` | `#222226` | Inputs, raised controls, inner tiles |
| `--cf-surface-3` | `#2C2C31` | Hover/active surface step, borders of focus |
| `--cf-border` | `rgb(237 237 240 / 0.10)` | Hairlines |
| `--cf-border-strong` | `rgb(237 237 240 / 0.18)` | Control borders |
| `--cf-foreground` | `#EDEDF0` | Primary text |
| `--cf-muted` | `#A1A1A6` | Secondary/meta text and icons |
| `--cf-muted-strong` | `#C7C7CD` | Emphasised meta |
| `--cf-accent` | `#C4A7FF` | Accent text/icons on graphite |
| `--cf-accent-fill` | `#B79BFF` | Primary action and selection fill |
| `--cf-accent-fill-fg` | `#16111F` | Ink on accent fill |
| `--cf-accent-soft` | `#2A2438` | Calendar in-range wash |
| `--cf-danger` | `#FF8A8A` | Errors and destructive hover |
| `--cf-warning` | `#E8B170` | Warnings |
| `--cf-success` | `#4CC38A` | Positive semantics |

### Dark — midnight graphite

| Token | Value |
| --- | --- |
| `--cf-background` | `#0D0D0F` |
| `--cf-surface` | `#131316` |
| `--cf-surface-2` | `#1B1B1F` |
| `--cf-surface-3` | `#25252A` |
| `--cf-border` | `rgb(242 242 245 / 0.09)` |
| `--cf-border-strong` | `rgb(242 242 245 / 0.16)` |
| `--cf-foreground` | `#F2F2F4` |
| `--cf-muted` | `#9C9CA3` |
| `--cf-muted-strong` | `#C6C6CC` |
| `--cf-accent` | `#C4A7FF` |
| `--cf-accent-fill` | `#B79BFF` |
| `--cf-accent-fill-fg` | `#14111C` |
| `--cf-accent-soft` | `#241F33` |
| `--cf-danger` | `#FF8585` |

Contrast checks: studio ink on graphite 15:1+; muted 6.5:1+; accent text 7.6:1+ on
surface; accent-fill ink `#16111F` on `#B79BFF` ≈ 8:1. Theme metadata matches
`#141416` / `#0D0D0F`.

### Rules

- Surfaces are neutral graphite (no purple-tinted page backgrounds).
- One accent; active filter/date chips use a neutral surface step + hairline, not
  accent fill.
- Semantic colors are toned and used only for meaning.
- Hairlines are 9–18% white; no colored/neon borders, no hue gradients, no glow.

## Spacing, shape, depth

- 4px base scale: 4, 8, 12, 16, 20, 24, 32, 48, 64. Controls 36–40px tall, primary
  hero actions 44px, page gutters 16/24/32px, max content width `max-w-7xl` (1280).
- Radii by size: controls/inputs/buttons 8px, chips 6px, cards/tiles 12px, panels and
  modals 16px, popovers 12px. Nested inner tiles reduce radius where padding allows.
- Depth: surface steps + hairlines in dark. Neutral soft shadows only on floating
  layers (`0 16px 40px rgb(0 0 0 / .45)` popover, `0 24px 64px rgb(0 0 0 / .5)` modal,
  `0 -8px 24px rgb(0 0 0 / .18)` bottom tray). No colored offset shadows.
- Icons: Lucide only, global 16px box, 1.5 stroke, text-role color, 6–8px gap to label.
- Layout: header 64px; full-width left-aligned content with 16/24/32px gutters (no
  centered max-width container). At `lg+` a sticky left search rail (`320px` at
  `lg`, `340px` at `xl`) sits beside the hero and results column with a 40px gap;
  below `lg` the intro, search panel, and results stack in reading order. Dataset/
  footer rules span the results column; results header holds metadata only; sort
  controls sit below the filter panel; card grid 1/2/4/5 columns at base/sm/xl/2xl
  with 16px gaps.

## Component anatomy

### Header

- Sticky, solid `bg-background`, 1px bottom hairline. Left: flat clapperboard glyph in
  accent + **ClipFinder** wordmark in Archivo 17px/600. Right: neutral secondary
  “Search clips” button (Search icon), 36px square theme toggle. No live pill, no top
  accent bar, no gradient logo tile, no navigation links.

### Hero + search panel

- At `lg+`, the search panel is a sticky left rail (`top: 80px`) so channel and date
  controls stay visible while results scroll on the right. The rail never scrolls
  internally (`overflow: visible`, no max-height).
- Intro (right column, above results): small violet tally + “Live Twitch clip
  search”, headline “Search nine Twitch channels at once”, one concise paragraph,
  and three quiet capability lines with 16px icons. No feature cards, ruler ticks,
  process steps, or bracket indexes. Below `lg` it stacks above the panel.
- Search rail: one rounded-2xl surface panel: “Search parameters” + static violet
  live dot “Live Twitch API”; Channels section with quiet `N / 9` counter, flat
  40px inputs, compact round remove buttons, secondary “Add channel”; Date range
  section with presets, single calendar trigger, helper text; footer error alert,
  helper copy, and full-width 44px violet primary “Search clips”. Below the panel:
  quiet 2-column definition list (Channels / Source / Window / Mode) separated by a
  top hairline, then one explanatory sentence. No dataset card chrome, no equalizer.

### Date range calendar

- Presets: 32px chips; active state neutral raised surface + hairline.
- Trigger: 44px+ rounded-lg field showing muted “Start — End” and formatted range
  (e.g. `Dec 23, 2026 – Dec 29, 2026`) with calendar icon, chevron, hover/focus states.
- Popover: full-width (of the rail) rounded-xl graphite panel with soft neutral shadow;
  flips above the trigger when space below is limited (accounting for the bottom
  tray); previous/next
  month 36px buttons; month/year selects; Monday-first weekday labels in sentence
  case; 6×7 grid of 40px rounded-lg day buttons. Endpoints violet (`accent-fill`),
  in-between days `accent-soft`, today hairline border. Footer helper “Pick a start
  date / Pick an end date” + “Today”. Escape/outside click/blur close; Escape and
  range completion restore focus to trigger.

### Results

- Eyebrow “Results”; heading count (`19 clips`) + inline muted “from 2 channels”;
  one meta line (`19 clips loaded · 2 of 2 channels with clips · 2 filters active`);
  quiet inline summary items (`2 with clips`, `1 with more pages`, `Sort: …`,
  `Grouped by week`); status row with tiny live dot (`Live Twitch data`,
  `More clips available`); info notes with 16px Info icons. No bordered ledger cells
  or uppercase tracking.
- Sort: 40px select and secondary “Group by channel” button (pressed = neutral raised
  surface + inset highlight) in a left-aligned row below the filter panel where the
  old “Live Twitch data” paragraph used to sit; that paragraph is removed. Weekly
  sort disables the channel group button.
- Title search: rounded-xl surface row immediately below the pagination status
  block (shown whenever clips are loaded): unlabeled 40px `cf-input` with leading
  Search icon, `aria-label="Filter clips by title"`, placeholder “Type a title to
  filter clips…”, inline clear button when non-empty, and muted “N of M clips”
  count. Filters locally by case-insensitive title substring; empty state “No
  clips match this title search” with “Clear title search”.
- Filters: rounded-2xl surface panel; 32px chips (active = raised neutral + hairline;
  counts as quiet mono text); secondary selection buttons with 36px height; quiet
  “N selected” meta; helper copy. No glowing counts.
- Empty/failed states: dashed hairline rounded-2xl surface panel, 40px icon circle,
  title 20px/500, 14px body copy, one action (primary for start, secondary for retry/
  adjust/filter reset).
- Grid footer: quiet “Showing X of Y filtered clips” status and end-of-pagination
  note; load controls live in the bottom export tray.

### Clip card

- Rounded-xl graphite card with hairline border; selected state uses 1px accent border
  (no colored shadow/tag).
- 16:9 thumbnail, lazy image, subtle opacity shift on hover, visible on hover/focus
  circular play affordance over a 20% dark scrim; 40px dark/55% checkbox control at
  top-left with 4px nested checkbox; checked = accent fill + dark check; duration chip
  mono 11px bottom-right.
- Body padding 16px: channel + mono date meta (12px), two-line title 15px/500, creator
  line 12px muted, footer hairline with mono views (weekly rank `#N` as neutral
  keycap) and “Open clip” link.
- Skeleton: static surface-2 blocks inside the same card radius; no pulse/shimmer.

### Channel / weekly groups

- Quiet rounded-lg surface bar: chevron, 15px/500 name or date range, 12px muted
  sublabel (`Channel` / `Week · top clips by views`), right-aligned 12px count/top
  views. Collapse uses `aria-expanded`/`aria-controls`; collapsed note is dashed
  hairline. No index blocks.
- Weekly clips sorted by views descending with quiet rank keycaps beside views.

### Export tray

- Fixed bottom, solid surface, top hairline, soft neutral upward shadow, split into
  two groups (row with vertical divider at `xl`, stacked above). Selection side:
  small violet tally square only when selection > 0, text “N clip(s) selected · M
  loaded”, helper copy and `aria-live` notice line; 40px accent “Copy selected
  URLs”, secondary “Show selected URLs”, secondary “Copy all loaded URLs”, 40px
  square clear button. Load side:
  secondary 40px “Load more clips” and “Load all clips”, loading spinner/status, and
  Stop button when loading all; “All clips loaded” when no pages remain. Mobile
  hides helper/default reminder and stacks both rows; results get extra bottom
  padding for the tray.

### Selected URLs dialog

- Matches the clip viewer shell: black/75 backdrop, centered 16px-radius graphite
  modal, soft neutral shadow, Escape/backdrop/close button dismiss, body scroll
  lock, focus on close button. Header: 36px neutral link icon tile, “Selected
  URLs” title, muted “N clips selected” count, 36px close button. Scrollable list
  of numbered surface-2 rows (max-w-3xl dialog): 240px 16:9 Twitch embed player on
  the left (lazy iframe, thumbnail link fallback when no embed), with clip title,
  muted channel · creator, and a break-all mono link to the normalized standard
  Twitch URL on the right; stacks vertically below `sm`. Footer: helper “Standard
  Twitch URLs for your selected clips.” and secondary Close.

### Clip viewer

- Backdrop black/75 (no blur/glass); centered 16px radius graphite modal with 1px
  hairline and soft neutral shadow. Header: 36px neutral icon tile, “Clip viewer” title,
  muted channel · creator, 36px close button. Video area 16:9 with hairline. Body:
  18–20px/500 title, six-column detail grid on desktop (Channel, Creator, Views,
  Duration, Created spanning two columns) as 12px-radius inner tiles; mobile 2 columns.
  Footer: helper copy + 40px primary “Select clip/Selected”, secondary “Open on
  Twitch”, secondary “Close”.

### Theme toggle

- 36px rounded-lg neutral secondary button; Moon/Sun icons swap via `dark:` classes;
  hover = surface-2 + foreground; dynamic `aria-label`/`title`; pre-paint script keeps
  no flash.

### Footer

- Top hairline, quiet wordmark + short plain description, sentence-case link row with
  16px external link icons, bottom “No download. URLs only.” No giant slogan, barcode,
  uppercase mono microbar.

## Motion

- Easing: `cubic-bezier(0.22, 1, 0.36, 1)`.
- `animate-enter` (180ms fade + 4px rise) for calendar popover, viewer modal, export
  tray.
- Control transitions: 140–150ms on background, border, color, opacity, transform.
- Active press scale 0.98 on buttons/chips; no hover lift, no `transition-all`, no
  looping animations, no staggered card fly-ins.
- `prefers-reduced-motion: reduce` removes entrance animation and smooth scroll.

## Responsive

- 1440/1280: full-width left-aligned content, 32px gutters, sticky 340px search rail
  beside intro and results; 4-column card grid; single-row split tray.
- 1024: sticky 320px search rail beside results; 2-column card grid; two-row split
  tray; headline clamps via `text-[2.65rem] sm:text-[3.4rem] lg:text-[3.6rem]
  xl:text-[4.25rem]`, 13ch max so words wrap cleanly.
- 768: intro, search panel, and results stack; 2-column grid; header CTA compact.
- 1536+: 5-column card grid beside the rail.
- 390: single column; header 64px with 36px CTA/toggle; hero 42px headline; panel
  cards 20px padding; filter/date chips wrap; calendar popover fits the rail width;
  export tray hugs bottom with stacked selection and load rows; viewer fills width
  with 16px inset and internal scroll.
- No horizontal overflow at 1440/1280/768/390; toggle stays inside viewport; inputs
  40px height, primary controls 40–44px.

## Accessibility & content

- AA contrast verified: body 15.3:1+ on graphite, muted 6.3:1+, accent text 7.6:1+,
  dark text on accent fill ≈8:1. Semantic error text 6.7:1+.
- Visible 2px accent focus outline everywhere; accent-fill buttons use dark/foreground
  outline; all controls keyboard reachable; calendar focus/trap-free dialog with
  Escape close; group headers `aria-expanded`; export/status lines `aria-live`; sort
  and filter labels explicitly associated.
- Copy: plain, specific, sentence case; no exclamation marks, hype, greetings, or
  trailing periods on short labels/buttons. Functional strings preserved for tests:
  `Search clips`, `Add channel`, `Ready to search`, `Group by channel`, `Select clip`,
  `Copied/Selected`, `Copy selected URLs`, `Copy all loaded URLs`, `Load all clips`,
  `Clips from …`, `Top clips from …`, etc.
- No removed UI returns: no Phase 4 labels, no header nav links, no clipboard
  marketing section, no `#roadmap`.

## Implementation map

| Area | Files |
| --- | --- |
| Tokens, base, controls, motion | `src/app/globals.css` |
| Fonts/theme script/shell | `src/app/layout.tsx`, `src/lib/theme/theme.ts` |
| Header, toggle, footer | `src/components/layout/Header.tsx`, `src/components/theme/ThemeToggle.tsx`, `src/components/layout/Footer.tsx` |
| Hero/search/query console | `src/components/search/SearchPanel.tsx`, `ChannelList.tsx`, `ChannelInput.tsx`, `DateRangePicker.tsx`, `src/utils/datePicker.ts` |
| Results orchestration/states | `src/components/ClipExplorer.tsx` |
| Toolbar/filter/grid/card/skeleton | `src/components/clips/ClipSort.tsx`, `ClipFilters.tsx`, `ClipGrid.tsx`, `ClipCard.tsx`, `ClipSkeleton.tsx` |
| Export tray, viewer | `src/components/clips/SelectionBar.tsx`, `ClipPlayer.tsx` |
| Load-all pagination | `src/lib/clips/load-all.ts`, `src/lib/clips/session.ts` |
| Loading/error routes | `src/app/loading.tsx`, `src/app/error.tsx` |
| Tests | `src/utils/*.test.ts`, `src/lib/**/*.test.ts`, `src/app/ui-cleanup.test.ts`, `src/app/clip-management.test.ts` |
