export function isInBlock(schedule, date = new Date()) {
  if (!schedule.enabled) return false;
  const day = date.getDay();
  if (!schedule.days.includes(day)) return false;
  const [sh, sm] = schedule.startTime.split(':').map(Number);
  const [eh, em] = schedule.endTime.split(':').map(Number);
  const now = date.getHours() * 60 + date.getMinutes();
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  return now >= start && now < end;
}

export function getActiveSchedule(schedules, date = new Date()) {
  return (schedules || []).find(s => isInBlock(s, date)) || null;
}

export function getNextTransition(schedules, date = new Date()) {
  let minDelta = Infinity;
  for (const s of schedules || []) {
    if (!s.enabled) continue;
    for (let off = 0; off < 8; off++) {
      const cand = new Date(date);
      cand.setDate(cand.getDate() + off);
      if (!s.days.includes(cand.getDay())) continue;
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      const start = new Date(cand); start.setHours(sh, sm, 0, 0);
      const end = new Date(cand); end.setHours(eh, em, 0, 0);
      const dStart = start - date;
      const dEnd = end - date;
      if (dStart > 0 && dStart < minDelta) minDelta = dStart;
      if (dEnd > 0 && dEnd < minDelta) minDelta = dEnd;
    }
  }
  return minDelta === Infinity ? null : minDelta;
}

export function getNextScheduleStart(schedules, date = new Date()) {
  let next = null;
  for (const s of schedules || []) {
    if (!s.enabled) continue;
    for (let off = 0; off < 8; off++) {
      const cand = new Date(date);
      cand.setDate(cand.getDate() + off);
      if (!s.days.includes(cand.getDay())) continue;
      const [sh, sm] = s.startTime.split(':').map(Number);
      const start = new Date(cand); start.setHours(sh, sm, 0, 0);
      if (start <= date) continue;
      if (!next || start < next.time) next = { time: start, schedule: s };
    }
  }
  return next;
}
