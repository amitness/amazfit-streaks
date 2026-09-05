// Shared card drawing for secondary-widget + shortcut card.
// Minimal streak rows, anchored to the real card bounds.
import * as hmUI from "@zos/ui";
import { log as Logger } from "@zos/utils";
import { Pai } from "@zos/sensor";
import {
  TITLE,
  DEVICE_WIDTH,
  ROW,
  rowY,
} from "./rowgeom.js";
import {
  getCutoff,
  getBedCutoff,
  getSleepTarget,
  isSleepHit,
  isSleepTimeHit,
  isBedHit,
  isGymHit,
  signedStreak,
  weekAvg,
  paiTrend,
  paiMedDiff,
  moveWeek,
  moveStreak,
} from "./diary.js";

const ACTIVE = 0x34e073;
const DEAD = 0x777777;
const BAD = 0xfc6950;

// Track created widgets so a redraw (widget onResume) clears the old
// frame before drawing fresh, avoiding stacked widgets.
let created = [];
function track(w) {
  created.push(w);
  return w;
}

function cardSize(fallbackW) {
  try {
    const s = hmUI.getAppWidgetSize();
    if (s && s.w > 0 && s.h > 0) return s;
  } catch (e) {
    // fall through to fallback
  }
  return { w: fallbackW, h: 220 };
}

export function drawTrendCard(compact) {
  created.forEach((w) => {
    try {
      hmUI.deleteWidget(w);
    } catch (e) {
      // already gone
    }
  });
  created = [];
  const now = new Date();
  const today = {
    y: now.getFullYear(),
    m: now.getMonth() + 1,
    d: now.getDate(),
  };
  const cutoff = getCutoff();
  const bedCutoff = getBedCutoff();
  const sleepTarget = getSleepTarget();

  let width = 466;
  try {
    width = hmUI.getAppWidgetSize().w || width;
  } catch (e) {
    // keep default
  }
  const size = cardSize(width);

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
    hasData: (e) => isGymHit(e),
  });

  const avgArrow = (avg) => (avg > 0 ? "▲" : avg < 0 ? "▼" : "•");
  const avgColor = (avg) => (avg > 0 ? ACTIVE : avg < 0 ? BAD : 0x999999);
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
    hasData: (e) => isGymHit(e),
  });
  let paiWeek = [];
  try {
    paiWeek = new Pai().getLastWeek() || [];
  } catch (e) {
    // sensor unavailable in this runtime: no trend
  }
  // getLastWeek: index 0 = today; reverse to oldest -> newest.
  // Streak: consecutive tail transitions. Arrow: full-window avg diff.
  const paiVals = paiWeek.slice().reverse();
  const paiStreak = paiTrend(paiVals);
  const paiAvg = paiMedDiff(paiVals);
  const paiArrow = paiAvg < 0 ? "▼" : "▲";
  const paiArrowColor = paiAvg < 0 ? BAD : ACTIVE;

  const fmtStreak = (n) => (n > 0 ? "+" + n : String(n));
  const move = moveWeek({
    getFullYear: () => now.getFullYear(),
    getMonth: () => now.getMonth() + 1,
    getDate: () => now.getDate(),
  });
  const moveStreakVal = moveStreak(move.vals, move.mean);
  const moveArrow = moveStreakVal > 0 ? "▲" : moveStreakVal < 0 ? "▼" : "•";
  const moveArrowColor =
    moveStreakVal > 0 ? ACTIVE : moveStreakVal < 0 ? BAD : 0x999999;
  const rows = [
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

  // Shortcut card: compact by design (docs: cards are glanceable, max
  // 60% of screen height). Request max height, draw 4 tight rows in
  // card-relative coords. Widget keeps the full-size layout below.
  if (compact === true) {
    try {
      hmUI.setAppWidgetSize({ h: 270 });
    } catch (e) {
      // keep default height
    }
    const emojiW = 44;
    const numW = 84;
    const trendW = 50;
    const gap = 8;
    const lineH = 38;
    const rowStep = 40;
    const rowW = emojiW + gap + numW + gap + trendW;
    const x0 = Math.round((size.w - rowW) / 2);
    const y0 = 12;
    rows.forEach((r, ri) => {
      const y = y0 + ri * rowStep;
      track(hmUI.createWidget(hmUI.widget.TEXT, {
        x: x0,
        y,
        w: emojiW,
        h: lineH,
        color: 0xffffff,
        text_size: 28,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: r.emoji,
      }));
      track(hmUI.createWidget(hmUI.widget.TEXT, {
        x: x0 + emojiW + gap,
        y,
        w: numW,
        h: lineH,
        color:
          r.color !== undefined
            ? r.color
            : r.streak > 0
            ? ACTIVE
            : r.streak < 0
            ? BAD
            : DEAD,
        text_size: 30,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: r.main,
      }));
      if (r.extra) {
        track(hmUI.createWidget(hmUI.widget.TEXT, {
          x: x0 + emojiW + gap + numW + gap,
          y,
          w: trendW,
          h: lineH,
          color: r.extraColor,
          text_size: 20,
          align_h: hmUI.align.CENTER_H,
          align_v: hmUI.align.CENTER_V,
          text_style: hmUI.text_style.NONE,
          text: r.extra,
        }));
      }
    });
    return;
  }

  // Widget path: exact same geometry as the app page (single source).
  track(hmUI.createWidget(hmUI.widget.TEXT, TITLE));

  rows.forEach((r, ri) => {
    const rowW = ROW.emojiW + ROW.gap + ROW.numW + ROW.gap + ROW.trendW;
    const x0 = Math.round((DEVICE_WIDTH - rowW) / 2);
    const y = rowY(ri);
    track(hmUI.createWidget(hmUI.widget.TEXT, {
      x: x0,
      y,
      w: ROW.emojiW,
      h: ROW.lineH,
      color: 0xffffff,
      text_size: ROW.emojiSize,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V,
      text_style: hmUI.text_style.NONE,
      text: r.emoji,
    }));
    track(hmUI.createWidget(hmUI.widget.TEXT, {
      x: x0 + ROW.emojiW + ROW.gap,
      y,
      w: ROW.numW,
      h: ROW.lineH,
      color:
        r.color !== undefined
          ? r.color
          : r.streak > 0
          ? ACTIVE
          : r.streak < 0
          ? BAD
          : DEAD,
      text_size: ROW.numSize,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V,
      text_style: hmUI.text_style.NONE,
      text: r.main,
    }));
    if (r.extra) {
      track(hmUI.createWidget(hmUI.widget.TEXT, {
        x: x0 + ROW.emojiW + ROW.gap + ROW.numW + ROW.gap,
        y,
        w: ROW.trendW,
        h: ROW.lineH,
        color: r.extraColor,
        text_size: ROW.trendSize,
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: r.extra,
      }));
    }
  });
}
