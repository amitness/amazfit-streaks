import * as hmUI from "@zos/ui";
import { onGesture, offGesture, GESTURE_DOWN } from "@zos/interaction";
import { back } from "@zos/router";
import { px } from "@zos/utils";
import { BasePage } from "@zeppos/zml/base-page";
import {
  getCutoff,
  setCutoff,
  getBedCutoff,
  setBedCutoff,
  getSleepTarget,
  setSleepTarget,
  resetCutoffs,
} from "../../../utils/diary";

const MIN_STEP = 5;
const cell = px(56);
const gap = px(6);
const clusterW = cell * 3 + gap * 2;
const labelX = px(16);
const labelW = px(60);
const hourX = labelX + labelW + px(14);
const minX = hourX + clusterW + px(12);

const fmt = (v) => (v < 10 ? "0" + v : String(v));

// One row per stored value. `payloadField` is its name in the SET_CUTOFF
// request to the phone.
const FIELDS = [
  {
    kind: "wake",
    label: "WAKE",
    y: px(124),
    read: getCutoff,
    save: setCutoff,
    payloadField: "cutoff",
  },
  {
    kind: "bed",
    label: "BED",
    y: px(216),
    read: getBedCutoff,
    save: setBedCutoff,
    payloadField: "bedCutoff",
  },
  {
    kind: "sleep",
    label: "SLEEP",
    y: px(308),
    read: getSleepTarget,
    save: setSleepTarget,
    payloadField: "sleepTarget",
  },
];

function readAllMinutes() {
  const minutes = {};
  FIELDS.forEach(({ kind, read }) => {
    minutes[kind] = read();
  });
  return minutes;
}

Page(
  BasePage({
    state: {
      // kind -> minutes since 0:00
      minutes: readAllMinutes(),
      // kind -> {hour, min} TEXT widgets
      valueTexts: {},
    },
    build() {
      onGesture({
        callback: (e) => {
          if (e === GESTURE_DOWN) {
            back();
            return true;
          }
          return false;
        },
      });

      hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(30),
        y: px(26),
        w: px(420),
        h: px(34),
        color: 0xffffff,
        text_size: px(26),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: "Cutoffs",
      });

      const header = (text, x, w) =>
        hmUI.createWidget(hmUI.widget.TEXT, {
          x,
          y: px(86),
          w,
          h: px(24),
          color: 0x999999,
          text_size: px(18),
          align_h: hmUI.align.CENTER_H,
          align_v: hmUI.align.CENTER_V,
          text_style: hmUI.text_style.NONE,
          text,
        });
      header("TYPE", labelX, labelW);
      header("HOUR", hourX, clusterW);
      header("MIN", minX, clusterW);

      const stepButton = (x, y, text, onClick) =>
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x,
          y,
          w: cell,
          h: px(64),
          radius: px(14),
          normal_color: 0x2a2a2a,
          press_color: 0x444444,
          text,
          color: 0xffffff,
          text_size: px(32),
          click_func: onClick,
        });

      // "−" button, value text, "+" button. Returns the value text.
      const cluster = (x, y, kind, unit, step) => {
        stepButton(x, y, "−", () => this.adjust(kind, unit, -step));
        const valueText = hmUI.createWidget(hmUI.widget.TEXT, {
          x: x + cell + gap,
          y,
          w: cell,
          h: px(64),
          color: 0x34e073,
          text_size: px(34),
          align_h: hmUI.align.CENTER_H,
          align_v: hmUI.align.CENTER_V,
          text_style: hmUI.text_style.NONE,
          text: "",
        });
        stepButton(x + (cell + gap) * 2, y, "+", () =>
          this.adjust(kind, unit, step)
        );
        return valueText;
      };

      FIELDS.forEach(({ kind, label, y }) => {
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: labelX,
          y,
          w: labelW,
          h: px(64),
          color: 0xffffff,
          text_size: px(24),
          align_h: hmUI.align.CENTER_H,
          align_v: hmUI.align.CENTER_V,
          text_style: hmUI.text_style.NONE,
          text: label,
        });
        this.state.valueTexts[kind] = {
          hour: cluster(hourX, y, kind, "h", 1),
          min: cluster(minX, y, kind, "m", MIN_STEP),
        };
      });

      hmUI.createWidget(hmUI.widget.BUTTON, {
        x: px(130),
        y: px(386),
        w: px(220),
        h: px(36),
        radius: px(12),
        normal_color: 0x2a2a2a,
        press_color: 0x444444,
        text: "Reset to defaults",
        color: 0xffffff,
        text_size: px(16),
        click_func: () => this.reset(),
      });

      hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(30),
        y: px(432),
        w: px(420),
        h: px(20),
        color: 0x777777,
        text_size: px(16),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: "Swipe down to go back",
      });

      this.render();
    },
    render() {
      const setText = (w, v) =>
        w.setProperty(hmUI.prop.MORE, { text: fmt(v) });
      FIELDS.forEach(({ kind }) => {
        const minutes = this.state.minutes[kind];
        setText(this.state.valueTexts[kind].hour, Math.floor(minutes / 60));
        setText(this.state.valueTexts[kind].min, minutes % 60);
      });
    },
    adjust(kind, unit, delta) {
      const hour = Math.floor(this.state.minutes[kind] / 60);
      const minute = this.state.minutes[kind] % 60;
      if (unit === "h") {
        this.state.minutes[kind] = ((hour + delta + 24) % 24) * 60 + minute;
      } else {
        this.state.minutes[kind] = hour * 60 + ((minute + delta + 60) % 60);
      }
      this.commit(kind);
    },
    // Save only the edited value. Writing all three would turn the seasonal
    // wake default into a fixed override.
    commit(kind) {
      const field = FIELDS.find((f) => f.kind === kind);
      const minutes = this.state.minutes[kind];
      field.save(minutes);
      this.render();
      this.request({
        method: "SET_CUTOFF",
        [field.payloadField]: minutes,
      }).catch(() => {});
    },
    reset() {
      resetCutoffs();
      this.state.minutes = readAllMinutes();
      this.render();
      // The phone keeps its own copy; clear it too or the next app launch
      // will push the old values back.
      this.request({ method: "RESET_CUTOFF" }).catch(() => {});
    },
    onDestroy() {
      offGesture();
    },
  })
);