import * as hmUI from "@zos/ui";
import { onGesture, offGesture, GESTURE_UP } from "@zos/interaction";
import { push } from "@zos/router";
import { Time } from "@zos/sensor";
import { BasePage } from "@zeppos/zml/base-page";
import {
  TITLE,
  DEVICE_WIDTH,
} from "zosLoader:./index.page.[pf].layout.js";
import { setCutoffs } from "../../../utils/diary";
import { buildRows, renderRows } from "../../../utils/rows";
import { logToday } from "../../../utils/log";

Page(
  BasePage({
    state: {
      drawn: null,
    },
    onInit() {
      // Fetch the phone's settings, persist them, then hand them to the
      // widgets: they run in a different JS context with their own cached
      // LocalStorage instance, so a shared-storage read is not enough.
      this.request({ method: "GET_CUTOFF" })
        .then((cutoffs) => {
          setCutoffs(cutoffs);
          this.redraw();
          this.refreshWidgets(cutoffs);
        })
        .catch(() => {
          this.refreshWidgets();
        });
    },
    // Widgets cache their own LocalStorage instance, so they cannot see the
    // values this page just wrote. Push them through the refresh payload.
    refreshWidgets(cutoffs) {
      try {
        this.call({ method: "WIDGET_REFRESH", ...cutoffs });
      } catch (e) {
        // widget refresh is best-effort
      }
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
      if (setCutoffs(req)) this.redraw();
    },
    onResume() {
      this.redraw();
    },
    onDestroy() {
      offGesture();
    },
    redraw() {
      // Re-log on every draw: the sleep sensor updates through the day, and
      // the page can outlive a wake-up (onResume only redraws), so logging
      // once in onInit can leave today's totalTime at 0.
      logToday();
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

      const rows = buildRows({ today });
      renderRows(rows, track, { compact: false, width: DEVICE_WIDTH });
    },
  })
);
