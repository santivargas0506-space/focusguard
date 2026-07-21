export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function rolloverCounter(counter, today) {
  if (counter.todayDate === today) return false;
  if (counter.todayDate && counter.today > 0) {
    counter.history.push({ date: counter.todayDate, minutes: counter.today });
    if (counter.history.length > 30) counter.history = counter.history.slice(-30);
  }
  counter.today = 0;
  counter.todayDate = today;
  return true;
}

export async function rolloverIfNeeded() {
  try {
    const today = todayKey();
    const state = await chrome.storage.local.get(['streak', 'focusTime', 'youtubeTime']);
    const streak = state.streak || { current: 0, best: 0, lastUpdateDate: null, brokeToday: false };
    const focusTime = state.focusTime || { today: 0, todayDate: null, history: [] };
    const youtubeTime = state.youtubeTime || { today: 0, todayDate: null, history: [] };
    let changed = false;

    if (rolloverCounter(focusTime, today)) changed = true;
    if (rolloverCounter(youtubeTime, today)) changed = true;

    if (streak.lastUpdateDate !== today) {
      if (streak.lastUpdateDate) {
        if (!streak.brokeToday) {
          streak.current += 1;
          if (streak.current > streak.best) streak.best = streak.current;
        } else {
          streak.current = 0;
        }
      }
      streak.brokeToday = false;
      streak.lastUpdateDate = today;
      changed = true;
    }

    if (changed) await chrome.storage.local.set({ streak, focusTime, youtubeTime });
  } catch (e) {
    console.error('rolloverIfNeeded failed', e);
  }
}

export function getLast7Days(history, currentMinutes) {
  const result = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    if (i === 0) {
      result.push({ date: key, minutes: currentMinutes || 0 });
    } else {
      const entry = (history || []).find(h => h.date === key);
      result.push({ date: key, minutes: entry ? entry.minutes : 0 });
    }
  }
  return result;
}
