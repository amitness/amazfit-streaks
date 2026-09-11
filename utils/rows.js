// Row data + rendering shared by the app page and both widgets: the same
// streaks, week averages, PAI/move trends, and cell layout from one
// source, so every surface shows identical numbers.
import * as hmUI from "@zos/ui";
import {
  getCutoff,
  getBedCutoff,
  getSleepTarget,
  isSleepHit,
  isSleepTimeHit,
  isBedHit,
  isGymHit,
  isSaturday,
  signedStreak,
  weekAvg,
  paiWeek,
  moveWeek,
  moveStreak,
} from "./diary.js";
import { COLORS, DEVICE_WIDTH, ROW, rowY } from "./rowgeom.js";

const fmtStreak = (n) => (n > 0 ? "+" + n : String(n));
const avgArrow = (avg) => (avg > 0 ? "▲" : avg < 0 ? "▼" : "•");
const avgColor = (avg) =>
  avg > 0 ? COLORS.active : avg < 0 ? COLORS.bad : 0x999999;

// today: {y, m, d} with 1-indexed m.
export function buildRows({ today }) {
  const cutoff = getCutoff();
  const bedCutoff = getBedCutoff();
  const sleepTarget = getSleepTarget();

  const sleepStreak = signedStreak({
    today,
    isHit: (e) => isSleepHit(e, cutoff),
    hasData: (e) => e.wake > 0,
  });
  const sleepTimeStreak = signedStreak({
    today,
    isHit: (e) => isSleepTimeHit(e, sleepTarget),
    hasData: (e) => (e.totalTime || 0) > 0,
  });
  const bedStreak = signedStreak({
    today,
    isHit: (e) => isBedHit(e, bedCutoff),
    hasData: (e) => (e.onset || 0) > 0,
  });
  const gymStreak = signedStreak({
    today,
    isHit: (e) => isGymHit(e),
    hasData: (e) => typeof e.gym === "boolean" || isSaturday(e.d),
  });

  const bedAvg = weekAvg({
    today,
    isHit: (e) => isBedHit(e, bedCutoff),
    hasData: (e) => (e.onset || 0) > 0,
  });
  const sleepAvg = weekAvg({
    today,
    isHit: (e) => isSleepHit(e, cutoff),
    hasData: (e) => e.wake > 0,
  });
  const sleepTimeAvg = weekAvg({
    today,
    isHit: (e) => isSleepTimeHit(e, sleepTarget),
    hasData: (e) => (e.totalTime || 0) > 0,
  });
  const gymAvg = weekAvg({
    today,
    isHit: (e) => isGymHit(e),
    hasData: (e) => typeof e.gym === "boolean" || isSaturday(e.d),
  });

  // PAI: consecutive days at/above the 7-day PAI baseline (positive) or
  // below it (negative), same run semantics as move.
  const pai = paiWeek(today);
  const paiStreak = moveStreak(pai.vals, pai.mean);
  const paiArrow = paiStreak > 0 ? "▲" : paiStreak < 0 ? "▼" : "•";
  const paiArrowColor =
    paiStreak > 0 ? COLORS.active : paiStreak < 0 ? COLORS.bad : 0x999999;

  const move = moveWeek(today);
  const moveStreakVal = moveStreak(move.vals, move.mean);
  const moveArrow = moveStreakVal > 0 ? "▲" : moveStreakVal < 0 ? "▼" : "•";
  const moveArrowColor =
    moveStreakVal > 0 ? COLORS.active : moveStreakVal < 0 ? COLORS.bad : 0x999999;

  return [
    {
      emoji: "🛏️",
      main: fmtStreak(bedStreak),
      extra: avgArrow(bedAvg),
      extraColor: avgColor(bedAvg),
      streak: bedStreak,
    },
    {
      emoji: "☀️",
      main: fmtStreak(sleepStreak),
      extra: avgArrow(sleepAvg),
      extraColor: avgColor(sleepAvg),
      streak: sleepStreak,
    },
    {
      emoji: "💤",
      main: fmtStreak(sleepTimeStreak),
      extra: avgArrow(sleepTimeAvg),
      extraColor: avgColor(sleepTimeAvg),
      streak: sleepTimeStreak,
    },
    {
      emoji: "🏋️",
      main: fmtStreak(gymStreak),
      extra: avgArrow(gymAvg),
      extraColor: avgColor(gymAvg),
      streak: gymStreak,
    },
    {
      emoji: "🫀",
      main: fmtStreak(paiStreak),
      extra: paiArrow,
      extraColor: paiArrowColor,
      streak: paiStreak,
    },
    {
      emoji: "🚶",
      main: fmtStreak(moveStreakVal),
      extra: moveArrow,
      extraColor: moveArrowColor,
      streak: moveStreakVal,
    },
  ];
}

// Fixed-pixel geometry for the compact widget card.
const COMPACT = {
  emojiW: 44,
  numW: 84,
  trendW: 50,
  gap: 8,
  lineH: 38,
  emojiSize: 28,
  numSize: 30,
  trendSize: 20,
  rowStep: 40,
  y0: 12,
};

// Draw streak rows as emoji / number / trend cells. `track` records each
// widget so callers can delete them on the next redraw. `compact` uses
// fixed pixel sizes (widget cards); otherwise the shared ROW geometry.
export function renderRows(rows, track, { compact, width }) {
  const g = compact ? COMPACT : { ...ROW, width: DEVICE_WIDTH, rowY };
  const rowW = g.emojiW + g.gap + g.numW + g.gap + g.trendW;
  const x0 = Math.round((g.width - rowW) / 2);
  const yOf = (i) => (compact ? g.y0 + i * g.rowStep : g.rowY(i));
  rows.forEach((r, ri) => {
    const y = yOf(ri);
    track(
      hmUI.createWidget(hmUI.widget.TEXT, {
        x: x0,
        y,
        w: g.emojiW,
        h: g.lineH,
        color: 0xffffff,
        text_size: g.emojiSize,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: r.emoji,
      })
    );
    track(
      hmUI.createWidget(hmUI.widget.TEXT, {
        x: x0 + g.emojiW + g.gap,
        y,
        w: g.numW,
        h: g.lineH,
        color:
          r.color !== undefined
            ? r.color
            : r.streak > 0
            ? COLORS.active
            : r.streak < 0
            ? COLORS.bad
            : COLORS.dead,
        text_size: g.numSize,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: r.main,
      })
    );
    if (r.extra) {
      track(
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: x0 + g.emojiW + g.gap + g.numW + g.gap,
          y,
          w: g.trendW,
          h: g.lineH,
          color: r.extraColor,
          text_size: g.trendSize,
          align_h: hmUI.align.CENTER_H,
          align_v: hmUI.align.CENTER_V,
          text_style: hmUI.text_style.NONE,
          text: r.extra,
        })
      );
    }
  });
}