// Single geometry source for the app page AND the full-size widget.
// px() adapts to the real screen, so one definition serves round + square.
import * as hmUI from "@zos/ui";
import { getText } from "@zos/i18n";
import { getDeviceInfo } from "@zos/device";
import { px } from "@zos/utils";

let screenWidth = 466;
try {
  screenWidth = getDeviceInfo().width || 466;
} catch (e) {
  // keep default
}

export const DEVICE_WIDTH = screenWidth;

export const TITLE = {
  x: px(30),
  y: px(26),
  w: DEVICE_WIDTH - px(60),
  h: px(18),
  color: 0x999999,
  text_size: px(16),
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
  text_style: hmUI.text_style.NONE,
  text: getText("insightsTitle"),
};

export const ROW = {
  emojiW: px(64),
  numW: px(90),
  trendW: px(64),
  gap: px(10),
  lineH: px(64),
  emojiSize: px(54),
  numSize: px(40),
  trendSize: px(34),
};

export const COLORS = {
  active: 0x34e073,
  dead: 0x777777,
  bad: 0xfc6950,
};

export function rowY(i) {
  return px(50) + i * px(80);
}
