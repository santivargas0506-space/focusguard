import { bootstrap, getState } from './utils/storage.js';
import { getActiveSchedule, getNextTransition } from './utils/scheduler.js';
import { escapeRegex } from './utils/domains.js';
import { PERMANENT_BLOCKED_SITES } from './utils/permanent.js';
import { rolloverIfNeeded, todayKey } from './utils/streak.js';
import { DEFAULT_YOUTUBE_FOCUS } from './utils/youtube.js';
import { evaluateNavigation, isYoutubeExhaustedToday } from './utils/decision.js';

const PERMANENT_RULE_BASE_ID = 1000;
const HORARIO_RULE_BASE_ID = 2000;
const YOUTUBE_DOMAIN = 'youtube.com';
const YOUTUBE_BREAK_LIMIT = 3;

function blockPageBase() {
  return chrome.runtime.getURL('block.html');
}

function buildRule(id, domain, priority, permanent) {
  const escaped = escapeRegex(domain);
  const permParam = permanent ? '&permanent=1' : '';
  return {
    id,
    priority,
    action: {
      type: 'redirect',
      redirect: {
        regexSubstitution: blockPageBase() + `?site=${domain}${permParam}&from=\\0`
      }
    },
    condition: {
      regexFilter: `^https?://(?:[^/]*\\.)?${escaped}(?:[/?#:].*)?$`,
      resourceTypes: ['main_frame']
    }
  };
}

async function clearAllDynamicRules() {
  try {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const ids = rules.map(r => r.id);
    if (ids.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: ids });
  } catch (e) {
    console.error('clearAllDynamicRules failed', e);
  }
}

async function applyPermanentRules() {
  try {
    const addRules = PERMANENT_BLOCKED_SITES.map((d, i) =>
      buildRule(PERMANENT_RULE_BASE_ID + i, d, 2, true)
    );
    if (addRules.length) await chrome.declarativeNetRequest.updateDynamicRules({ addRules });
  } catch (e) {
    console.error('applyPermanentRules failed', e);
  }
}

// DNR se usa ÚNICAMENTE para bloqueos incondicionales sin excepciones.
// YouTube con Focus Board activo (o con el tope de descansos agotado) se
// excluye de aquí: su bloqueo lo resuelve el camino procedural
// (webNavigation + evaluateNavigation), donde ninguna regla compite.
async function applyHorarioRules() {
  try {
    const state = await getState();
    const active = getActiveSchedule(state.schedules || []);
    if (!active) return;
    const sites = (state.blockedSites || []).filter(d => !PERMANENT_BLOCKED_SITES.includes(d));
    const now = Date.now();
    const breaking = (state.activeBreaks || []).filter(b => b.expiresAt > now).map(b => b.domain);
    const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
    const ytProcedural = yt.enabled || isYoutubeExhaustedToday(state, now);
    const toBlock = sites.filter(d =>
      !breaking.includes(d) && !(d === YOUTUBE_DOMAIN && ytProcedural)
    );
    const addRules = toBlock.map((d, i) => buildRule(HORARIO_RULE_BASE_ID + i, d, 1, false));
    if (addRules.length) await chrome.declarativeNetRequest.updateDynamicRules({ addRules });
  } catch (e) {
    console.error('applyHorarioRules failed', e);
  }
}

async function refreshRules() {
  await clearAllDynamicRules();
  await applyPermanentRules();
  await applyHorarioRules();
}

async function forceReblockDomain(domain) {
  try {
    const tabs = await chrome.tabs.query({ url: [`*://${domain}/*`, `*://*.${domain}/*`] });
    if (!tabs.length) return;
    const state = await getState();
    for (const tab of tabs) {
      if (!tab.id || !tab.url) continue;
      const verdict = evaluateNavigation(tab.url, state, blockPageBase());
      if (verdict.block) await chrome.tabs.update(tab.id, { url: verdict.redirectUrl });
    }
  } catch (e) {
    console.error('forceReblockDomain failed', e);
  }
}

async function scheduleAlarms() {
  try {
    await chrome.alarms.clear('tick');
    await chrome.alarms.create('tick', { periodInMinutes: 1 });
    const state = await getState();
    const delta = getNextTransition(state.schedules || []);
    await chrome.alarms.clear('transition');
    if (delta && delta > 0) {
      await chrome.alarms.create('transition', { when: Date.now() + delta + 1000 });
    }
  } catch (e) {
    console.error('scheduleAlarms failed', e);
  }
}

async function onTick() {
  try {
    await rolloverIfNeeded();
    const state = await getState();
    const today = todayKey();
    const active = getActiveSchedule(state.schedules || []);
    if (active) {
      const ft = state.focusTime || { today: 0, todayDate: today, history: [] };
      if (ft.todayDate !== today) ft.todayDate = today;
      ft.today = (ft.today || 0) + 1;
      await chrome.storage.local.set({ focusTime: ft });
    }
    const ytTabs = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
      url: ['*://youtube.com/*', '*://*.youtube.com/*']
    });
    if (ytTabs.length > 0) {
      const yt = state.youtubeTime || { today: 0, todayDate: today, history: [] };
      if (yt.todayDate !== today) yt.todayDate = today;
      yt.today = (yt.today || 0) + 1;
      await chrome.storage.local.set({ youtubeTime: yt });
    }
    const allBreaks = state.activeBreaks || [];
    const now = Date.now();
    const expiredDomains = allBreaks.filter(b => b.expiresAt <= now).map(b => b.domain);
    const breaks = allBreaks.filter(b => b.expiresAt > now);
    if (breaks.length !== allBreaks.length) {
      await chrome.storage.local.set({ activeBreaks: breaks });
      await refreshRules();
      for (const domain of expiredDomains) await forceReblockDomain(domain);
    }
    const yb = state.youtubeBreaks;
    if (yb && yb.date !== today && (yb.count > 0 || yb.exhausted)) {
      await chrome.storage.local.set({ youtubeBreaks: { date: today, count: 0, exhausted: false } });
      await refreshRules();
    }
  } catch (e) {
    console.error('onTick failed', e);
  }
}

async function handleBreak(domain) {
  if (PERMANENT_BLOCKED_SITES.includes(domain)) {
    console.error('Attempted break on permanent-blocked domain, ignored:', domain);
    return { ok: false, reason: 'permanent' };
  }
  const state = await getState();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const breaks = (state.activeBreaks || []).filter(b => b.domain !== domain);
  breaks.push({ domain, expiresAt });
  const streak = state.streak || { current: 0, best: 0, lastUpdateDate: null, brokeToday: false };
  streak.current = 0;
  streak.brokeToday = true;
  const stats = state.stats || { totalBlocksPrevented: 0, totalBreaks: 0 };
  stats.totalBreaks = (stats.totalBreaks || 0) + 1;
  const patch = { activeBreaks: breaks, streak, stats };
  if (domain === YOUTUBE_DOMAIN) {
    const today = todayKey();
    let yb = state.youtubeBreaks;
    if (!yb || yb.date !== today) yb = { date: today, count: 0, exhausted: false };
    yb = { ...yb, count: yb.count + 1 };
    if (yb.count >= YOUTUBE_BREAK_LIMIT) yb.exhausted = true;
    patch.youtubeBreaks = yb;
  }
  await chrome.storage.local.set(patch);
  await chrome.alarms.create('break-end:' + domain, { when: expiresAt });
  await refreshRules();
  return { ok: true };
}

// Camino procedural: cubre navegación directa (pegar URL, link externo,
// pestaña nueva) hacia dominios con excepciones, que DNR ya no toca.
// evaluateNavigation decide; para dominios cubiertos por DNR esto actúa
// solo como defensa en profundidad.
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  try {
    if (details.frameId !== 0) return;
    const verdict = evaluateNavigation(details.url, await getState(), blockPageBase());
    if (verdict.block) await chrome.tabs.update(details.tabId, { url: verdict.redirectUrl });
  } catch (e) {
    console.error('onBeforeNavigate failed', e);
  }
});

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await bootstrap();
    await refreshRules();
    await scheduleAlarms();
  } catch (e) {
    console.error('onInstalled failed', e);
  }
});

chrome.runtime.onStartup.addListener(async () => {
  try {
    await bootstrap();
    await refreshRules();
    await scheduleAlarms();
  } catch (e) {
    console.error('onStartup failed', e);
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  try {
    if (alarm.name === 'tick') {
      await onTick();
    } else if (alarm.name === 'transition') {
      await refreshRules();
      await scheduleAlarms();
    } else if (alarm.name.startsWith('break-end:')) {
      const domain = alarm.name.slice('break-end:'.length);
      const state = await getState();
      const breaks = (state.activeBreaks || []).filter(b => b.domain !== domain);
      await chrome.storage.local.set({ activeBreaks: breaks });
      await refreshRules();
      await forceReblockDomain(domain);
    }
  } catch (e) {
    console.error('onAlarm failed', e);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === 'GET_STATE') {
        const state = await getState();
        const active = getActiveSchedule(state.schedules || []);
        sendResponse({ state, active });
      } else if (msg.type === 'REFRESH_RULES') {
        await refreshRules();
        await scheduleAlarms();
        sendResponse({ ok: true });
      } else if (msg.type === 'BREAK_BLOCK') {
        const result = await handleBreak(msg.domain);
        sendResponse(result);
      } else if (msg.type === 'CLOSE_TAB' && sender.tab) {
        await chrome.tabs.remove(sender.tab.id);
        sendResponse({ ok: true });
      } else if (msg.type === 'YT_CHECK_URL') {
        // Misma función de decisión que el listener de webNavigation: el
        // content script (SPA) y la navegación real nunca divergen.
        const verdict = evaluateNavigation(msg.url, await getState(), blockPageBase());
        sendResponse(verdict);
      } else if (msg.type === 'COUNT_PREVENTED') {
        const state = await getState();
        const stats = state.stats || { totalBlocksPrevented: 0, totalBreaks: 0 };
        stats.totalBlocksPrevented = (stats.totalBlocksPrevented || 0) + 1;
        await chrome.storage.local.set({ stats });
        sendResponse({ ok: true });
      } else {
        sendResponse({ ok: false, error: 'unknown_message' });
      }
    } catch (e) {
      console.error('onMessage failed', e);
      sendResponse({ ok: false, error: String(e) });
    }
  })();
  return true;
});
