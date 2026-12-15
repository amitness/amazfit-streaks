// Row data + rendering shared by the app page and both widgets: the same
// streaks, week averages, move trends, and cell layout from one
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
  moveWeek,
  moveStreak,
} from "./diary.js";
import { COLORS, DEVICE_WIDTH, ROW, rowY } from "./rowgeom.js";

const fmtStreak = (n) => (n > 0 ? "+" + n : String(n));
const trendArrow = (trend) => (trend > 0 ? "▲" : trend < 0 ? "▼" : "•");
const trendColor = (trend) =>
  trend > 0 ? COLORS.active : trend < 0 ? COLORS.bad : 0x999999;

function trendRow(emoji, streak, trend) {
  return {
    emoji,
    main: fmtStreak(streak),
    extra: trendArrow(trend),
    extraColor: trendColor(trend),
    streak,
  };
}

// today: {y, m, d} with 1-indexed m.
export function buildRows({ today }) {
  const cutoff = getCutoff();
  const bedCutoff = getBedCutoff();
  const sleepTarget = getSleepTarget();

  // Each habit's row shows its signed streak and its 7-day average trend.
  const habits = [
    {
      emoji: "🛏️",
      isHit: (e) => isBedHit(e, bedCutoff),
      hasData: (e) => (e.onset || 0) > 0,
    },
    {
      emoji: "☀️",
      isHit: (e) => isSleepHit(e, cutoff),
      hasData: (e) => e.wake > 0,
    },
    {
      emoji: "💤",
      isHit: (e) => isSleepTimeHit(e, sleepTarget),
      hasData: (e) => (e.totalTime || 0) > 0,
    },
    {
      emoji: "🏋️",
      isHit: isGymHit,
      hasData: (e) => typeof e.gym === "boolean" || isSaturday(e.d),
    },
  ];
  const rows = habits.map(({ emoji, isHit, hasData }) =>
    trendRow(
      emoji,
      signedStreak({ today, isHit, hasData }),
      weekAvg({ today, isHit, hasData })
    )
  );

  // Move: consecutive days at/above the 30-day median (positive) or
  // below it (negative). The arrow follows the streak's sign.
  const move = moveWeek(today);
  const moveStreakValue = moveStreak(move.vals, move.median);
  rows.push(trendRow("🚶", moveStreakValue, moveStreakValue));
  return rows;
}

// Records every widget drawn so the next redraw can delete the old frame
// first instead of stacking on top of it.
export function createWidgetTracker() {
  let widgets = [];
  return {
    track(widget) {
      widgets.push(widget);
      return widget;
    },
    clear() {
      widgets.forEach((widget) => {
        try {
          hmUI.deleteWidget(widget);
        } catch (e) {
          // stale ref: the system already released it
        }
      });
      widgets = [];
    },
  };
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
  const geometry = compact ? COMPACT : { ...ROW, width: DEVICE_WIDTH, rowY };
  const rowW =
    geometry.emojiW +
    geometry.gap +
    geometry.numW +
    geometry.gap +
    geometry.trendW;
  const x0 = Math.round((geometry.width - rowW) / 2);
  const yOf = (i) =>
    compact ? geometry.y0 + i * geometry.rowStep : geometry.rowY(i);
  const cell = (x, y, w, textSize, color, text) =>
    track(
      hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y,
        w,
        h: geometry.lineH,
        color,
        text_size: textSize,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text,
      })
    );
  const numX = x0 + geometry.emojiW + geometry.gap;
  const trendX = numX + geometry.numW + geometry.gap;
  rows.forEach((row, rowIndex) => {
    const y = yOf(rowIndex);
    const streakColor =
      row.streak > 0 ? COLORS.active : row.streak < 0 ? COLORS.bad : COLORS.dead;
    cell(x0, y, geometry.emojiW, geometry.emojiSize, 0xffffff, row.emoji);
    cell(numX, y, geometry.numW, geometry.numSize, streakColor, row.main);
    if (row.extra) {
      cell(trendX, y, geometry.trendW, geometry.trendSize, row.extraColor, row.extra);
    }
  });
}
