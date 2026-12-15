import { BaseSideService } from "@zeppos/zml/base-side";
import { settingsLib } from "@zeppos/zml/base-side";
import {
  BED_CUTOFF_KEY,
  CUTOFF_FIELDS,
  DEFAULT_BED_CUTOFF,
  DEFAULT_SLEEP_TARGET,
  SLEEP_TARGET_KEY,
  WAKE_CUTOFF_KEY,
  parseMinutes,
} from "../utils/defaults.js";

function readMinutes(key, fallback) {
  const minutes = parseMinutes(settingsLib.getItem(key, ""));
  return minutes === null ? fallback : minutes;
}

// The wake cutoff is seasonal on the watch, so an unset phone value is sent
// as null and the watch falls back to its own default. Bed and sleep defaults
// are fixed.
function getCutoffs() {
  return {
    cutoff: readMinutes(WAKE_CUTOFF_KEY, null),
    bedCutoff: readMinutes(BED_CUTOFF_KEY, DEFAULT_BED_CUTOFF),
    sleepTarget: readMinutes(SLEEP_TARGET_KEY, DEFAULT_SLEEP_TARGET),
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
        CUTOFF_FIELDS.forEach(({ payloadField, storageKey }) => {
          if (typeof req[payloadField] !== "number") return;
          const minutes = parseMinutes(req[payloadField]);
          if (minutes !== null) settingsLib.setItem(storageKey, String(minutes));
        });
        res(null, { ok: true });
        // Broadcast the saved settings so widgets update their cached
        // LocalStorage instances right away.
        this.call(getCutoffs());
      }
      if (req.method === "RESET_CUTOFF") {
        CUTOFF_FIELDS.forEach(({ storageKey }) => {
          settingsLib.removeItem(storageKey);
        });
        res(null, { ok: true });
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
