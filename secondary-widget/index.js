import { drawTrendCard } from "../utils/wdraw.js";

SecondaryWidget({
  build() {
    drawTrendCard(false);
  },
  onResume() {
    drawTrendCard(false);
  },
});
