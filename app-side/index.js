import { BaseSideService } from "@zeppos/zml/base-side";
import { settingsLib } from "@zeppos/zml/base-side";

function readCutoff(key, def) {
  const v = parseInt(settingsLib.getItem(key, String(def)), 10);
  return Number.isFinite(v) && v >= 0 && v < 1440 ? v : def;
}

function getCutoffs() {
  return {
    cutoff: readCutoff("wakeCutoff", 420),
    bedCutoff: readCutoff("bedCutoff", 1380),
    sleepTarget: readCutoff("sleepTarget", 420),
  };
}

AppSideService(
  BaseSideService({
    onInit() {},
    onCall(req) {
      if (req && req.method === "WIDGET_REFRESH") {
        this.call({
          method: "WIDGET_REFRESH",
          cutoff: req.cutoff,
          bedCutoff: req.bedCutoff,
          sleepTarget: req.sleepTarget,
        });
      }
    },
    onRequest(req, res) {
      if (req.method === "GET_CUTOFF") {
        res(null, getCutoffs());
      }
      if (req.method === "SET_CUTOFF") {
        if (typeof req.cutoff === "number") {
          const v = parseInt(req.cutoff, 10);
          if (Number.isFinite(v) && v >= 0 && v < 1440) {
            settingsLib.setItem("wakeCutoff", String(v));
          }
        }
        if (typeof req.bedCutoff === "number") {
          const v = parseInt(req.bedCutoff, 10);
          if (Number.isFinite(v) && v >= 0 && v < 1440) {
            settingsLib.setItem("bedCutoff", String(v));
          }
        }
        if (typeof req.sleepTarget === "number") {
          const v = parseInt(req.sleepTarget, 10);
          if (Number.isFinite(v) && v >= 0 && v < 1440) {
            settingsLib.setItem("sleepTarget", String(v));
          }
        }
        res(null, { ok: true });
        // Broadcast the saved settings so widgets update their cached
        // LocalStorage instances right away.
        this.call(getCutoffs());
      }
    },
    onSettingsChange() {
      this.call(getCutoffs());
    },
    onRun() {},
    onDestroy() {},
  })
);