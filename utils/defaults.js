// Default cutoff values shared by the watch, widgets, app-side, and the
// phone settings form. No @zos imports: app-side and the settings page
// cannot load the storage-backed modules.
export const DEFAULT_BED_CUTOFF = 1380; // 23:00 in minutes from 0:00
export const DEFAULT_SLEEP_TARGET = 420; // 7h in minutes

const SUMMER_WAKE_CUTOFF = 420; // 07:00
const WINTER_WAKE_CUTOFF = 480; // 08:00
const MINUTES_PER_DAY = 1440;

export const WAKE_CUTOFF_KEY = "wakeCutoff";
export const BED_CUTOFF_KEY = "bedCutoff";
export const SLEEP_TARGET_KEY = "sleepTarget";

// Each cutoff's field name in the watch <-> phone payload and its storage
// key, which is the same on the watch and the phone.
export const CUTOFF_FIELDS = [
  { payloadField: "cutoff", storageKey: WAKE_CUTOFF_KEY },
  { payloadField: "bedCutoff", storageKey: BED_CUTOFF_KEY },
  { payloadField: "sleepTarget", storageKey: SLEEP_TARGET_KEY },
];

// Nepal has no daylight saving, so the wake default follows the calendar.
// November to February gets the extra hour; every other month is 7am.
export function defaultWakeCutoff(month = new Date().getMonth()) {
  const isWinter = month >= 10 || month <= 1; // Nov, Dec, Jan, Feb
  return isWinter ? WINTER_WAKE_CUTOFF : SUMMER_WAKE_CUTOFF;
}

/**
 * Parse a stored or sent value as minutes since 0:00.
 *
 * Args:
 *   value: Number or numeric string.
 *
 * Returns:
 *   The minutes as an integer, or null when missing or outside one day.
 */
export function parseMinutes(value) {
  const minutes = parseInt(value, 10);
  const isValid =
    Number.isFinite(minutes) && minutes >= 0 && minutes < MINUTES_PER_DAY;
  return isValid ? minutes : null;
}
