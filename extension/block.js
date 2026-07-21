import { pickRandom, MESSAGES, PERMANENT_MESSAGES } from './utils/messages.js';
import { todayKey } from './utils/streak.js';

const YOUTUBE_BREAK_LIMIT = 3;

const params = new URLSearchParams(location.search);
const site = params.get('site') || '';
const isPermanent = params.get('permanent') === '1';

const fromIdx = location.search.indexOf('&from=');
const fromUrl = fromIdx >= 0 ? decodeURIComponent(location.search.slice(fromIdx + 6)) : '';

const $ = (id) => document.getElementById(id);

const $countdown = $('countdown');
const $streak = $('streak');
const $minutes = $('minutes');
const $motivational = $('motivational');
const $backBtn = $('backBtn');
const $breakBtn = $('breakBtn');
const $permanentNote = $('permanentNote');
const $permanentSubtitle = $('permanentSubtitle');
const $timeLabel = $('timeLabel');
const $breakModal = $('breakModal');

document.title = `Modo foco · ${site || 'bloqueado'}`;

if (isPermanent) {
  document.body.classList.add('permanent');
  $countdown.textContent = '∞';
  $timeLabel.textContent = 'Bloqueo permanente';
  $permanentSubtitle.hidden = false;
  $permanentNote.hidden = false;
  $breakBtn.hidden = true;
  $motivational.textContent = pickRandom(PERMANENT_MESSAGES);
} else {
  $breakBtn.hidden = false;
  $motivational.textContent = pickRandom(MESSAGES);
}

async function loadState() {
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'GET_STATE' });
    return resp || null;
  } catch (e) {
    console.error('loadState failed', e);
    return null;
  }
}

async function notifyPrevented() {
  try {
    await chrome.runtime.sendMessage({ type: 'COUNT_PREVENTED' });
  } catch (e) {
    console.error('notifyPrevented failed', e);
  }
}

function fmt(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function computeEndOfBlock(schedule) {
  const [eh, em] = schedule.endTime.split(':').map(Number);
  const end = new Date();
  end.setHours(eh, em, 0, 0);
  return end;
}

let endTime = null;
let lastState = null;

async function refresh() {
  const data = await loadState();
  if (!data) return;
  const { state, active } = data;
  lastState = state;
  $streak.textContent = state.streak?.current ?? 0;
  $minutes.textContent = state.focusTime?.today ?? 0;
  if (!isPermanent) {
    endTime = active ? computeEndOfBlock(active) : null;
  }
}

function tick() {
  if (isPermanent) return;
  if (!endTime) { $countdown.textContent = '--:--:--'; return; }
  const diff = Math.max(0, Math.floor((endTime - new Date()) / 1000));
  $countdown.textContent = fmt(diff);
  if (diff <= 0 && fromUrl) {
    setTimeout(() => location.replace(fromUrl), 600);
  }
}

(async () => {
  await refresh();
  notifyPrevented();
  tick();
  setInterval(tick, 1000);
  setInterval(refresh, 15000);
})();

$backBtn.addEventListener('click', async () => {
  try {
    await chrome.runtime.sendMessage({ type: 'CLOSE_TAB' });
  } catch (e) {
    console.error('close tab failed', e);
    history.back();
  }
});

if (!isPermanent) {
  const $step1 = $('step1');
  const $step2 = $('step2');
  const $cancelBreak = $('cancelBreak');
  const $cancelBreak2 = $('cancelBreak2');
  const $continueBreak = $('continueBreak');
  const $confirmBreak = $('confirmBreak');
  const $confirmInput = $('confirmInput');
  const $streakLoss = $('streakLoss');
  const $youtubeBreakNote = $('youtubeBreakNote');

  function openModal() {
    $streakLoss.textContent = $streak.textContent;
    $step1.hidden = false;
    $step2.hidden = true;
    $confirmInput.value = '';
    $confirmBreak.disabled = true;
    if (site === 'youtube.com') {
      const yb = lastState?.youtubeBreaks;
      const usedToday = (yb && yb.date === todayKey()) ? yb.count : 0;
      const remaining = Math.max(0, YOUTUBE_BREAK_LIMIT - usedToday);
      $youtubeBreakNote.textContent = remaining <= 1
        ? `Este es tu último descanso de YouTube hoy (${usedToday}/${YOUTUBE_BREAK_LIMIT}). Después, YouTube quedará sin bloqueo el resto del día.`
        : `Descansos de YouTube usados hoy: ${usedToday}/${YOUTUBE_BREAK_LIMIT}.`;
      $youtubeBreakNote.hidden = false;
    } else {
      $youtubeBreakNote.hidden = true;
    }
    $breakModal.hidden = false;
  }

  function closeModal() { $breakModal.hidden = true; }

  $breakBtn.addEventListener('click', openModal);
  $cancelBreak.addEventListener('click', closeModal);
  $cancelBreak2.addEventListener('click', closeModal);

  $continueBreak.addEventListener('click', () => {
    $step1.hidden = true;
    $step2.hidden = false;
    $confirmInput.focus();
  });

  $confirmInput.addEventListener('input', () => {
    $confirmBreak.disabled = $confirmInput.value !== 'ROMPER';
  });

  $confirmBreak.addEventListener('click', async () => {
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'BREAK_BLOCK', domain: site });
      if (resp?.ok && fromUrl) {
        location.replace(fromUrl);
      } else {
        closeModal();
      }
    } catch (e) {
      console.error('break failed', e);
    }
  });
}
