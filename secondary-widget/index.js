import { drawTrendCard } from "../utils/wdraw.js";

function refreshHandler() {
  drawTrendCard(false);
}

SecondaryWidget({
  build() {
    drawTrendCard(false);
  },
  onResume() {
    drawTrendCard(false);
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