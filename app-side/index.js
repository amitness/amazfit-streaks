import { BaseSideService } from "@zeppos/zml/base-side";
import { settingsLib } from "@zeppos/zml/base-side";

function getCutoff() {
  const v = parseInt(settingsLib.getItem("wakeCutoff", "390"), 10);
  return Number.isFinite(v) && v >= 0 && v < 1440 ? v : 390;
}

AppSideService(
  BaseSideService({
    onInit() {},
    onRequest(req, res) {
      if (req.method === "GET_CUTOFF") {
        res(null, { cutoff: getCutoff() });
      }
    },
    onSettingsChange() {
      this.call({ cutoff: getCutoff() });
    },
    onRun() {},
    onDestroy() {},
  })
);
