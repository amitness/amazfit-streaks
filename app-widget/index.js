import { drawTrendCard } from "../utils/wdraw.js";

AppWidget({
  build() {
    drawTrendCard(true);
  },
  onResume() {
    drawTrendCard(true);
  },
});
