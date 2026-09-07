import * as hmUI from "@zos/ui";
import { onGesture, offGesture, GESTURE_UP } from "@zos/interaction";
import { push } from "@zos/router";
import { Time, Pai } from "@zos/sensor";
import { BasePage } from "@zeppos/zml/base-page";
import {
  TITLE,
  DEVICE_WIDTH,
} from "zosLoader:./index.page.[pf].layout.js";
import {
  getCutoff,
  setCutoff,
  getBedCutoff,
  setBedCutoff,
  getSleepTarget,
  setSleepTarget,
} from "../../../utils/diary";
import { buildRows, renderRows } from "../../../utils/rows";
import { logToday } from "../../../utils/log";

Page(
  BasePage({
    state: {
      drawn: null,
    },
    onInit() {
      logToday();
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
