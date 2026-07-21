import { PERMANENT_BLOCKED_SITES } from './permanent.js';
import { DEFAULT_YOUTUBE_FOCUS } from './youtube.js';

const SCHEMA_VERSION = 1;

const DEFAULT_STATE = {
  schemaVersion: SCHEMA_VERSION,
  schedules: [
    { id: 'default-morning', name: 'Mañana', days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '14:00', enabled: true },
    { id: 'default-afternoon', name: 'Tarde', days: [1, 2, 3, 4, 5], startTime: '16:00', endTime: '19:00', enabled: true }
  ],
  blockedSites: ['youtube.com', 'twitter.com', 'x.com', 'reddit.com', 'netflix.com'],
  permanentBlockedSites: PERMANENT_BLOCKED_SITES,
  streak: { current: 0, best: 0, lastUpdateDate: null, brokeToday: false },
  focusTime: { today: 0, todayDate: null, history: [] },
  youtubeTime: { today: 0, todayDate: null, history: [] },
  youtubeFocus: DEFAULT_YOUTUBE_FOCUS,
  youtubeBreaks: { date: null, count: 0, exhausted: false },
  stats: { totalBlocksPrevented: 0, totalBreaks: 0 },
  settings: { motivationalMessagesEnabled: true, soundEnabled: false, theme: 'dark' },
  activeBreaks: []
};

export async function getState() {
  try {
    return await chrome.storage.local.get(null);
  } catch (e) {
    console.error('getState failed', e);
    return {};
  }
}

export async function setState(patch) {
  try {
    await chrome.storage.local.set(patch);
  } catch (e) {
    console.error('setState failed', e);
  }
}

export async function bootstrap() {
  try {
    const state = await chrome.storage.local.get(null);
    const patch = {};
    for (const [key, value] of Object.entries(DEFAULT_STATE)) {
      if (state[key] === undefined) patch[key] = value;
    }
    patch.permanentBlockedSites = PERMANENT_BLOCKED_SITES;
    if (Object.keys(patch).length) await chrome.storage.local.set(patch);
  } catch (e) {
    console.error('bootstrap failed', e);
  }
}

export async function resetAll() {
  try {
    const fresh = { ...DEFAULT_STATE, permanentBlockedSites: PERMANENT_BLOCKED_SITES };
    await chrome.storage.local.clear();
    await chrome.storage.local.set(fresh);
  } catch (e) {
    console.error('resetAll failed', e);
  }
}
