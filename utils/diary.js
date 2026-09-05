// Diary core: storage-only (safe for app pages AND widgets).
// Sensor-dependent logging stays in the app page.
import { LocalStorage } from "@zos/storage";

const store = new LocalStorage();
const KEY = "scoresLog";
const CUTOFF_KEY = "wakeCutoff";
const BED_CUTOFF_KEY = "bedCutoff";
const SLEEP_TARGET_KEY = "sleepTarget";
const MAX_DAYS = 7; // UI window
const STORED_DAYS = 30; //retained history (backfill + sparse days)

export const DEFAULT_CUTOFF = 390; // 06:30 in minutes from 0:00
export const DEFAULT_BED_CUTOFF = 1380; // 23:00 in minutes from 0:00
export const DEFAULT_SLEEP_TARGET = 450; // 7h30 in minutes
export const GYM_MIN_SECONDS = 600; // 10 min
export const PAI_TARGET = 100; // rolling 7-day PAI guidance
export const STEPS_FALLBACK = 8000;
export const STAND_FALLBACK = 12; // hours
export const BED_START = 1080; // 18:00, guards post-midnight starts

export function getCutoff() {
  const v = parseInt(store.getItem(CUTOFF_KEY, String(DEFAULT_CUTOFF)), 10);
  return Number.isFinite(v) && v >= 0 && v < 1440 ? v : DEFAULT_CUTOFF;
}

export function setCutoff(minutes) {
  if (Number.isFinite(minutes) && minutes >= 0 && minutes < 1440) {
    store.setItem(CUTOFF_KEY, String(minutes));
  }
}

export function getBedCutoff() {
  const v = parseInt(store.getItem(BED_CUTOFF_KEY, String(DEFAULT_BED_CUTOFF)), 10);
  return Number.isFinite(v) && v >= 0 && v < 1440 ? v : DEFAULT_BED_CUTOFF;
}

export function setBedCutoff(minutes) {
  if (Number.isFinite(minutes) && minutes >= 0 && minutes < 1440) {
    store.setItem(BED_CUTOFF_KEY, String(minutes));
  }
}

export function getSleepTarget() {
  const v = parseInt(
    store.getItem(SLEEP_TARGET_KEY, String(DEFAULT_SLEEP_TARGET)),
    10
  );
  return Number.isFinite(v) && v >= 0 && v < 1440 ? v : DEFAULT_SLEEP_TARGET;
}

export function setSleepTarget(minutes) {
  if (Number.isFinite(minutes) && minutes >= 0 && minutes < 1440) {
    store.setItem(SLEEP_TARGET_KEY, String(minutes));
  }
}

export function formatCutoff(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h + ":" + (m < 10 ? "0" + m : m);
}

function loadLog() {
  try {
    const log = JSON.parse(store.getItem(KEY, "[]") || "[]");
    return Array.isArray(log) ? log : [];
  } catch (e) {
    return [];
  }
}

function saveLog(log) {
  const trimmed = log.slice(-STORED_DAYS);
  store.setItem(KEY, JSON.stringify(trimmed));
  return trimmed;
}

function toMs(t) {
  return t > 1e12 ? t : t * 1000;
}

// history: Workout.getHistory() -> [{startTime, duration}].
export function trainedToday(history, dayStartMs, nowMs) {
  if (!Array.isArray(history)) return false;
  return history.some((h) => {
    if (!h || !(h.duration >= GYM_MIN_SECONDS)) return false;
    const start = toMs(h.startTime || 0);
    return start >= dayStartMs && start <= nowMs;
  });
}

// entry: {d, wake: endTime minutes (0 = no data), gym: true/false}.
// An empty re-read never wipes already-logged data: today's live read
// is authoritative only when it actually contains data.
export function logDay(entry) {
  const log = loadLog();
  const existing = log.find((e) => e.d === entry.d);
  if (existing) {
    if (entry.wake > 0) existing.wake = entry.wake;
    if (entry.onset > 0) existing.onset = entry.onset;
    if (entry.totalTime > 0) existing.totalTime = entry.totalTime;
    if (entry.gym === true) existing.gym = true;
    if ((entry.move || 0) > (existing.move || 0)) existing.move = entry.move;
  } else log.push({ d: entry.d, wake: entry.wake || 0, onset: entry.onset || 0, totalTime: entry.totalTime || 0, gym: entry.gym === true, move: entry.move || 0 });
  return saveLog(log);
}

// Backfill gym days from the watch's full workout history
// (goes back as far as the firmware retains, beyond our 7-day UI).
export function backfillGym(history, nowMs) {
  if (!Array.isArray(history)) return;
  const log = loadLog();
  let changed = false;
  history.forEach((h) => {
    if (!h || !(h.duration >= GYM_MIN_SECONDS)) return;
    const start = toMs(h.startTime || 0);
    if (!(start > 0) || start > nowMs) return;
    const t = new Date(start);
    const key = t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
    const existing = log.find((e) => e.d === key);
    if (existing) {
      if (existing.gym !== true) {
        existing.gym = true;
        changed = true;
      }
    } else {
      log.push({ d: key, wake: 0, gym: true });
      changed = true;
    }
  });
  if (changed) saveLog(log);
}

export function sleepScore(cutoff) {
  return loadLog()
    .slice(-MAX_DAYS)
    .filter((e) => e.wake > 0 && e.wake <= cutoff).length;
}

export function gymScore() {
  return loadLog()
    .slice(-MAX_DAYS)
    .filter((e) => e.gym === true).length;
}

// Fixed last-N-calendar-days window (oldest first). Days without a
// log entry come back as empty shells.
export function getLastDays(time, n) {
  const log = loadLog();
  const days = [];
  const base = new Date(
    time.getFullYear(),
    time.getMonth() - 1,
    time.getDate()
  ).getTime();
  for (let i = n - 1; i >= 0; i -= 1) {
    const t = new Date(base - i * 86400000);
    const key = t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
    const found = log.find((e) => e.d === key);
    days.push(found ? { ...found } : { d: key, wake: 0, gym: false });
  }
  return days;
}

export function getLast7Days(time) {
  return getLastDays(time, 7);
}

export function todayKey(time) {
  return time.getFullYear() + "-" + time.getMonth() + "-" + time.getDate();
}

// Today's diary entry, if the app has logged anything today.
export function todayEntry(key) {
  return loadLog().find((e) => e.d === key) || null;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function weekdayOf(dateKey) {
  const parts = String(dateKey).split("-").map(Number);
  return WEEKDAYS[new Date(parts[0], parts[1] - 1, parts[2]).getDay()];
}

export function isSleepHit(entry, cutoff) {
  return entry.wake > 0 && entry.wake <= cutoff;
}

// Total sleep at/above the configured target (minutes).
export function isSleepTimeHit(entry, target) {
  return (entry.totalTime || 0) >= target;
}

// In bed on time: onset between 18:00 and the configured cutoff. The
// lower bound keeps post-midnight starts (small minute values) from
// counting as hits.
export function isBedHit(entry, cutoff) {
  return entry.onset >= BED_START && entry.onset <= cutoff;
}

// Signed streak: +N for N consecutive hits, -N for N consecutive misses.
// Today with no data yet counts as pending: the streak anchors on
// yesterday instead of resetting. Missing (never-logged) days stop
// the run. Returns 0 when there is nothing to judge yet.
export function signedStreak({ today, isHit, hasData }) {
  const log = loadLog();
  const byDate = {};
  log.forEach((e) => {
    byDate[e.d] = e;
  });
  const keyAt = (offset) => {
    const t = new Date(today.y, today.m - 1, today.d - offset);
    return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
  };
  const shell = (offset) => ({ d: keyAt(offset) });
  const t0 = byDate[keyAt(0)];
  const start = t0 && hasData(t0) ? 0 : 1;
  const anchor = byDate[keyAt(start)] || shell(start);
  if (!hasData(anchor)) return 0;
  if (isHit(anchor)) {
    let n = 0;
    for (let off = start; off < 366; off += 1) {
      const e = byDate[keyAt(off)] || shell(off);
      if (!hasData(e) || !isHit(e)) break;
      n += 1;
    }
    return n;
  }
  let n = 0;
  for (let off = start; off < 366; off += 1) {
    const e = byDate[keyAt(off)] || shell(off);
    if (!hasData(e) || isHit(e)) break;
    n -= 1;
  }
  return n;
}

// Consecutive-hit streak. Days the app was never opened break the streak
// (open daily). If today has no data yet it counts as pending: the streak
// anchors on yesterday instead of resetting to zero.
export function streakOf({ today, isHit, hasData }) {
  const s = signedStreak({ today, isHit, hasData });
  return s > 0 ? s : 0;
}

// 7-day average of +1 (hit) / -1 (miss). Missing past days count as
// misses (open daily); today with no data yet is neutral so the average
// never dips intraday. Range -1..+1.
export function weekAvg({ today, isHit, hasData }) {
  const log = loadLog();
  const byDate = {};
  log.forEach((e) => {
    byDate[e.d] = e;
  });
  const keyAt = (offset) => {
    const t = new Date(today.y, today.m - 1, today.d - offset);
    return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
  };
  let sum = 0;
  for (let off = 0; off < 7; off += 1) {
    const e = byDate[keyAt(off)] || { d: keyAt(off) };
    if (isHit(e)) sum += 1;
    else if (off === 0 && !hasData(e)) sum += 0;
    else sum -= 1;
  }
  return sum / 7;
}

function dateOf(key) {
  const p = String(key).split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]).getTime();
}

export function paiSlope() {
  const pts = loadLog()
    .filter((e) => (e.pai || 0) > 0)
    .slice(-7)
    .sort((a, b) => dateOf(a.d) - dateOf(b.d));
  const n = pts.length;
  if (n < 3) return 0;
  let sx = 0;
  let sy = 0;
  let sxy = 0;
  let sx2 = 0;
  for (let i = 0; i < n; i += 1) {
    sx += i;
    sy += pts[i].pai;
    sxy += i * pts[i].pai;
    sx2 += i * i;
  }
  const den = n * sx2 - sx * sx;
  return den === 0 ? 0 : (n * sxy - sx * sy) / den;
}

// Sparkline data for POLYLINE widgets. Sleep/gym: +1/-1 per day over the
// last n calendar days (missing past days count as misses, pending today
// is neutral). PAI: logged rolling totals (needs >= 3 points).
// Returns {values (oldest -> newest), up: last - first}.
export function sparkHits({ today, isHit, n }) {
  const days = n || 10;
  const log = loadLog();
  const byDate = {};
  log.forEach((e) => {
    byDate[e.d] = e;
  });
  const keyAt = (offset) => {
    const t = new Date(today.y, today.m - 1, today.d - offset);
    return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
  };
  const values = [];
  for (let off = days - 1; off >= 0; off -= 1) {
    const e = byDate[keyAt(off)];
    if (e && isHit(e)) values.push(1);
    else if (off === 0) values.push(0);
    else values.push(-1);
  }
  return { values, up: values[values.length - 1] - values[0] };
}

export function sparkPai() {
  const pts = loadLog()
    .filter((e) => (e.pai || 0) > 0)
    .slice(-10)
    .sort((a, b) => dateOf(a.d) - dateOf(b.d))
    .map((e) => e.pai);
  if (pts.length < 3) return { values: [], up: 0 };
  return { values: pts, up: pts[pts.length - 1] - pts[0] };
}

// Move %: mean of steps% and stand% vs goals, each capped at 100.
export function moveDaily(steps, stepsGoal, stand, standGoal) {
  const sp =
    stepsGoal > 0 ? Math.min(100, (steps / stepsGoal) * 100) : 0;
  const tp = standGoal > 0 ? Math.min(100, (stand / standGoal) * 100) : 0;
  return Math.round((sp + tp) / 2);
}

// Consecutive run of daily move scores at/above the 7-day mean
// (positive) or below it (negative). Anchors on the latest day with
// data; missing days break the run. Returns 0 when there is nothing to
// judge yet.
export function moveStreak(vals, mean) {
  const arr = vals.slice().reverse();
  let i = 0;
  while (i < arr.length && arr[i] === null) i += 1;
  if (i >= arr.length) return 0;
  const up = arr[i] >= mean;
  let n = 1;
  while (i < arr.length - 1) {
    const v = arr[i + 1];
    if (v === null) break;
    if (up ? v >= mean : v < mean) n += 1;
    else break;
    i += 1;
  }
  return up ? n : -n;
}

// Last-7-days move values (oldest first, null when missing) + a mean
// baseline over up to 30 stored days (falls back to 50 when no data).
export function moveWeek(time) {
  const log = loadLog();
  const byDate = {};
  log.forEach((e) => {
    byDate[e.d] = e;
  });
  const base = new Date(
    time.getFullYear(),
    time.getMonth() - 1,
    time.getDate()
  ).getTime();
  const vals = [];
  for (let i = 6; i >= 0; i -= 1) {
    const t = new Date(base - i * 86400000);
    const e =
      byDate[t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate()];
    vals.push(e && typeof e.move === "number" ? e.move : null);
  }
  const present30 = [];
  for (let i = 0; i < STORED_DAYS; i += 1) {
    const t = new Date(base - i * 86400000);
    const e =
      byDate[t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate()];
    if (e && typeof e.move === "number") present30.push(e.move);
  }
  return {
    vals,
    mean: present30.length
      ? Math.round(present30.reduce((a, b) => a + b, 0) / present30.length)
      : 50,
  };
}

// Consecutive rise/fall transitions over daily PAI values
// (oldest -> newest): +N for N consecutive increases (equals count as
// rises), -N for N consecutive decreases, 0 with fewer than 2 values.
export function paiTrend(vals) {
  if (!vals || vals.length < 2) return 0;
  const up = vals[vals.length - 1] >= vals[vals.length - 2];
  let n = 0;
  for (let i = vals.length - 1; i > 0; i -= 1) {
    if (up ? vals[i] >= vals[i - 1] : vals[i] < vals[i - 1]) n += 1;
    else break;
  }
  return up ? n : -n;
}

// Median of consecutive day-over-day differences (oldest -> newest):
// robust to outlier days, unlike the endpoint-sensitive average.
export function paiMedDiff(vals) {
  if (!vals || vals.length < 2) return 0;
  const diffs = [];
  for (let i = 1; i < vals.length; i += 1) diffs.push(vals[i] - vals[i - 1]);
  diffs.sort((a, b) => a - b);
  const mid = Math.floor(diffs.length / 2);
  return diffs.length % 2
    ? diffs[mid]
    : (diffs[mid - 1] + diffs[mid]) / 2;
}

// Rest day: Saturdays always count.
export function isSaturday(dateKey) {
  const parts = String(dateKey).split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay() === 6;
}

export function isGymHit(entry) {
  return entry.gym === true || isSaturday(entry.d);
}

// Rolling 7-day PAI at/above target counts.
export function isPaiHit(entry) {
  return (entry.pai || 0) >= PAI_TARGET;
}
