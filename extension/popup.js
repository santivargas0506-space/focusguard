import { getState, setState, resetAll } from './utils/storage.js';
import { getActiveSchedule, getNextScheduleStart } from './utils/scheduler.js';
import { getLast7Days, todayKey } from './utils/streak.js';
import { normalizeDomain } from './utils/domains.js';
import { PERMANENT_BLOCKED_SITES } from './utils/permanent.js';
import { extractVideoId, extractPlaylistId, DEFAULT_YOUTUBE_FOCUS } from './utils/youtube.js';

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DAY_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const PRESETS = {
  social: ['twitter.com', 'x.com', 'reddit.com'],
  video: ['youtube.com', 'netflix.com', 'twitch.tv'],
  news: ['cnn.com', 'elpais.com', 'bbc.com']
};

let editingScheduleId = null;

const $ = (id) => document.getElementById(id);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { t.hidden = true; }, 1800);
}

function activateTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === name));
}

document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => activateTab(t.dataset.tab)));

async function refresh() {
  const state = await getState();
  renderStatus(state);
  renderFocusBoard(state);
  renderSchedules(state);
  renderSites(state);
  renderSettings(state);
}

function renderStatus(state) {
  const active = getActiveSchedule(state.schedules || []);
  const card = $('statusCard');
  card.classList.toggle('active', !!active);
  $('statusLabel').textContent = active ? 'ACTIVO' : 'INACTIVO';
  const meta = $('statusMeta');
  if (active) {
    meta.textContent = `Termina a las ${active.endTime} · ${active.name}`;
  } else {
    const next = getNextScheduleStart(state.schedules || []);
    if (next) {
      const d = next.time;
      const now = new Date();
      const sameDay = d.toDateString() === now.toDateString();
      const tom = new Date(now); tom.setDate(tom.getDate() + 1);
      const isTom = d.toDateString() === tom.toDateString();
      const label = sameDay ? 'hoy' : isTom ? 'mañana' : DAY_NAMES[d.getDay()];
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      meta.textContent = `Próximo: ${label} a las ${hh}:${mm}`;
    } else {
      meta.textContent = 'Sin bloques programados';
    }
  }
  $('kpiStreak').textContent = state.streak?.current ?? 0;
  $('kpiBest').textContent = state.streak?.best ?? 0;
  $('kpiMinutes').textContent = state.focusTime?.today ?? 0;
  $('permCount').textContent = (state.permanentBlockedSites || PERMANENT_BLOCKED_SITES).length;
  renderBarChart('chart', getLast7Days(state.focusTime?.history || [], state.focusTime?.today || 0));
}

function renderBarChart(elId, data) {
  const chart = $(elId);
  chart.innerHTML = '';
  const max = Math.max(1, ...data.map(d => d.minutes));
  data.forEach((d, i) => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = `${Math.max(4, (d.minutes / max) * 100)}%`;
    if (i === data.length - 1) bar.dataset.today = '1';
    bar.title = `${d.date}: ${d.minutes} min`;
    chart.appendChild(bar);
  });
}

function renderFocusBoard(state) {
  $('kpiYoutubeMinutes').textContent = state.youtubeTime?.today ?? 0;
  renderBarChart('chartYoutube', getLast7Days(state.youtubeTime?.history || [], state.youtubeTime?.today || 0));

  const yb = state.youtubeBreaks;
  const isToday = yb && yb.date === todayKey();
  const breaksToday = isToday ? yb.count : 0;
  const exhausted = isToday ? !!yb.exhausted : false;
  $('kpiYoutubeBreaks').textContent = breaksToday;
  $('youtubeBreaksNote').textContent = exhausted
    ? 'YouTube sin bloqueo el resto del día'
    : 'Romper bloqueo en YouTube';

  const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
  $('setYoutubeFocus').checked = !!yt.enabled;
  renderYoutubeExempt(yt);
}

function renderYoutubeExempt(yt) {
  const list = $('youtubeExemptList');
  list.innerHTML = '';
  (yt.videos || []).forEach(v => {
    const li = document.createElement('li');
    li.className = 'list-item';
    li.innerHTML = `
      <div class="grow">
        <a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" class="name">${escapeHtml(v.title || v.id)}</a>
        <div class="meta">Video</div>
      </div>
      <button class="x" data-rm-video="${v.id}" title="Eliminar">×</button>
    `;
    list.appendChild(li);
  });
  (yt.playlists || []).forEach(p => {
    const li = document.createElement('li');
    li.className = 'list-item';
    li.innerHTML = `
      <div class="grow">
        <a href="https://www.youtube.com/playlist?list=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" class="name">${escapeHtml(p.title || p.id)}</a>
        <div class="meta">Playlist</div>
      </div>
      <button class="x" data-rm-playlist="${p.id}" title="Eliminar">×</button>
    `;
    list.appendChild(li);
  });
  list.querySelectorAll('[data-rm-video]').forEach(el =>
    el.addEventListener('click', () => removeYoutubeExempt('videos', el.dataset.rmVideo))
  );
  list.querySelectorAll('[data-rm-playlist]').forEach(el =>
    el.addEventListener('click', () => removeYoutubeExempt('playlists', el.dataset.rmPlaylist))
  );
}

async function removeYoutubeExempt(kind, id) {
  const state = await getState();
  const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
  const updated = { ...yt, [kind]: (yt[kind] || []).filter(item => item.id !== id) };
  await setState({ youtubeFocus: updated });
  await notifyBg();
  toast('Eliminado');
  refresh();
}

function renderSchedules(state) {
  const list = $('scheduleList');
  list.innerHTML = '';
  (state.schedules || []).forEach(s => {
    const li = document.createElement('li');
    li.className = 'list-item';
    const daysLabel = s.days.map(d => DAY_SHORT[d]).join(' ');
    li.innerHTML = `
      <div class="grow">
        <div class="name">${escapeHtml(s.name)}</div>
        <div class="meta">${s.startTime}–${s.endTime} · ${daysLabel}</div>
      </div>
      <label class="toggle" style="border:none;padding:0;">
        <input type="checkbox" ${s.enabled ? 'checked' : ''} data-toggle="${s.id}" />
      </label>
      <button class="edit-btn" data-edit="${s.id}" title="Editar">✎</button>
      <button class="x" data-del="${s.id}" title="Eliminar">×</button>
    `;
    list.appendChild(li);
  });
  list.querySelectorAll('[data-toggle]').forEach(el =>
    el.addEventListener('change', () => toggleSchedule(el.dataset.toggle, el.checked))
  );
  list.querySelectorAll('[data-edit]').forEach(el =>
    el.addEventListener('click', () => openScheduleModal(el.dataset.edit))
  );
  list.querySelectorAll('[data-del]').forEach(el =>
    el.addEventListener('click', () => deleteSchedule(el.dataset.del))
  );
}

function renderSites(state) {
  const pl = $('permanentList');
  pl.innerHTML = '';
  (state.permanentBlockedSites || PERMANENT_BLOCKED_SITES).forEach(d => {
    const li = document.createElement('li');
    li.className = 'list-item permanent';
    li.innerHTML = `
      <img class="favicon" src="https://www.google.com/s2/favicons?domain=${d}&sz=32" alt="" />
      <div class="grow"><div class="name">${escapeHtml(d)}</div></div>
      <span class="badge">🔒 PERMANENTE</span>
    `;
    pl.appendChild(li);
  });
  const sl = $('siteList');
  sl.innerHTML = '';
  (state.blockedSites || []).forEach(d => {
    const li = document.createElement('li');
    li.className = 'list-item';
    li.innerHTML = `
      <img class="favicon" src="https://www.google.com/s2/favicons?domain=${d}&sz=32" alt="" />
      <div class="grow"><div class="name">${escapeHtml(d)}</div></div>
      <button class="x" data-rm="${d}" title="Eliminar">×</button>
    `;
    sl.appendChild(li);
  });
  sl.querySelectorAll('[data-rm]').forEach(el =>
    el.addEventListener('click', () => removeSite(el.dataset.rm))
  );
}

function renderSettings(state) {
  $('setMessages').checked = !!state.settings?.motivationalMessagesEnabled;
  $('setSound').checked = !!state.settings?.soundEnabled;
  const perm = $('permInfoList');
  perm.innerHTML = '';
  (state.permanentBlockedSites || PERMANENT_BLOCKED_SITES).forEach(d => {
    const li = document.createElement('li');
    li.textContent = '🔒 ' + d;
    perm.appendChild(li);
  });
}

async function notifyBg() {
  try { await chrome.runtime.sendMessage({ type: 'REFRESH_RULES' }); }
  catch (e) { console.error('notifyBg failed', e); }
}

async function toggleSchedule(id, enabled) {
  const state = await getState();
  const schedules = (state.schedules || []).map(s => s.id === id ? { ...s, enabled } : s);
  await setState({ schedules });
  await notifyBg();
  toast('Guardado');
  refresh();
}

async function deleteSchedule(id) {
  if (!confirm('¿Eliminar este bloque?')) return;
  const state = await getState();
  const schedules = (state.schedules || []).filter(s => s.id !== id);
  await setState({ schedules });
  await notifyBg();
  toast('Bloque eliminado');
  refresh();
}

function fillScheduleForm(s) {
  $('schedName').value = s.name || '';
  $('schedStart').value = s.startTime || '09:00';
  $('schedEnd').value = s.endTime || '14:00';
  document.querySelectorAll('#schedDays button').forEach(b => {
    b.classList.toggle('on', (s.days || []).includes(Number(b.dataset.day)));
  });
}

async function openScheduleModal(id) {
  editingScheduleId = id || null;
  const modal = $('scheduleModal');
  modal.hidden = false;
  document.body.classList.add('modal-open');
  if (id) {
    const state = await getState();
    const s = (state.schedules || []).find(x => x.id === id);
    if (s) fillScheduleForm(s);
    $('scheduleModalTitle').textContent = 'Editar bloque';
  } else {
    fillScheduleForm({ name: '', startTime: '09:00', endTime: '14:00', days: [1, 2, 3, 4, 5] });
    $('scheduleModalTitle').textContent = 'Nuevo bloque';
  }
}

function closeScheduleModal() {
  $('scheduleModal').hidden = true;
  document.body.classList.remove('modal-open');
  editingScheduleId = null;
}

document.querySelectorAll('#schedDays button').forEach(b =>
  b.addEventListener('click', () => b.classList.toggle('on'))
);

document.querySelectorAll('.day-presets button').forEach(b => {
  b.addEventListener('click', () => {
    const map = { lv: [1, 2, 3, 4, 5], sd: [0, 6], all: [0, 1, 2, 3, 4, 5, 6] };
    const target = map[b.dataset.preset] || [];
    document.querySelectorAll('#schedDays button').forEach(db => {
      db.classList.toggle('on', target.includes(Number(db.dataset.day)));
    });
  });
});

$('addSchedule').addEventListener('click', () => openScheduleModal(null));
$('cancelSchedule').addEventListener('click', closeScheduleModal);

$('saveSchedule').addEventListener('click', async () => {
  const name = $('schedName').value.trim() || 'Bloque';
  const startTime = $('schedStart').value;
  const endTime = $('schedEnd').value;
  const days = Array.from(document.querySelectorAll('#schedDays button.on')).map(b => Number(b.dataset.day));
  if (!startTime || !endTime) { toast('Faltan horas'); return; }
  if (endTime <= startTime) { toast('Fin debe ser mayor a inicio'); return; }
  if (days.length === 0) { toast('Elige al menos un día'); return; }
  const state = await getState();
  let schedules = state.schedules || [];
  if (editingScheduleId) {
    schedules = schedules.map(s => s.id === editingScheduleId ? { ...s, name, startTime, endTime, days } : s);
  } else {
    const id = 'sched-' + Math.random().toString(36).slice(2, 8);
    schedules = [...schedules, { id, name, days, startTime, endTime, enabled: true }];
  }
  await setState({ schedules });
  await notifyBg();
  toast('Guardado');
  closeScheduleModal();
  refresh();
});

$('addSiteForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('siteInput').value;
  const d = normalizeDomain(raw);
  if (!d) { toast('Dominio inválido'); return; }
  if (PERMANENT_BLOCKED_SITES.includes(d)) {
    toast('Ya está en bloqueo permanente');
    $('siteInput').value = '';
    return;
  }
  const state = await getState();
  const list = state.blockedSites || [];
  if (list.includes(d)) { toast('Ya está en la lista'); return; }
  await setState({ blockedSites: [...list, d] });
  await notifyBg();
  $('siteInput').value = '';
  toast('Añadido');
  refresh();
});

async function removeSite(d) {
  const state = await getState();
  await setState({ blockedSites: (state.blockedSites || []).filter(x => x !== d) });
  await notifyBg();
  toast('Eliminado');
  refresh();
}

document.querySelectorAll('.chip').forEach(c =>
  c.addEventListener('click', async () => {
    const sites = (PRESETS[c.dataset.preset] || []).filter(s => !PERMANENT_BLOCKED_SITES.includes(s));
    const state = await getState();
    const merged = Array.from(new Set([...(state.blockedSites || []), ...sites]));
    await setState({ blockedSites: merged });
    await notifyBg();
    toast('Preset aplicado');
    refresh();
  })
);

$('setYoutubeFocus').addEventListener('change', async () => {
  const state = await getState();
  const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
  await setState({ youtubeFocus: { ...yt, enabled: $('setYoutubeFocus').checked } });
  await notifyBg();
  toast('Guardado');
  refresh();
});

$('addYoutubeExemptForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('youtubeExemptInput').value;
  const videoId = extractVideoId(raw);
  const playlistId = !videoId ? extractPlaylistId(raw) : null;
  if (!videoId && !playlistId) { toast('Link de video o playlist inválido'); return; }
  const state = await getState();
  const yt = state.youtubeFocus || DEFAULT_YOUTUBE_FOCUS;
  if (videoId) {
    if ((yt.videos || []).some(v => v.id === videoId)) { toast('Ya está en la lista'); return; }
    await setState({ youtubeFocus: { ...yt, videos: [...(yt.videos || []), { id: videoId, title: videoId }] } });
  } else {
    if ((yt.playlists || []).some(p => p.id === playlistId)) { toast('Ya está en la lista'); return; }
    await setState({ youtubeFocus: { ...yt, playlists: [...(yt.playlists || []), { id: playlistId, title: playlistId }] } });
  }
  await notifyBg();
  $('youtubeExemptInput').value = '';
  toast('Eximido');
  refresh();
});

$('setMessages').addEventListener('change', async () => {
  const state = await getState();
  await setState({ settings: { ...(state.settings || {}), motivationalMessagesEnabled: $('setMessages').checked } });
  toast('Guardado');
});

$('setSound').addEventListener('change', async () => {
  const state = await getState();
  await setState({ settings: { ...(state.settings || {}), soundEnabled: $('setSound').checked } });
  toast('Guardado');
});

$('exportBtn').addEventListener('click', async () => {
  try {
    const state = await getState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'focusguard-backup.json'; a.click();
    URL.revokeObjectURL(url);
    toast('Exportado');
  } catch (e) {
    console.error('export failed', e);
    toast('Error al exportar');
  }
});

$('importBtn').addEventListener('click', () => $('importFile').click());

$('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    delete data.permanentBlockedSites;
    await chrome.storage.local.set(data);
    await chrome.storage.local.set({ permanentBlockedSites: PERMANENT_BLOCKED_SITES });
    await notifyBg();
    toast('Importado');
    refresh();
  } catch (err) {
    console.error('import failed', err);
    toast('Archivo inválido');
  }
});

$('resetStreak').addEventListener('click', async () => {
  if (!confirm('¿Resetear la racha actual?')) return;
  const state = await getState();
  const streak = { ...(state.streak || {}), current: 0, brokeToday: false };
  await setState({ streak });
  toast('Racha reseteada');
  refresh();
});

$('resetAll').addEventListener('click', async () => {
  if (!confirm('¿Restablecer TODO?\n(Los bloqueos permanentes se mantienen.)')) return;
  try {
    await resetAll();
    await notifyBg();
    toast('Restablecido');
    refresh();
  } catch (e) {
    console.error('reset failed', e);
  }
});

refresh();
setInterval(refresh, 5000);
