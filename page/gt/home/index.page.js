import * as hmUI from "@zos/ui";
import { onGesture, offGesture, GESTURE_UP } from "@zos/interaction";
import { push } from "@zos/router";
import { Sleep, Time, Workout, Pai, Step, Stand } from "@zos/sensor";
import { BasePage } from "@zeppos/zml/base-page";
import {
  TITLE,
  DEVICE_WIDTH,
} from "zosLoader:./index.page.[pf].layout.js";
import {
  logDay,
  backfillGym,
  trainedToday,
  todayKey,
  moveDaily,
  STEPS_FALLBACK,
  STAND_FALLBACK,
  getCutoff,
  setCutoff,
  getBedCutoff,
  setBedCutoff,
  getSleepTarget,
  setSleepTarget,
} from "../../../utils/diary";
import { buildRows, renderRows } from "../../../utils/rows";

Page(
  BasePage({
    state: {
      drawn: null,
    },
    onInit() {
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
      const naps = sleep.getNap() || [];
      let napStart = 0;
      let napStop = 0;
      naps.forEach((n) => {
        if (n && n.stop > napStop) {
          napStart = (n.start || 0) % 1440;
          napStop = n.stop % 1440;
        }
      });
      logDay({
        d: todayKey(time),
        wake: info.endTime > 0 ? info.endTime % 1440 : 0,
        onset: info.startTime > 0 ? info.startTime : 0,
        totalTime: info.totalTime > 0 ? info.totalTime : 0,
        napStart,
        napStop,
        gym: trainedToday(history, dayStartMs, nowMs),
        move,
      });
      try {
        this.call({ method: "WIDGET_REFRESH" });
      } catch (e) {
        // widget refresh is best-effort
      }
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
    onResume() {
      this.redraw();
    },
    onDestroy() {
      offGesture();
    },
    redraw() {
      const time = new Time();
      const today = {
        y: time.getFullYear(),
        m: time.getMonth(),
        d: time.getDate(),
      };

      if (this.state.drawn) {
        this.state.drawn.forEach((w) => {
          try {
            hmUI.deleteWidget(w);
          } catch (e) {
            // stale ref: the system already released it
          }
        });
      }
      this.state.drawn = [];
      const track = (w) => {
        this.state.drawn.push(w);
        return w;
      };

      const rows = buildRows({
        today,
        getPaiWeek: () => new Pai().getLastWeek() || [],
      });
      renderRows(rows, track, { compact: false, width: DEVICE_WIDTH });
    },
  })
);
