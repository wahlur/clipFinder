/**
 * Legacy Phase 1 sample data, kept only for isolated local UI experiments.
 * The application and the clip API never import this module: production
 * searches always use Twitch, with no silent fallback to demo clips.
 */
import type { Clip } from "@/types/clip";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface DemoChannel {
  id: string;
  name: string;
  color: string;
}

export const DEMO_CHANNELS: DemoChannel[] = [
  { id: "demo-nightfall", name: "nightfall", color: "#a855f7" },
  { id: "demo-pixelpulse", name: "pixelpulse", color: "#22d3ee" },
  { id: "demo-bytebender", name: "bytebender", color: "#34d399" },
  { id: "demo-neonova", name: "neonova", color: "#f472b6" },
  { id: "demo-cozycaster", name: "cozycaster", color: "#fbbf24" },
  { id: "demo-rapidfire", name: "rapidfire", color: "#fb7185" },
  { id: "demo-voidwalker", name: "voidwalker", color: "#818cf8" },
  { id: "demo-sketchcraft", name: "sketchcraft", color: "#4ade80" },
];

const CREATORS = [
  "clipgoblin",
  "vodsnack",
  "pixelwitch",
  "lurkerlane",
  "gg_maya",
  "snapcaster",
  "frostbyte",
  "tinyclips",
  "hypewizard",
  "mossy",
  "quicksilver",
  "clutchfox",
  "replayrhea",
  "sparklecap",
  "thunderpaws",
  "vhsghost",
];

const TITLES = [
  "That was the cleanest read I've ever seen",
  "Chat completely lost it after this play",
  "One HP, zero panic, full send",
  "The boss did not see this coming",
  "This timing is actually unbelievable",
  "POV: the plan worked for exactly three seconds",
  "A masterclass in pretending that was intentional",
  "The whole lobby stopped to watch",
  "This is why we never skip the intro",
  "Caught the exact frame and I'm not okay",
  "Last-second save turns into pure chaos",
  "Chat said it was impossible. Chat was wrong.",
  "The most suspicious 'totally random' clip yet",
  "Ten seconds of pure, unfiltered panic",
  "The comeback nobody had on their bingo card",
  "This clip belongs in a museum",
  "When the controller does the thinking",
  "A clip so good it broke the replay",
  "The accidental strat that actually works",
  "That laugh at the end is the whole clip",
  "Holding it together for the entire round",
  "The moment the room went completely silent",
  "This is the definition of clutch",
  "Do not try this at home. It worked once.",
];

const THUMBNAILS = [
  "/thumbnails/neon-grid.svg",
  "/thumbnails/cyber-city.svg",
  "/thumbnails/arena.svg",
  "/thumbnails/cozy.svg",
  "/thumbnails/racing.svg",
  "/thumbnails/puzzle.svg",
  "/thumbnails/space.svg",
  "/thumbnails/clash.svg",
];

/**
 * Demo clips are anchored to the start of the current UTC hour, one hour in
 * the past. Every timestamp is therefore in the past, and repeated renders
 * within the same hour are identical on the server and the client.
 */
function buildDemoClips(): Clip[] {
  const anchor = Math.floor(Date.now() / HOUR_MS) * HOUR_MS - HOUR_MS;
  const clips: Clip[] = [];

  for (let i = 0; i < 96; i += 1) {
    const channel = DEMO_CHANNELS[i % DEMO_CHANNELS.length];
    const dayOffset = Math.floor(i / 4); // 0..23 days ago
    const slot = i % 4; // four clips per day, six hours apart
    const createdAt = new Date(
      anchor - dayOffset * DAY_MS - slot * 6 * HOUR_MS,
    ).toISOString();

    const creatorName = CREATORS[(i * 5 + dayOffset) % CREATORS.length];
    const views = 140 + ((i * 7919 + dayOffset * 313) % 47_500);
    const duration = 14 + ((i * 37) % 166);

    clips.push({
      id: `demo-clip-${String(i + 1).padStart(3, "0")}`,
      title: TITLES[i % TITLES.length],
      url: `https://www.twitch.tv/${channel.name}/clip/demo-clip-${String(i + 1).padStart(3, "0")}`,
      thumbnailUrl: THUMBNAILS[(i * 3 + dayOffset) % THUMBNAILS.length],
      embedUrl: null,
      viewCount: views,
      createdAt,
      duration,
      broadcasterId: channel.id,
      broadcasterName: channel.name,
      creatorId: `demo-creator-${creatorName}`,
      creatorName,
    });
  }

  return clips.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export const DEMO_CLIPS = buildDemoClips();

/** Simulates a channel-aware clip search against the bundled demo dataset. */
export function searchDemoClips(
  startDate: string,
  endDate: string,
  channelNames: string[],
  maxClips = 220,
): Clip[] {
  const start = new Date(`${startDate}T00:00:00`).getTime();
  const end = new Date(`${endDate}T23:59:59.999`).getTime();
  const matchedDemoChannels = new Set(
    channelNames
      .map((name) => name.toLowerCase())
      .filter((name) => DEMO_CHANNELS.some((channel) => channel.name === name)),
  );

  return DEMO_CLIPS.filter((clip) => {
    const time = new Date(clip.createdAt).getTime();
    if (Number.isNaN(time) || time < start || time > end) return false;
    // If the user typed one of the bundled channel names, narrow to those.
    // Otherwise show the full sample set so the multi-channel UI is explorable.
    if (matchedDemoChannels.size === 0) return true;
    return matchedDemoChannels.has(clip.broadcasterName);
  }).slice(0, maxClips);
}
