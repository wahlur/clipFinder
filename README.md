# ClipFinder

A multi-channel Twitch clip explorer. Search clips across up to nine channels at
once, then sort, filter, group, select, and copy their standard Twitch URLs in
one place.

ClipFinder is a discovery and organization tool, not a video downloader. It does
not download, convert, stream, or package video files. Users select clips, copy
the resulting Twitch URLs, and paste them into their own compatible batch
downloader.

ClipFinder is being built in phases. **Phases 1–4 are implemented**: the full
frontend, live Twitch search, advanced clip management, and browser-only
clipboard URL export. Anonymous search uses the official Twitch Helix API with
server-only app credentials. Browsing, searching, and copying never require a
Twitch user login.

## Status

Implemented:

- **Channel setup** for up to 9 channels, with add/remove controls, a live
  `N / 9` counter, duplicate detection, and username validation.
- **Flexible channel input**: plain usernames, `@username`, `twitch.tv/channel`,
  and full `https://www.twitch.tv/channel` URLs are accepted. The API route
  applies the same parsing and rejects duplicates case-insensitively.
- **Live channel resolution** through Helix Get Users, batched and deduplicated.
- **Live clip retrieval** through Helix Get Clips with `broadcaster_id`,
  `started_at`, `ended_at`, `first`, and `after`.
- **Date presets**: last 24 hours, 7 days, 30 days, 90 days, and custom. The
  range itself lives in one `Start — End` box that opens a Monday-first calendar
  popover: click the first date, then the second date in the same calendar
  (reverse picks are sorted chronologically), with month/year selects, previous /
  next month, leap-day handling, a Today jump, keyboard Escape close, and outside
  click close. Custom ranges can span any length and validate that the end date
  is not earlier than the start date. Outbound bounds are UTC ISO 8601; a
  date-only end bound includes the whole final calendar day.
- **Multi-channel combination** with all selected channels fetched in parallel
  (up to nine). Successful channels are preserved when another channel is
  invalid or fails.
- **Per-broadcaster cursor pagination.** “Load more” first reveals loaded clips,
  then requests each channel’s next page with its own cursor. Later pages use
  the maximum Twitch page size of 100 clips per channel to reduce round trips.
  New pages are merged, deduplicated by clip ID, and never clear the current
  selection. Pagination requests include only channels that still have cursors,
  so finished, failed, or invalid channels are not restarted from page one.
- **Load all clips** loops through every remaining healthy cursor with live
  progress (“Loading all clips… N loaded”), a Stop button, failure skipping,
  a no-progress guard, and a 25-page safety limit per click. It reveals all
  loaded clips when finished and keeps the existing selection intact.
- **Partial-failure reporting** that distinguishes successful, empty, invalid,
  failed, and still-paginating channels, with a retry path.
- **Clip discovery UI** with loading skeletons, empty states, and clear
  live-data labelling.
- **Sticky search parameters**: on desktop, the channel and date-range controls
  stay pinned in a left rail while clip results scroll beside them. The rail has
  no internal scrolling; the full-width layout is left-aligned in the viewport.
- **Title search**: once clips are loaded, a search bar under the pagination
  status filters loaded clips by a case-insensitive title substring. It shows
  matching/total counts, has a clear button, combines with channel filters and
  sorting, and never changes the current selection.
- **Grid**: thumbnail-only cards (no hover previews, autoplay, or video players
  inside the grid), responsive from 1 column on phones to 4 at `xl` and 5 at
  `2xl`.
- **Toolbar**: all nine sorts (most viewed by default on each new search, top
  clips by week, newest/oldest, most/least viewed, channel A–Z/Z–A, clip creator
  A–Z/Z–A), optional grouping by channel, and per-channel filters. Sorting,
  grouping, and filtering operate on loaded clips only and never refetch from
  Twitch.
- **Stable ordering**: sorts use parsed timestamps and numeric view counts, fall
  back consistently for missing values, and keep a deterministic order. Channel
  and creator names compare case-insensitively with numeric-aware collation.
- **Channel grouping** keyed on the broadcaster (the streamer), using the Twitch
  broadcaster ID where available and a normalized name fallback otherwise.
  Groups show their own clip counts, collapse and expand individually with
  `aria-expanded`, and preserve the active sort, filters, and selection.
- **Weekly top clips** (`Top clips by week` sort): buckets loaded clips into
  Monday–Sunday UTC calendar weeks ordered newest first, labels each header with
  its date range (e.g. `January 5–11` or `December 29, 2025 – January 4, 2026`),
  ranks clips inside each week by view count (`#1`, `#2`, …), shows weekly
  totals and top views, and supports collapse/expand. Weekly grouping takes over
  from channel grouping while active; clips with unusable timestamps land in a
  trailing `Unknown date` group.
- **Channel filters** that list every resolved channel with a per-channel loaded
  count, a “more pages” marker, and an explicit empty/not-found state. Toggle All,
  None, or any combination. Empty or failed channels stay visible and explain
  their state instead of implying the whole search is empty. Hidden clips stay
  selected.
- **Selection** by stable clip ID: per-clip checkbox, select visible, select all
  loaded, deselect all, and clear. The count distinguishes loaded clips, selected
  clips, and clips still available on later pages, and selection survives
  sorting, filtering, grouping, and pagination.
- **Independent pagination state**: each broadcaster keeps its own cursor, and
  “Load more” only requests channels that still report more pages. Responses are
  deduplicated against everything already loaded, including duplicates within a
  single response, so repeated pages cannot inflate the grid.
- **Atomic search sessions** stored in one reducer-like state object. A new
  search clears clips, cursors, errors, counts, selection, sort, grouping,
  filters, and clipboard feedback as soon as it starts, so a failed search can
  never leave stale results behind. “Load more” reuses the bounds of the search
  that produced the current results rather than the live date form.
- **Clip viewer** that opens only on click and loads the Twitch player iframe at
  that point. A link to the clip on Twitch is always available.
- **Split bottom tray**: one side shows the selected-clip count, copy actions,
  and clear button; the other side holds **Load more clips** and **Load all
  clips** with their loading, progress, and Stop states.
- **Clipboard URL export** in the selection side of the bottom tray:
  - **Copy selected URLs** is disabled until at least one clip is selected.
  - **Show selected URLs** opens a dialog listing each selected clip with an
    embedded Twitch video player, title, channel, creator, and clickable standard
    Twitch URL. Clips without an embed fall back to a thumbnail link.
  - **Copy all loaded URLs** works without changing the selection.
  - Unique standard Twitch clip URLs are written one per line, with no blank
    lines. Duplicate URLs are removed while preserving order.
  - Success feedback reports the number of unique URLs copied. Empty, blocked,
    unavailable, insecure-context, and unexpected clipboard failures each get a
    clear message instead of a false success.
  - Copying never changes selection, filters, sorting, grouping, pagination, or
    channel state, and it never triggers another Twitch request.
- Keyboard and screen-reader affordances: focus styles, Escape to close
  overlays, labelled controls, `aria-pressed` states, and live regions.
- Local-time dates that avoid server/client hydration mismatches.

Not implemented:

- Video downloading, media proxying, download queues, OAuth user sessions, and
  ZIP export. ClipFinder intentionally does not perform these tasks.
- Phase 5 production readiness: Vercel deployment hardening is implemented
  (bounded request bodies, per-instance concurrency and cache, request
  cancellation, a search deadline, security headers, canonical-origin handling,
  and JSON content-type enforcement). Operational monitoring and any
  shared/durable infrastructure remain future work.

## Getting started

Requirements: Node.js 20.9 or newer, npm, and a Twitch application.

1. Create an application in the
   [Twitch developer console](https://dev.twitch.tv/console/apps).
2. Add these values to `.env.local`:

   ```dotenv
   TWITCH_CLIENT_ID=your_client_id
   TWITCH_CLIENT_SECRET=your_client_secret
   ```

   These client credentials power anonymous clip search only. No OAuth redirect
   URL, user scope, or callback registration is required.

3. Install and run:

   ```bash
   npm install
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

Lint, type-check, and tests:

```bash
npm run lint
npx tsc --noEmit
npm test
```

If credentials are missing, the live route returns a clear `not_configured`
error. It never falls back to sample data.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `TWITCH_CLIENT_ID` | Yes | Twitch application client ID. |
| `TWITCH_CLIENT_SECRET` | Yes | Twitch application client secret. Server-side only. |
| `CLIPFINDER_PUBLIC_ORIGIN` | Production | Canonical HTTPS origin used for Twitch embed `parent`, for example `https://clipfinder.example.com`. |
| `CLIPFINDER_SEARCH_DEADLINE_MS` | No | Overall search deadline in milliseconds. Default `15000`; clamped to 1–25000. Keep it below the platform function timeout. |
| `CLIPFINDER_MAX_CONCURRENT_SEARCHES` | No | Per-instance concurrent search cap. Default `8`; clamped to 1–100. This is not global rate limiting. |
| `CLIPFINDER_SEARCH_CACHE_TTL_MS` | No | Per-instance first-page cache TTL. Default `30000`; `0` disables the cache. |

A safe template is provided in `.env.example`.

Notes:

- Twitch variables are read only by server modules under `src/lib/twitch/`. They
  are not prefixed with `NEXT_PUBLIC_` and are never sent to the browser.
- `CLIPFINDER_PUBLIC_ORIGIN` must be an HTTPS origin in production. `http://` is
  accepted only for `localhost` so local production checks work.
- Vercel Preview deployments use the platform-provided `VERCEL_URL` instead of
  `CLIPFINDER_PUBLIC_ORIGIN`, so a production origin is never applied to a
  preview host. Leave `CLIPFINDER_PUBLIC_ORIGIN` unset in the Preview
  environment.
- Anonymous search uses app access tokens, cached in memory per server instance
  and refreshed shortly before expiry. Concurrent requests share one in-flight
  token request.
- No Twitch user access token, refresh token, OAuth state cookie, or encrypted
  session cookie is created.
- Multi-instance deployments keep an independent app-token cache, search cache,
  and concurrency counter per instance. That is intentional: app tokens are
  cheap, and this phase deliberately avoids a database or paid shared cache.
- `.env.local` is ignored by Git. Do not commit credentials.

## API routes

Every privileged Twitch call stays on the server. The browser talks to one
same-origin route and never receives a client secret or app access token.

| Route | Purpose |
| --- | --- |
| `POST /api/clips` | Anonymous clip search against Helix. |

Clipboard export does not use an API route. URL collection, deduplication, and
the clipboard write all happen in the browser; selected URLs are never sent to
the server.

### Clip search

`POST /api/clips` validates requests with Zod, enforces limits again on the
server, and returns only normalized clip metadata.

Request:

```json
{
  "channels": ["channel_one", "@channel_two"],
  "start": "2026-01-01T00:00:00.000Z",
  "end": "2026-01-31T23:59:59.999Z",
  "cursors": { "12345678": "opaque-twitch-cursor" },
  "pageSize": 20
}
```

- `channels`: 1–9 entries; plain names, `@names`, and Twitch URLs are accepted.
- `start` / `end`: UTC ISO 8601 timestamps or `YYYY-MM-DD`. A date-only end is
  inclusive of that whole day.
- `cursors`: optional broadcaster-ID-to-cursor map for pagination.
- `pageSize`: optional, 1–100; defaults to 20 per broadcaster.

Success response:

```json
{
  "clips": [
    {
      "id": "ClipSlug",
      "title": "Clip title",
      "url": "https://clips.twitch.tv/ClipSlug",
      "thumbnailUrl": "https://clips-media-assets2.twitch.tv/...480x270.jpg",
      "embedUrl": "https://clips.twitch.tv/embed?clip=ClipSlug&parent=localhost",
      "viewCount": 1234,
      "createdAt": "2026-01-15T12:00:00.000Z",
      "duration": 31,
      "broadcasterId": "12345678",
      "broadcasterName": "channel_one",
      "creatorId": "87654321",
      "creatorName": "clip_creator"
    }
  ],
  "channels": [
    {
      "input": "channel_one",
      "id": "12345678",
      "name": "channel_one",
      "state": "incomplete",
      "message": null,
      "cursor": "opaque-twitch-cursor",
      "hasMore": true,
      "count": 20
    }
  ],
  "meta": {
    "queriedChannels": ["channel_one"],
    "failedChannels": [],
    "limited": true,
    "isDemo": false,
    "note": null
  },
  "fetchedAt": "2026-01-20T12:00:00.000Z"
}
```

Channel states:

| State | Meaning |
| --- | --- |
| `ok` | Resolved and all available pages for this request are exhausted. |
| `empty` | Resolved, but no clips matched the range. |
| `incomplete` | A page succeeded and more results exist for this broadcaster. |
| `invalid` | Twitch has no channel with that login. |
| `failed` | The channel resolved, but its clip request failed. Other channels are still returned. |

Request requirements:

- `Content-Type` must be `application/json` (parameters such as
  `charset=utf-8` are accepted). Other media types return `415`.
- The request body is limited to 16 KB based on actual bytes received, not only
  `Content-Length`. Oversized requests return `413`, including chunked requests
  and requests with a missing or misleading length.
- Browser requests that explicitly identify themselves as `cross-site` via
  `Sec-Fetch-Site` are rejected with `403`. Requests without that header
  (server-to-server tools, tests, older clients) are still accepted.
- Identical first-page searches may be served from a short-lived per-instance
  cache. A cache hit includes `X-ClipFinder-Cache: hit`. Paginated requests are
  never served from the cache.

Error responses use `{ "error": { "code", "message", "issues?" } }` with:

- `400` for invalid JSON, fields, channels, dates, duplicates, or ranges.
- `403` for an explicitly cross-site browser request.
- `413` for an oversized request body.
- `415` for a non-JSON content type.
- `503` for missing configuration, an invalid public origin, Twitch rate
  limiting, or a full per-instance search slot (`Retry-After: 1`).
- `502` for upstream Twitch failures or rejected credentials.
- `504` for an upstream timeout or the overall search deadline.
- `408` when the client cancels the request.

Tokens, client secrets, and raw Twitch payloads are never returned. Responses
are sent with `Cache-Control: no-store`.

### Clipboard URL export

The workflow is deliberately short:

1. Search for clips across one or more channels.
2. Select individual clips, or leave the selection alone and copy everything
   loaded.
3. Choose **Copy selected URLs** or **Copy all loaded URLs** in the toolbar.
4. Paste the newline-separated list into a compatible external batch downloader.

Behavior:

- **Copy selected URLs** resolves the current selected clip IDs against loaded
  clips. URLs follow the current filtered, sorted order first; selected clips
  hidden by a channel filter follow in loaded order. The button is disabled
  when nothing is selected.
- **Copy all loaded URLs** copies every clip already loaded across the searched
  channels, regardless of selection or channel filter. It does not call Twitch,
  request another page, or change the selection.
- URLs are normalized to HTTPS Twitch clip pages. Accepted forms are
  `https://clips.twitch.tv/ClipSlug`,
  `https://www.twitch.tv/channel/clip/ClipSlug`, and the equivalent `twitch.tv`,
  `m.twitch.tv`, or `twitch.tv/clip/ClipSlug` forms. Empty, malformed,
  non-Twitch, and non-HTTPS values are ignored.
- Tracking query strings, fragments, and trailing slashes are removed so every
  clip produces one clean line. Duplicate URLs are removed after normalization.
  The clipboard payload contains exactly one URL per line and no blank lines.
- Success messages report the unique URL count, for example “12 clip URLs
  copied.” or “48 loaded clip URLs copied.”
- Empty selections, an empty loaded set, a missing Clipboard API, a non-secure
  context, permission denial, and unexpected write failures produce explicit
  error messages. A write is never reported as successful unless
  `navigator.clipboard.writeText` resolves.

The Clipboard API is available in secure contexts (HTTPS, or localhost during
development) and may require browser permission. ClipFinder does not fall back to
server-side copying or upload the URL list anywhere.

## Twitch request behavior

- Anonymous search uses OAuth 2.0 Client Credentials, server-side only.
- App-token cache with a five-minute expiry buffer and in-flight deduplication.
- One automatic app-token refresh after a `401`.
- Get Users batches up to 100 logins per request; ClipFinder caps searches at 9.
- Get Clips uses one page per channel per request and a page size capped at 100.
- At most three broadcaster clip requests run concurrently.
- Eight-second timeout per Helix request.
- Up to three attempts for retryable failures, honoring `Retry-After` and
  `Ratelimit-Reset` when present, with bounded exponential backoff.
- `Ratelimit-*` headers are tracked to avoid sending requests while the bucket
  is exhausted.
- The incoming request's abort signal is propagated into the search. An overall
  deadline (default 15 seconds) cancels outstanding upstream work and stops
  retries. Partial results are returned when at least one channel finished
  before cancellation; otherwise the route returns `504` (`408` for a client
  disconnect).
- A per-instance concurrency cap (default 8) rejects excess searches with `503`
  and `Retry-After: 1`.
- Identical first-page searches are cached for a short TTL (default 30 seconds).
  Failed, invalid, and partial responses are never cached.

No Twitch request is made when copying URLs.

## Project structure

```text
src/
  app/
    api/clips/route.ts        Validated live clip-search route
    layout.tsx                Root layout, fonts, metadata, header/footer
    page.tsx                  Renders the clip explorer
    globals.css               Light zinc theme tokens and control classes
    loading.tsx               Route-level skeleton
    error.tsx                 Route-level error boundary
    icon.svg                  App icon
  components/
    ClipExplorer.tsx          Client orchestrator: search, pagination, selection, copy
    layout/                   Header and footer
    search/                   Channel inputs, date presets, search panel
    clips/                    Toolbar, filters, grid, cards, skeleton, viewer, copy bar
    ui/                       Shared primitives (localized dates)
  lib/
    api/clips.ts              Browser-side search client with safe errors
    clips/session.ts          Atomic per-search session, merge, cursor derivation
    server/
      deadline.ts             Overall search deadline and abort propagation
      origin.ts               Canonical origin and preview-host resolution
      request-body.ts         Streaming 16 KB JSON body reader
      search-controls.ts      Per-instance concurrency cap and first-page cache
    twitch/
      auth.ts                 App-token cache, refresh, in-flight deduplication
      client.ts               Timeout, retries, rate-limit headers, app token
      clips.ts                Helix Get Clips
      config.ts               Server-only environment and product limits
      errors.ts               Normalized, user-safe Twitch errors
      normalize.ts            Helix clip to Clip mapping
      range.ts                UTC bound parsing and validation
      search.ts               Resolution, concurrency, merge, partial failures
      users.ts                Helix Get Users batching
    mock/clips.ts             Legacy Phase 1 samples; never imported by the app
  types/
    api.ts                    Route request/response types
    clip.ts                   Shared domain types
  utils/
    clipboard.ts              URL normalization, dedupe, clipboard write, messages
    clips.ts                  Pure sorting, filtering, grouping, and summary helpers
    dates.ts                  Presets, formatting, UTC conversion helpers
    hostname.ts               DNS/host normalization shared by origin and embeds
    validation.ts             Username and date-range validation
public/thumbnails/            Legacy sample artwork; live cards use Twitch CDN images
```

## Testing

`npm test` runs Vitest. Twitch tests use mocked HTTP responses only; clipboard
tests inject a fake clipboard writer and never touch the system clipboard.

The suite covers:

- client-credentials auth, token caching, expiry refresh, and concurrent reuse;
- Get Users deduplication and 100-login batching;
- Get Clips query construction, normalization, 429 retry, and 401 refresh;
- per-broadcaster cursors, page merging, and duplicate removal;
- multi-channel partial failures and three-request concurrency;
- invalid, empty, and failed channel states;
- atomic search sessions: full reset on a new search, independent cursors on
  “load more”, deduplication, cursor exhaustion, and no mixing between searches;
- all nine sorts, stable tie-breaking, missing and unparsable values, and
  case-insensitive name ordering;
- weekly top clips: Monday–Sunday UTC buckets, newest-first week order,
  views-descending ranking with newest tiebreak, range labels (same month,
  cross-month, cross-year), weekly counters, unknown-date fallback, and stable
  week keys;
- load-all pagination: multi-page cursor exhaustion, pending-channel-only
  requests, failure/invalid skipping, no-progress stop, page-limit stop, and
  pre-aborted signals;
- date-range picker helpers: Monday-first month grid, leap-year February,
  month/year boundary shifting, reverse-pick ordering, and trigger formatting;
- channel filtering by broadcaster ID, including empty, failed, and invalid
  channels, plus per-channel summaries;
- channel grouping by broadcaster ID, name fallback, and collapse state, weekly
  group collapse state, and selection persistence across sort/filter/group
  operations;
- a loose performance ceiling for sorting, filtering, and grouping 100–2,000
  clips;
- route validation for channel limits, duplicates, ranges, configuration, and
  cursor forwarding;
- streaming body limits, including missing, misleading, and chunked
  `Content-Length` cases;
- JSON content-type enforcement, cross-site rejection, cache hits and isolation,
  per-instance concurrency rejection, deadline expiry, and client aborts;
- canonical-origin resolution, preview behavior, spoofed forwarded hosts, and
  malformed/IPv6/port hostnames;
- absence of secrets in route responses;
- clipboard URL normalization, Twitch-only filtering, deduplication, ordering,
  newline formatting, successful writes, empty input, unavailable/insecure
  clipboard handling, permission denial, unexpected failures, and count-aware
  messages;
- regression coverage for Phase 1–3 sorting, filtering, grouping, selection,
  cursors, and atomic search sessions.

Live Twitch checks are separate and require valid credentials plus network
access. `npm test` never calls Twitch. Real clipboard behavior depends on the
browser, secure context, and clipboard permission; unit tests use an injected
writer and do not prove a specific browser granted access. Browser verification
is described below.

Vitest 5 uses Rolldown, whose platform binding is an optional npm dependency. A
known npm bug can skip that binding on a fresh Windows install, which makes
`npm test` fail at startup with “Cannot find native binding”. If that happens,
install the binding once without saving it:

```bash
npm install --no-save @rolldown/binding-win32-x64-msvc@1.2.19
```

## Deploying to Vercel

This is a standard Next.js application with one dynamic Route Handler. A
`vercel.json` is not required. `package.json` declares Node.js `>=20.9.0`, and
the committed lockfile is the source of truth for installs.

### 1. Environment variables

| Vercel environment | Variables |
| --- | --- |
| Production | `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `CLIPFINDER_PUBLIC_ORIGIN=https://your-production-domain` |
| Preview | `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`; leave `CLIPFINDER_PUBLIC_ORIGIN` unset so the platform-provided `VERCEL_URL` is used |
| Development | `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`; `CLIPFINDER_PUBLIC_ORIGIN` is optional |

- Use the exact origin users open, with `https://` and no path, for example
  `https://clipfinder.example.com`.
- Never place Twitch credentials in `NEXT_PUBLIC_*` variables.
- Do not set the production canonical origin in the Preview environment; Twitch
  embeds on a preview host must use that host as `parent`.
- Optional tuning variables (`CLIPFINDER_SEARCH_DEADLINE_MS`,
  `CLIPFINDER_MAX_CONCURRENT_SEARCHES`, `CLIPFINDER_SEARCH_CACHE_TTL_MS`) may be
  set per environment.

### 2. Connect and deploy

1. Push the repository to a Git provider.
2. Import the project in Vercel and use the Next.js framework preset.
3. Keep the default build command (`npm run build`) and install command
   (`npm ci` or the Vercel default). The API route must run on a Node.js-capable
   runtime, not a static export.
4. Add the environment variables before the first production deployment.
5. Deploy. Preview deployments use `VERCEL_URL` automatically for the Twitch
   embed parent.
6. Assign the production domain and set `CLIPFINDER_PUBLIC_ORIGIN` to that exact
   HTTPS origin.

Do not add a long function duration to hide slow searches. Set
`CLIPFINDER_SEARCH_DEADLINE_MS` below the function timeout available on your
Vercel plan; maximum durations vary by plan and must be checked in the Vercel
dashboard.

### 3. Vercel Firewall rate limiting (owner action)

The application provides a per-instance concurrency cap and a short-lived
in-memory cache. These are **not** global rate limiting. Before public launch,
configure Vercel Firewall rate limiting for `POST /api/clips` (and optionally the
whole site) with limits that match your traffic and Twitch quota.

Vercel Firewall capabilities, limits, and plan entitlements vary. Check the
project's Firewall settings and your plan in the Vercel dashboard. This
repository does not configure, and this task did not test, Vercel Firewall.

### 4. Verify after deployment

**Security headers**

```bash
curl -I https://your-production-domain/
```

Expect `Content-Security-Policy`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`, and HSTS on
the production HTTPS domain. `X-Powered-By` should be absent.

**Body limit and content type**

```bash
# Oversized body: expect 413
curl -i -X POST https://your-production-domain/api/clips \
  -H "Content-Type: application/json" \
  --data-binary @large-payload.json

# Chunked oversized body: expect 413
curl -i -X POST https://your-production-domain/api/clips \
  -H "Content-Type: application/json" \
  -H "Transfer-Encoding: chunked" \
  --data-binary @large-payload.json

# Unsupported content type: expect 415
curl -i -X POST https://your-production-domain/api/clips \
  -H "Content-Type: text/plain" \
  --data-binary @payload.json
```

**Twitch embeds and thumbnails**

Run a search, open a clip, and confirm the Twitch player and thumbnails render.
Check the browser console for CSP violations. The policy allows
`clips.twitch.tv`, `player.twitch.tv`, `www.twitch.tv`, `*.twitch.tv`, and
`*.jtvnw.net`.

**Canonical origin**

Send a request with a spoofed `X-Forwarded-Host` and confirm the returned embed
URL still uses the configured canonical origin. In production, a missing or
invalid `CLIPFINDER_PUBLIC_ORIGIN` returns `503` rather than falling back to an
attacker-controlled host.

### 5. Known deployment limitations

- The search cache and concurrency cap are per instance. Vercel may run multiple
  function instances, so they do not enforce a global quota.
- No Redis, database, or other shared service is used in this phase.
- HSTS is emitted only for production deployments. Preview deployments do not
  receive it.
- The CSP allows `'unsafe-inline'` scripts and styles because Next.js emits
  inline bootstrap scripts and styles. A nonce-based proxy is the next step if a
  stricter policy is required.
- Vercel Firewall configuration and plan-dependent function duration limits must
  be verified by the project owner.

## Limitations

- Twitch’s clip history is finite and pagination may stop before the requested
  window is exhausted. The interface labels partial history and keeps loaded
  results visible. “No further pages” means Twitch returned no cursor, not that
  every clip in the date range was retrieved.
- Selection covers loaded clips only. Clips on later pages are never selected
  implicitly, and the interface says so instead of implying a full-range
  selection.
- `Copy all loaded URLs` copies only clips already loaded. It intentionally does
  not paginate or query Twitch behind the user’s back.
- Clipboard access requires a secure browser context and may be denied by
  browser or operating-system policy. In that case ClipFinder shows an error;
  it does not upload the URL list to a server or claim the copy succeeded.
- Copied URLs are standard Twitch clip pages. Whether a third-party batch
  downloader accepts them, and under what terms, is the user’s responsibility.
  ClipFinder does not generate direct media URLs or bypass Twitch permissions.
- Twitch rate limits apply per application. Live search retries a bounded number
  of times and then reports a clear error.
- Embed URLs use the configured canonical origin (`CLIPFINDER_PUBLIC_ORIGIN`) in
  production. Forwarded host headers are not trusted. Vercel previews use the
  platform-provided `VERCEL_URL`.
- The search cache and concurrency cap are in memory and per instance. They are
  not global rate limiting, and Vercel may run multiple function instances.
  Configure Vercel Firewall rate limiting for the public deployment.
- The CSP allows `'unsafe-inline'` scripts and styles because Next.js emits
  inline bootstrap scripts and styles. Tightening it further requires a
  nonce-based proxy and dynamic rendering.
- Thumbnails are loaded directly from Twitch’s CDN; no image proxy is used.
- No database, user accounts, OAuth sessions, or durable server-side cache of
  clip results is used.

## Design and behavior notes

- Nocturnal broadcast-archive direction (unslop pass; unslop by Damir Sokolovsky,
  CC BY 4.0): neutral graphite surfaces in default soft-black (`#141416`) and
  midnight (`#0D0D0F`) themes, one restrained violet accent (`#B79BFF` fill with
  dark ink), quiet hairlines, sentence-case Archivo UI type, IBM Plex Mono only
  for figures/meta, 8–16px control/panel radii, and soft neutral depth. Full
  decisions live in `DESIGN_SYSTEM.md`; the workflow lives in
  `DESIGN_WORKFLOW.md`.
- Removed decorative slop: no gradients, glassmorphism, glows, colored offset
  shadows, dot/hatch textures, ruler ticks, barcodes, crop marks, equalizers,
  pulsing dots, uppercase tracked labels, all-caps display type, or looping
  motion. Theme tokens and shared controls (`cf-label`, `cf-input`, `cf-btn`,
  `cf-chip`, `cf-skeleton`) live in `src/app/globals.css`.
- Primary contrast pairs: body ink on graphite 15:1+, muted copy 6.3:1+, accent
  text 7.6:1+, and near-black on the violet accent fill ≈8:1. Accent fills are
  limited to the primary action, selection states, active calendar endpoints, and
  a small live tally; active chips use a neutral raised surface + hairline.
- Selection is independent of sorting, filtering, and pagination, so the export
  bar count stays stable while the visible result set changes. Group collapse is
  keyed by the stable channel group key, so it also survives sort and filter
  changes.
- Filters identify channels by broadcaster ID, not display name, so channels
  whose names differ only by case cannot be confused. Failed and invalid
  channels remain visible but are not toggleable.
- Completeness is reported per channel: `ok`, `empty`, `incomplete`, `invalid`,
  and `failed` keep their distinct meaning, and a channel that was empty on an
  earlier page is upgraded to `ok` once a later page returns clips.
- Live clips only open the Twitch iframe after the viewer is opened. Cards load
  one thumbnail and never autoplay video.
- The export bar stays visible while clips are loaded. Its primary action is
  disabled with zero selected clips, and the secondary action remains available
  so users can export the full loaded set without selecting anything.

## Roadmap

1. **Phase 1 — Frontend and interaction model.** Complete.
2. **Phase 2 — Live Twitch search.** Complete: app-token auth, channel
   resolution, per-channel clip retrieval, cursor pagination, deduplication,
   partial-failure reporting, and validated server route.
3. **Phase 3 — Clip management.** Complete: all nine sorts, weekly top clips
   with date-range groups and view ranks, channel grouping with collapse,
   per-channel filtering and counts, stable ID-based selection, independent
   cursors, atomic search sessions, and honest completeness reporting.
4. **Phase 4 — Clipboard URL export.** Complete: standard Twitch clip URLs are
   collected, deduplicated, and copied entirely in the browser, with predictable
   ordering, unique counts, and explicit clipboard failure handling.
5. **Phase 5 — Production readiness.** Next: deployment hardening, operational
   monitoring, accessibility and cross-browser verification, and any durable
   infrastructure future requirements may justify. No download infrastructure is
   planned.

## License

Private project. Twitch clip metadata and clips belong to their respective
creators and channels. Use the Twitch API in accordance with Twitch’s
developer agreement.
