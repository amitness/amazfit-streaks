import { drawTrendCard } from "../utils/wdraw.js";
import { setCutoffs } from "../utils/diary.js";

// Only redraw when this widget is actually on screen. A refresh call can
// arrive while the app page is foreground — drawing then would overlay the
// page with the widget's rows.
let visible = false;

function refreshHandler(cutoffs) {
  setCutoffs(cutoffs);
  if (!visible) return;
  drawTrendCard(false);
}

SecondaryWidget({
  build() {
    visible = true;
    drawTrendCard(false);
  },
  onResume() {
    visible = true;
    drawTrendCard(false);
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
});