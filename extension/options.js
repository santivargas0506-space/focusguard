import { getState } from './utils/storage.js';
import { PERMANENT_BLOCKED_SITES } from './utils/permanent.js';

async function render() {
  try {
    const state = await getState();
    document.getElementById('streak').textContent = state.streak?.current ?? 0;
    document.getElementById('best').textContent = state.streak?.best ?? 0;
    document.getElementById('today').textContent = state.focusTime?.today ?? 0;
    document.getElementById('prevented').textContent = state.stats?.totalBlocksPrevented ?? 0;
    document.getElementById('breaks').textContent = state.stats?.totalBreaks ?? 0;
    const ul = document.getElementById('permList');
    ul.innerHTML = '';
    (state.permanentBlockedSites || PERMANENT_BLOCKED_SITES).forEach(d => {
      const li = document.createElement('li');
      li.textContent = '🔒  ' + d;
      ul.appendChild(li);
    });
  } catch (e) {
    console.error('options render failed', e);
  }
}

render();
setInterval(render, 5000);
