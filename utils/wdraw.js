// Shared card drawing for secondary-widget + shortcut card.
// Minimal streak rows, anchored to the real card bounds.
import * as hmUI from "@zos/ui";
import { TITLE } from "./rowgeom.js";
import { setCutoffs, todayObject } from "./diary.js";
import { buildRows, createWidgetTracker, renderRows } from "./rows.js";
import { logToday } from "./log.js";

const tracker = createWidgetTracker();

function cardWidth() {
  try {
    return hmUI.getAppWidgetSize().w || 466;
  } catch (e) {
    return 466;
  }
}

export function drawTrendCard(compact) {
  tracker.clear();
  logToday();
  const rows = buildRows({ today: todayObject(new Date()) });

  // Shortcut card: compact by design (docs: cards are glanceable, max
  // 60% of screen height). Request max height, draw tight rows in
  // card-relative coords. Widget keeps the full-size layout below.
  if (compact === true) {
    const width = cardWidth();
    try {
      hmUI.setAppWidgetSize({ h: 270 });
    } catch (e) {
      // keep default height
    }
    renderRows(rows, tracker.track, { compact: true, width });
    return;
  }

  // Widget path: exact same geometry as the app page (single source).
  tracker.track(hmUI.createWidget(hmUI.widget.TEXT, TITLE));
  renderRows(rows, tracker.track, { compact: false });
}

/**
 * Build the lifecycle shared by the shortcut card and the secondary widget.
 *
 * Args:
 *   compact: True for the shortcut card layout, false for the full widget.
 *
 * Returns:
 *   The options object for AppWidget or SecondaryWidget.
 */
export function trendWidgetLifecycle(compact) {
  // Only redraw when the widget is actually on screen. A refresh call can
  // arrive while the app page is foreground — drawing then would overlay
  // the page with the widget's rows.
  let visible = false;

  function refreshHandler(cutoffs) {
    setCutoffs(cutoffs);
    if (!visible) return;
    drawTrendCard(compact);
  }

  return {
    build() {
      visible = true;
      drawTrendCard(compact);
    },
    onResume() {
      visible = true;
      drawTrendCard(compact);
    },
    onPause() {
      visible = false;
    },
    onInit() {
      try {
        getApp()._options.globalData.messaging.onCall(refreshHandler);
      } catch (e) {
        // messaging not ready: rely on build/onResume
      }
    },
    onDestroy() {
      try {
        getApp()._options.globalData.messaging.offOnCall(refreshHandler);
      } catch (e) {
        // already gone
      }
    },
  };
}
