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
} from "../../../utils/scores";

const MIN_STEP = 5;
const cell = px(56);
const gap = px(6);
const clusterW = cell * 3 + gap * 2;
const labelX = px(16);
const labelW = px(60);
const hourX = labelX + labelW + px(14);
const minX = hourX + clusterW + px(12);

const fmt = (v) => (v < 10 ? "0" + v : String(v));

Page(
  BasePage({
    state: {
      wake: getCutoff(),
      bed: getBedCutoff(),
      sleep: getSleepTarget(),
      wakeHour: null,
      wakeMin: null,
      bedHour: null,
      bedMin: null,
      sleepHour: null,
      sleepMin: null,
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

      const row = (label, y, onMinusH, onPlusH, onMinusM, onPlusM) => {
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
        const cluster = (x, onMinus, onPlus) => {
          hmUI.createWidget(hmUI.widget.BUTTON, {
            x,
            y,
            w: cell,
            h: px(64),
            radius: px(14),
            normal_color: 0x2a2a2a,
            press_color: 0x444444,
            text: "−",
            color: 0xffffff,
            text_size: px(32),
            click_func: onMinus,
          });
          const val = hmUI.createWidget(hmUI.widget.TEXT, {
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
          hmUI.createWidget(hmUI.widget.BUTTON, {
            x: x + (cell + gap) * 2,
            y,
            w: cell,
            h: px(64),
            radius: px(14),
            normal_color: 0x2a2a2a,
            press_color: 0x444444,
            text: "+",
            color: 0xffffff,
            text_size: px(32),
            click_func: onPlus,
          });
          return val;
        };
        return {
          hour: cluster(hourX, onMinusH, onPlusH),
          min: cluster(minX, onMinusM, onPlusM),
        };
      };

      const wake = row(
        "WAKE",
        px(124),
        () => this.adjust("wake", "h", -1),
        () => this.adjust("wake", "h", 1),
        () => this.adjust("wake", "m", -MIN_STEP),
        () => this.adjust("wake", "m", MIN_STEP)
      );
      const bed = row(
        "BED",
        px(216),
        () => this.adjust("bed", "h", -1),
        () => this.adjust("bed", "h", 1),
        () => this.adjust("bed", "m", -MIN_STEP),
        () => this.adjust("bed", "m", MIN_STEP)
      );
      const sleep = row(
        "SLEEP",
        px(308),
        () => this.adjust("sleep", "h", -1),
        () => this.adjust("sleep", "h", 1),
        () => this.adjust("sleep", "m", -MIN_STEP),
        () => this.adjust("sleep", "m", MIN_STEP)
      );
      this.state.wakeHour = wake.hour;
      this.state.wakeMin = wake.min;
      this.state.bedHour = bed.hour;
      this.state.bedMin = bed.min;
      this.state.sleepHour = sleep.hour;
      this.state.sleepMin = sleep.min;

      hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(30),
        y: px(410),
        w: px(420),
        h: px(30),
        color: 0x777777,
        text_size: px(18),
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
      setText(this.state.wakeHour, Math.floor(this.state.wake / 60));
      setText(this.state.wakeMin, this.state.wake % 60);
      setText(this.state.bedHour, Math.floor(this.state.bed / 60));
      setText(this.state.bedMin, this.state.bed % 60);
      setText(this.state.sleepHour, Math.floor(this.state.sleep / 60));
      setText(this.state.sleepMin, this.state.sleep % 60);
    },
    adjust(kind, unit, d) {
      const c = this.state[kind];
      if (unit === "h") {
        this.state[kind] =
          ((Math.floor(c / 60) + d + 24) % 24) * 60 + (c % 60);
      } else {
        this.state[kind] =
          Math.floor(c / 60) * 60 + ((c % 60) + d + 60) % 60;
      }
      this.commit();
    },
    commit() {
      setCutoff(this.state.wake);
      setBedCutoff(this.state.bed);
      setSleepTarget(this.state.sleep);
      this.render();
      this.request({
        method: "SET_CUTOFF",
        cutoff: this.state.wake,
        bedCutoff: this.state.bed,
        sleepTarget: this.state.sleep,
      }).catch(() => {});
    },
    onDestroy() {
      offGesture();
    },
  })
);