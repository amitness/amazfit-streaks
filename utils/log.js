// Daily data collection, shared by the app page AND widgets so the
// widget can self-update even if the app page is never opened. Mirrors
// the page's onInit logic exactly.
import { Time, Sleep, Workout, Step, Stand, Pai } from "@zos/sensor";
import {
  logDay,
  backfillGym,
  trainedToday,
  todayKey,
  moveDaily,
  STEPS_FALLBACK,
  STAND_FALLBACK,
} from "./diary.js";

export function logToday() {
  try {
    const time = new Time();
    const sleep = new Sleep();
    try {
      sleep.updateInfo();
    } catch (e) {
      // keep whatever the last update cycle produced
    }
    const info = sleep.getInfo() || {};
    const nowMs = time.getTime();
    const dayStartMs = new Date(
      time.getFullYear(),
      time.getMonth() - 1,
      time.getDate()
    ).getTime();
    let history = [];
    try {
      history = new Workout().getHistory() || [];
    } catch (e) {
      // workout sensor unavailable here
    }
    try {
      backfillGym(history, nowMs);
    } catch (e) {
      // best-effort
    }
    const step = new Step();
    const stand = new Stand();
    const move = moveDaily(
      step.getCurrent() || 0,
      step.getTarget() || STEPS_FALLBACK,
      stand.getCurrent() || 0,
      stand.getTarget() || STAND_FALLBACK
    );
    let napStart = 0;
    let napStop = 0;
    try {
      const naps = sleep.getNap() || [];
      naps.forEach((n) => {
        if (n && n.stop > napStop) {
          napStart = (n.start || 0) % 1440;
          napStop = n.stop % 1440;
        }
      });
    } catch (e) {
      // no nap data
    }
    let pai = 0;
    try {
      pai = new Pai().getTotal() || 0;
    } catch (e) {
      // sensor unavailable
    }
    logDay({
      d: todayKey(time),
      wake: info.endTime > 0 ? info.endTime % 1440 : 0,
      onset: info.startTime > 0 ? info.startTime : 0,
      totalTime: info.totalTime > 0 ? info.totalTime : 0,
      napStart,
      napStop,
      gym: trainedToday(history, dayStartMs, nowMs),
      move,
      pai,
    });
  } catch (e) {
    // best-effort: never break the draw
  }
}