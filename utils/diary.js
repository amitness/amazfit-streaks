// Diary core: storage-only (safe for app pages AND widgets).
// Sensor-dependent logging stays in the app page.
import { LocalStorage } from "@zos/storage";
import {
  BED_CUTOFF_KEY,
  CUTOFF_FIELDS,
  DEFAULT_BED_CUTOFF,
  DEFAULT_SLEEP_TARGET,
  SLEEP_TARGET_KEY,
  WAKE_CUTOFF_KEY,
  defaultWakeCutoff,
  parseMinutes,
} from "./defaults.js";

const store = new LocalStorage();
const KEY = "scoresLog";
const MOVE_BASELINE_DAYS = 30; // window for the move mean, not a retention limit

export const GYM_MIN_SECONDS = 600; // 10 min
export const STEPS_FALLBACK = 8000;
export const STAND_FALLBACK = 12; // hours
export const BED_START = 1080; // 18:00, guards post-midnight starts
export const NAP_FAIL_WINDOW = 180; // 3h after wake cutoff

function readCutoff(key, fallback) {
  const minutes = parseMinutes(store.getItem(key, ""));
  return minutes === null ? fallback : minutes;
}

function writeCutoff(key, minutes) {
  if (parseMinutes(minutes) !== null) store.setItem(key, String(minutes));
}

export function getCutoff() {
  return readCutoff(WAKE_CUTOFF_KEY, defaultWakeCutoff());
}

export function setCutoff(minutes) {
  writeCutoff(WAKE_CUTOFF_KEY, minutes);
}

export function getBedCutoff() {
  return readCutoff(BED_CUTOFF_KEY, DEFAULT_BED_CUTOFF);
}

export function setBedCutoff(minutes) {
  writeCutoff(BED_CUTOFF_KEY, minutes);
}

export function getSleepTarget() {
  return readCutoff(SLEEP_TARGET_KEY, DEFAULT_SLEEP_TARGET);
}

export function setSleepTarget(minutes) {
  writeCutoff(SLEEP_TARGET_KEY, minutes);
}

// Apply a settings payload from app-side: {cutoff, bedCutoff, sleepTarget}.
// A null cutoff means the phone has no wake override, so the seasonal default
// applies again. Missing fields are left unchanged. Returns true when at least
// one value changed.
export function setCutoffs(cutoffs) {
  if (!cutoffs) return false;
  let changed = false;
  if (cutoffs.cutoff === null) {
    store.removeItem(WAKE_CUTOFF_KEY);
    changed = true;
  } else if (typeof cutoffs.cutoff === "number") {
    setCutoff(cutoffs.cutoff);
    changed = true;
  }
  if (typeof cutoffs.bedCutoff === "number") {
    setBedCutoff(cutoffs.bedCutoff);
    changed = true;
  }
  if (typeof cutoffs.sleepTarget === "number") {
    setSleepTarget(cutoffs.sleepTarget);
    changed = true;
  }
  return changed;
}

// Drop every stored cutoff so the defaults apply again. The wake default is
// seasonal, so clearing is the only way back to it after a manual change.
export function resetCutoffs() {
  CUTOFF_FIELDS.forEach(({ storageKey }) => store.removeItem(storageKey));
}

// Parsed once and reused: the log is read ~11 times per redraw, and the
// JSON grows without bound. saveLog is the only writer, so it refreshes this.
let cachedLog = null;

function loadLog() {
  if (cachedLog) return cachedLog;
  try {
    const parsed = JSON.parse(store.getItem(KEY, "[]") || "[]");
    cachedLog = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    cachedLog = [];
  }
  return cachedLog;
}

// Keep the whole history: streaks are unbounded. Dedupe by date and store in
// date order, so appending a backfilled past day never evicts a recent one.
function saveLog(log) {
  const byDate = {};
  log.forEach((e) => {
    if (e && e.d) byDate[e.d] = e;
  });
  const sorted = Object.keys(byDate)
    .sort((a, b) => dayNumber(a) - dayNumber(b))
    .map((d) => byDate[d]);
  cachedLog = sorted;
  store.setItem(KEY, JSON.stringify(sorted));
  return sorted;
}

// "Y-M-D" keys are unpadded, so compare them as numbers, not strings.
function dayNumber(key) {
  const parts = String(key).split("-").map(Number);
  return parts[0] * 10000 + parts[1] * 100 + parts[2];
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
    if (entry.napStart > 0) existing.napStart = entry.napStart;
    if (entry.napStop > 0) existing.napStop = entry.napStop;
    if (entry.gym === true) existing.gym = true;
    if ((entry.move || 0) > (existing.move || 0)) existing.move = entry.move;
  } else {
    log.push({
      d: entry.d,
      wake: entry.wake || 0,
      onset: entry.onset || 0,
      totalTime: entry.totalTime || 0,
      napStart: entry.napStart || 0,
      napStop: entry.napStop || 0,
      gym: entry.gym === true,
      move: entry.move || 0,
    });
  }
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
    const key = dateKey(t);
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

// "Y-M-D" key for a JS Date (its getMonth() is 0-indexed).
function dateKey(t) {
  return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate();
}

// "Y-M-D" key for the Zepp Time sensor (its getMonth() is 1-indexed).
export function todayKey(time) {
  return time.getFullYear() + "-" + time.getMonth() + "-" + time.getDate();
}

// {y, m, d} with 1-indexed m (from a JS Date) — the shape
// signedStreak/weekAvg/keyAt expect.
export function todayObject(t) {
  return {
    y: t.getFullYear(),
    m: t.getMonth() + 1,
    d: t.getDate(),
  };
}

function byDateMap(log) {
  const byDate = {};
  log.forEach((e) => {
    byDate[e.d] = e;
  });
  return byDate;
}

// Key `offset` calendar days before today (offset 0 = today).
function keyAt(today, offset) {
  const t = new Date(today.y, today.m - 1, today.d - offset);
  return dateKey(t);
}

export function isSleepHit(entry, cutoff) {
  const wokeOnTime = entry.wake > 0 && entry.wake <= cutoff;
  if (!wokeOnTime) return false;
  // A nap overlapping the 3h window after the cutoff means you slept in:
  const nappingIn = entry.napStop > cutoff && entry.napStart < cutoff + NAP_FAIL_WINDOW;
  return !nappingIn;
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
  const byDate = byDateMap(log);
  const maxDays = log.length + 1; // a run cannot be longer than stored history
  const shell = (offset) => ({ d: keyAt(today, offset) });
  const t0 = byDate[keyAt(today, 0)];
  const start = t0 && hasData(t0) ? 0 : 1;
  const anchor = byDate[keyAt(today, start)] || shell(start);
  if (!hasData(anchor)) return 0;
  const anchorHit = isHit(anchor);
  let runLength = 0;
  for (let off = start; off < maxDays; off += 1) {
    const entry = byDate[keyAt(today, off)] || shell(off);
    if (!hasData(entry) || isHit(entry) !== anchorHit) break;
    runLength += 1;
  }
  return anchorHit ? runLength : -runLength;
}

// 7-day average of +1 (hit) / -1 (miss). Missing past days count as
// misses (open daily); today with no data yet is neutral so the average
// never dips intraday. Range -1..+1.
export function weekAvg({ today, isHit, hasData }) {
  const byDate = byDateMap(loadLog());
  let sum = 0;
  for (let off = 0; off < 7; off += 1) {
    const e = byDate[keyAt(today, off)] || { d: keyAt(today, off) };
    if (isHit(e)) sum += 1;
    else if (off === 0 && !hasData(e)) sum += 0;
    else sum -= 1;
  }
  return sum / 7;
}

// Move %: mean of steps% and stand% vs goals, each capped at 100.
export function moveDaily(steps, stepsGoal, stand, standGoal) {
  const sp =
    stepsGoal > 0 ? Math.min(100, (steps / stepsGoal) * 100) : 0;
  const tp = standGoal > 0 ? Math.min(100, (stand / standGoal) * 100) : 0;
  return Math.round((sp + tp) / 2);
}

// Consecutive run of daily move scores at/above the 30-day median
// (positive) or below it (negative). Anchors on the latest day with
// data; missing days break the run. Returns 0 when there is nothing to
// judge yet.
export function moveStreak(vals, median) {
  const arr = vals.slice().reverse();
  let i = 0;
  while (i < arr.length && arr[i] === null) i += 1;
  if (i >= arr.length) return 0;
  const up = arr[i] >= median;
  let n = 1;
  while (i < arr.length - 1) {
    const v = arr[i + 1];
    if (v === null) break;
    if (up ? v >= median : v < median) n += 1;
    else break;
    i += 1;
  }
  return up ? n : -n;
}

// Middle value of a list of numbers (the two middles averaged when the
// count is even). Move scores are integers, so the result is rounded.
function medianOf(nums) {
  const sorted = nums.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

// Move values for the last 30 days (oldest first, null when missing) + a
// median baseline over the same window (falls back to 50 when no data).
// One series feeds both the streak and the arrow, so a run can be as long
// as the baseline window. today: {y, m, d} with 1-indexed m.
export function moveWeek(today) {
  const byDate = byDateMap(loadLog());
  const base = new Date(today.y, today.m - 1, today.d).getTime();
  const vals = [];
  for (let i = MOVE_BASELINE_DAYS - 1; i >= 0; i -= 1) {
    const t = new Date(base - i * 86400000);
    const e = byDate[dateKey(t)];
    vals.push(e && typeof e.move === "number" ? e.move : null);
  }
  const present = vals.filter((v) => v !== null);
  return {
    vals,
    median: present.length ? medianOf(present) : 50,
  };
}

// Rest day: Saturdays always count.
export function isSaturday(dateKey) {
  const parts = String(dateKey).split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay() === 6;
}

export function isGymHit(entry) {
  return entry.gym === true || isSaturday(entry.d);
}
