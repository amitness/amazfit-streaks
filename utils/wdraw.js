// Shared card drawing for secondary-widget + shortcut card.
// Minimal streak rows, anchored to the real card bounds.
import * as hmUI from "@zos/ui";
import { Pai } from "@zos/sensor";
import { TITLE } from "./rowgeom.js";
import { todayObject } from "./diary.js";
import { buildRows, renderRows } from "./rows.js";
import { logToday } from "./log.js";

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
  logToday();
  const today = todayObject(new Date());

  let width = 466;
  try {
    width = hmUI.getAppWidgetSize().w || width;
  } catch (e) {
    // keep default
  }
  const size = cardSize(width);

  const rows = buildRows({
    today,
    getPaiWeek: () => {
      try {
        return new Pai().getLastWeek() || [];
      } catch (e) {
        // sensor unavailable in this runtime: no trend
        return [];
      }
    },
  });

  // Shortcut card: compact by design (docs: cards are glanceable, max
  // 60% of screen height). Request max height, draw tight rows in
  // card-relative coords. Widget keeps the full-size layout below.
  if (compact === true) {
    try {
      hmUI.setAppWidgetSize({ h: 270 });
    } catch (e) {
      // keep default height
    }
    renderRows(rows, track, { compact: true, width: size.w });
    return;
  }

  // Widget path: exact same geometry as the app page (single source).
  track(hmUI.createWidget(hmUI.widget.TEXT, TITLE));
  renderRows(rows, track, { compact: false });
}