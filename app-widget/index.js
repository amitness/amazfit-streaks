import { drawTrendCard } from "../utils/wdraw.js";

function refreshHandler() {
  drawTrendCard(true);
}

AppWidget({
  build() {
    drawTrendCard(true);
  },
  onResume() {
    drawTrendCard(true);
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