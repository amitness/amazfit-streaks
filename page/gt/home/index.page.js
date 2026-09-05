import * as hmUI from "@zos/ui";
import { onGesture, offGesture, GESTURE_UP } from "@zos/interaction";
import { push } from "@zos/router";
import { Sleep, Time, Workout, Pai, Step, Stand } from "@zos/sensor";
import { BasePage } from "@zeppos/zml/base-page";
import {
  TITLE,
  DEVICE_WIDTH,
  ROW,
  COLORS,
  rowY,
} from "zosLoader:./index.page.[pf].layout.js";
import {
  logDay,
  backfillGym,
  trainedToday,
  todayKey,
  isSleepHit,
  isSleepTimeHit,
  isBedHit,
  isGymHit,
  signedStreak,
  weekAvg,
  paiTrend,
  paiMedDiff,
  moveDaily,
  moveStreak,
  moveWeek,
  STEPS_FALLBACK,
  STAND_FALLBACK,
  getCutoff,
  setCutoff,
  getBedCutoff,
  setBedCutoff,
  getSleepTarget,
  setSleepTarget,
} from "../../../utils/scores";

Page(
  BasePage({
    state: {
      drawn: null,
    },
    onInit() {
      const time = new Time();
      const sleep = new Sleep();
      const info = sleep.getInfo() || {};
      const nowMs = time.getTime();
      const dayStartMs = new Date(
        time.getFullYear(),
        time.getMonth() - 1,
        time.getDate()
      ).getTime();
      const history = new Workout().getHistory() || [];
      backfillGym(history, nowMs);
      const step = new Step();
      const stand = new Stand();
      const move = moveDaily(
        step.getCurrent() || 0,
        step.getTarget() || STEPS_FALLBACK,
        stand.getCurrent() || 0,
        stand.getTarget() || STAND_FALLBACK
      );
      logDay({
        d: todayKey(time),
        wake: info.endTime > 0 ? info.endTime % 1440 : 0,
        onset: info.startTime > 0 ? info.startTime : 0,
        totalTime: info.totalTime > 0 ? info.totalTime : 0,
        gym: trainedToday(history, dayStartMs, nowMs),
        move,
      });
      this.request({ method: "GET_CUTOFF" })
        .then(({ cutoff, bedCutoff, sleepTarget }) => {
          if (typeof cutoff === "number") setCutoff(cutoff);
          if (typeof bedCutoff === "number") setBedCutoff(bedCutoff);
          if (typeof sleepTarget === "number") setSleepTarget(sleepTarget);
          this.redraw();
        })
        .catch(() => {});
    },
    build() {
      hmUI.createWidget(hmUI.widget.TEXT, TITLE);
      hmUI.createWidget(hmUI.widget.BUTTON, {
        x: DEVICE_WIDTH - px(88),
        y: px(16),
        w: px(56),
        h: px(34),
        radius: px(10),
        normal_color: 0x222222,
        press_color: 0x444444,
        text: "SET",
        color: 0xffffff,
        text_size: px(16),
        click_func: () => {
          push({ url: "page/gt/settings/index.page" });
        },
      });
      this.state.drawn = [];
      this.redraw();
      onGesture({
        callback: (e) => {
          if (e === GESTURE_UP) {
            push({ url: "page/gt/settings/index.page" });
            return true;
          }
          return false;
        },
      });
    },
    onCall(req) {
      if (req && typeof req.cutoff === "number") {
        setCutoff(req.cutoff);
        this.redraw();
      }
      if (req && typeof req.bedCutoff === "number") {
        setBedCutoff(req.bedCutoff);
        this.redraw();
      }
      if (req && typeof req.sleepTarget === "number") {
        setSleepTarget(req.sleepTarget);
        this.redraw();
      }
    },
    onDestroy() {
      offGesture();
    },
    redraw() {
      const cutoff = getCutoff();
      const bedCutoff = getBedCutoff();
      const sleepTarget = getSleepTarget();
      const time = new Time();
      const today = {
        y: time.getFullYear(),
        m: time.getMonth(),
        d: time.getDate(),
      };

      if (this.state.drawn) {
        this.state.drawn.forEach((w) => {
          hmUI.deleteWidget(w);
        });
      }
      this.state.drawn = [];
      const track = (w) => {
        this.state.drawn.push(w);
        return w;
      };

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

      const avgArrow = (avg) =>
        avg > 0 ? "▲" : avg < 0 ? "▼" : "•";
      const avgColor = (avg) =>
        avg > 0 ? COLORS.active : avg < 0 ? COLORS.bad : 0x999999;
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
      // getLastWeek: index 0 = today; reverse to oldest -> newest.
      // Streak: consecutive tail transitions. Arrow: full-window avg diff.
      const paiVals = (new Pai().getLastWeek() || []).reverse();
      const paiStreak = paiTrend(paiVals);
      const paiAvg = paiMedDiff(paiVals);
      const paiArrow = paiAvg < 0 ? "▼" : "▲";
      const paiArrowColor = paiAvg < 0 ? COLORS.bad : COLORS.active;

      const move = moveWeek(time);
      const moveStreakVal = moveStreak(move.vals, move.mean);
      const moveArrow = moveStreakVal > 0 ? "▲" : moveStreakVal < 0 ? "▼" : "•";
      const moveArrowColor =
        moveStreakVal > 0 ? COLORS.active : moveStreakVal < 0 ? COLORS.bad : 0x999999;

      const fmtStreak = (n) => (n > 0 ? "+" + n : String(n));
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

      rows.forEach((r, ri) => {
        const rowW = ROW.emojiW + ROW.gap + ROW.numW + ROW.gap + ROW.trendW;
        const x0 = Math.round((DEVICE_WIDTH - rowW) / 2);
        const y = rowY(ri);
        track(
          hmUI.createWidget(hmUI.widget.TEXT, {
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
          })
        );
        track(
          hmUI.createWidget(hmUI.widget.TEXT, {
            x: x0 + ROW.emojiW + ROW.gap,
            y,
            w: ROW.numW,
            h: ROW.lineH,
            color:
              r.color !== undefined
                ? r.color
                : r.streak > 0
                ? COLORS.active
                : r.streak < 0
                ? COLORS.bad
                : COLORS.dead,
            text_size: ROW.numSize,
            align_h: hmUI.align.CENTER_H,
            align_v: hmUI.align.CENTER_V,
            text_style: hmUI.text_style.NONE,
            text: r.main,
          })
        );
        track(
          hmUI.createWidget(hmUI.widget.TEXT, {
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
          })
        );
      });
    },
  })
);
