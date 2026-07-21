export const DEFAULT_WHITELIST_VIDEOS = [
  { id: 'imAjmQy8p8c', title: 'Cómo Utilizar Claude Para Principiantes | Tutorial 2026' },
  { id: '73eFWU-edO4', title: 'CLAUDE CODE 2026: Curso Completo en Español' },
  { id: 'XXZ2wOom1l0', title: 'Curso Completo De Claude Code (+4 Horas)' },
  { id: 'gcuR_-rzlDw', title: 'VIBE CODING FULL COURSE: Gemini 3.1 + Antigravity (6 Hrs)' },
  { id: 'MxyRjL7NG18', title: 'AGENTIC WORKFLOWS: Build & Sell AI Automations (2026)' },
  { id: 'UPtmKh1vMN8', title: 'CLAUDE CODE ADVANCED FULL COURSE (3 HOURS)' },
  { id: 'eRS3CmvrOvA', title: 'Probé más de 100 habilidades de Claude Code. Estas 6 son las mejores.' },
  { id: 'vhOV_Od0A3M', title: 'If you want 2026 to be the best year of your life, please watch this video...' },
  { id: '9VlvbpXwLJs', title: '30 Years of Business Knowledge in 2hrs 26mins' },
  { id: 'waGRF_ZApfI', title: 'Learn to Learn in 4hrs 54mins - Full Course' },
  { id: 'LmmWbauOQ7c', title: '+10 años emprendiendo en 1 hora y 4 minutos' },
  { id: 'FQZGoSwdS_0', title: 'Agente IA HERMES 2026: Curso Completo en Español' }
];

export const DEFAULT_WHITELIST_PLAYLISTS = [
  { id: 'PLal561TJH9majGDJCBm9Fird5Mw2u5JPF', title: 'Playlist inicial de foco' }
];

export const DEFAULT_YOUTUBE_FOCUS = {
  enabled: true,
  videos: DEFAULT_WHITELIST_VIDEOS,
  playlists: DEFAULT_WHITELIST_PLAYLISTS,
  pauseUntil: 0,
  apiKey: ''
};

export function parseYoutubeUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '');
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com' && host !== 'youtu.be') {
      return { kind: 'other' };
    }
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      const list = url.searchParams.get('list');
      return { kind: 'video', videoId: id || null, playlistId: list || null };
    }
    const path = url.pathname;
    if (path === '/watch') {
      return {
        kind: 'video',
        videoId: url.searchParams.get('v'),
        playlistId: url.searchParams.get('list')
      };
    }
    if (path.startsWith('/shorts/')) {
      return { kind: 'shorts', videoId: path.split('/')[2] || null };
    }
    if (path.startsWith('/embed/')) {
      return { kind: 'embed', videoId: path.split('/')[2] || null };
    }
    if (path === '/playlist') {
      return { kind: 'playlist', playlistId: url.searchParams.get('list') };
    }
    if (path === '/' || path === '') return { kind: 'home' };
    if (path.startsWith('/feed/')) return { kind: 'feed', feed: path.slice('/feed/'.length) };
    if (path.startsWith('/results')) return { kind: 'search' };
    if (path.startsWith('/@') || path.startsWith('/c/') || path.startsWith('/channel/') || path.startsWith('/user/')) {
      return { kind: 'channel' };
    }
    if (path.startsWith('/hashtag/')) return { kind: 'hashtag' };
    return { kind: 'other_yt' };
  } catch (e) {
    return { kind: 'other' };
  }
}

export function extractVideoId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com')) {
      if (url.pathname === '/watch') {
        const v = url.searchParams.get('v');
        return v && /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
      }
      if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/')) {
        const id = url.pathname.split('/')[2];
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch (e) { /* fall through */ }
  return null;
}

export function extractPlaylistId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^(PL|UU|LL|RD|FL|OL)[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const list = url.searchParams.get('list');
    if (list && /^(PL|UU|LL|RD|FL|OL)[a-zA-Z0-9_-]{10,}$/.test(list)) return list;
  } catch (e) { /* ignore */ }
  return null;
}

export function isPaused(yt, now = Date.now()) {
  return !!yt && typeof yt.pauseUntil === 'number' && yt.pauseUntil > now;
}

export function isAllowed(parsed, yt, now = Date.now()) {
  if (!parsed) return false;
  if (isPaused(yt, now)) return true;
  const videoIds = new Set((yt?.videos || []).map(v => v.id));
  const playlistIds = new Set((yt?.playlists || []).map(p => p.id));
  if (parsed.kind === 'video' || parsed.kind === 'shorts' || parsed.kind === 'embed') {
    if (parsed.videoId && videoIds.has(parsed.videoId)) return true;
    if (parsed.playlistId && playlistIds.has(parsed.playlistId)) return true;
    return false;
  }
  if (parsed.kind === 'playlist') {
    return !!parsed.playlistId && playlistIds.has(parsed.playlistId);
  }
  return false;
}

export function shouldBlock(parsed, yt) {
  if (!parsed) return false;
  if (parsed.kind === 'other') return false;
  if (isPaused(yt)) return false;
  return !isAllowed(parsed, yt);
}
