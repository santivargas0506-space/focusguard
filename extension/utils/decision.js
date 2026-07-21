import { getActiveSchedule } from './scheduler.js';
import { PERMANENT_BLOCKED_SITES } from './permanent.js';
import { parseYoutubeUrl, isAllowed, DEFAULT_YOUTUBE_FOCUS } from './youtube.js';
import { todayKey } from './streak.js';

const YOUTUBE_DOMAIN = 'youtube.com';

export function extractDomain(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    // youtu.be es el acortador oficial de YouTube: mismo surface de bloqueo.
    if (host === 'youtu.be') return YOUTUBE_DOMAIN;
    return host;
  } catch (e) {
    return null;
  }
}

function matchListedDomain(host, list) {
  if (!host) return null;
  return (list || []).find(d => host === d || host.endsWith('.' + d)) || null;
}

export function isYoutubeExhaustedToday(state, now = Date.now()) {
  const yb = state.youtubeBreaks;
  return !!yb && yb.exhausted === true && yb.date === todayKey(new Date(now));
}

function buildBlockUrl(blockPageBase, domain, fromUrl, permanent) {
  const permParam = permanent ? '&permanent=1' : '';
  return `${blockPageBase}?site=${domain}${permParam}&from=${encodeURIComponent(fromUrl || '')}`;
}

// Única fuente de verdad para toda decisión de bloqueo. La usan por igual el
// listener de webNavigation, el handler YT_CHECK_URL del content script y el
// re-bloqueo forzado. Orden duro: permanente → horario+excepción → horario
// simple → permitir. Devuelve { block, redirectUrl?, reason }.
export function evaluateNavigation(url, state, blockPageBase, now = Date.now()) {
  const trace = { url, domain: null, permanent: false, scheduleActive: null, exempt: null, ytExhausted: null };
  const finish = (block, reason, redirectUrl) => {
    trace.decision = block ? 'BLOCK' : 'ALLOW';
    trace.reason = reason;
    console.log('[FocusGuard] evaluateNavigation', trace);
    return block ? { block: true, redirectUrl, reason } : { block: false, reason };
  };

  const domain = extractDomain(url);
  if (!domain) return finish(false, 'non-http-or-invalid-url');
  trace.domain = domain;

  // 1) Permanente: gana siempre; ningún dato de youtubeFocus puede anularlo.
  const permanentDomain = matchListedDomain(domain, PERMANENT_BLOCKED_SITES);
  if (permanentDomain) {
    trace.permanent = true;
    return finish(true, 'permanent', buildBlockUrl(blockPageBase, permanentDomain, url, true));
  }

  // 2) Sin bloque horario activo, o dominio fuera de la lista horaria: permitir.
  const activeSchedule = getActiveSchedule(state.schedules || [], new Date(now));
  trace.scheduleActive = !!activeSchedule;
  if (!activeSchedule) return finish(false, 'no-active-schedule');
  const blockedDomain = matchListedDomain(domain, state.blockedSites || []);
  if (!blockedDomain) return finish(false, 'not-in-blocked-list');

  // Break de 5 minutos vigente sobre el dominio: permitir mientras dure.
  const onBreak = (state.activeBreaks || []).some(b => b.domain === blockedDomain && b.expiresAt > now);
  if (onBreak) return finish(false, 'active-break');

  if (blockedDomain === YOUTUBE_DOMAIN) {
    // Tope de 3 descansos agotado: todo YouTube libre el resto del día,
    // con o sin Focus Board.
    trace.ytExhausted = isYoutubeExhaustedToday(state, now);
    if (trace.ytExhausted) return finish(false, 'youtube-breaks-exhausted');

    // 3) Focus Board activo: solo pasan los links exentos.
    const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
    if (yt.enabled) {
      trace.exempt = isAllowed(parseYoutubeUrl(url), yt, now);
      if (trace.exempt) return finish(false, 'youtube-exempt');
      return finish(true, 'youtube-not-exempt', buildBlockUrl(blockPageBase, blockedDomain, url, false));
    }
  }

  // 4) Dominio horario sin excepciones: bloqueo simple.
  return finish(true, 'schedule-block', buildBlockUrl(blockPageBase, blockedDomain, url, false));
}
