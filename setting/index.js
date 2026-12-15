// Phone settings page (Zepp App): wake-time cutoff for the sleep score.
// Values persist in settingsStorage and reach the watch via app-side.
import {
  BED_CUTOFF_KEY,
  DEFAULT_BED_CUTOFF,
  DEFAULT_SLEEP_TARGET,
  SLEEP_TARGET_KEY,
  WAKE_CUTOFF_KEY,
  defaultWakeCutoff,
  parseMinutes,
} from "../utils/defaults.js";

const SECTIONS = [
  {
    kind: "wake",
    storageKey: WAKE_CUTOFF_KEY,
    getDefault: defaultWakeCutoff,
    title: "Wake-up cutoff",
    description: "Score counts days you woke at or before this time.",
    hourLabel: "Hour (0-23)",
    minuteLabel: "Minute (0-59)",
  },
  {
    kind: "bed",
    storageKey: BED_CUTOFF_KEY,
    getDefault: () => DEFAULT_BED_CUTOFF,
    title: "Bed-time cutoff",
    description: "Score counts days you were in bed at or before this time.",
    hourLabel: "Bed Hour (0-23)",
    minuteLabel: "Bed Minute (0-59)",
  },
  {
    kind: "sleep",
    storageKey: SLEEP_TARGET_KEY,
    getDefault: () => DEFAULT_SLEEP_TARGET,
    title: "Sleep-time target",
    description: "Score counts days you slept at least this long.",
    hourLabel: "Sleep Hours (0-23)",
    minuteLabel: "Sleep Minutes (0-59)",
  },
];

AppSettingsPage({
  state: {
    props: {},
    // kind -> {hour, minute}
    values: {},
  },
  loadState(props) {
    this.state.props = props;
    SECTIONS.forEach(({ kind, storageKey, getDefault }) => {
      const stored = parseMinutes(props.settingsStorage.getItem(storageKey));
      const minutes = stored === null ? getDefault() : stored;
      this.state.values[kind] = {
        hour: Math.floor(minutes / 60),
        minute: minutes % 60,
      };
    });
  },
  // Save only the section being edited. Writing all three would turn the
  // seasonal wake default into a fixed override.
  setField(section, unit, input, max) {
    const value = parseInt(input, 10);
    if (!(Number.isFinite(value) && value >= 0 && value <= max)) return;
    const current = this.state.values[section.kind];
    current[unit] = value;
    this.state.props.settingsStorage.setItem(
      section.storageKey,
      String(current.hour * 60 + current.minute)
    );
  },
  build(props) {
    this.loadState(props);
    const children = [];
    SECTIONS.forEach((section) => {
      const current = this.state.values[section.kind];
      children.push(
        Section(
          {},
          Text({
            style: { fontSize: "16px", bold: true },
            text: section.title,
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "12px", color: "#666" },
            text: section.description,
          })
        ),
        Section(
          {},
          TextInput({
            label: section.hourLabel,
            value: String(current.hour),
            onChange: (input) => this.setField(section, "hour", input, 23),
          })
        ),
        Section(
          {},
          TextInput({
            label: section.minuteLabel,
            value: String(current.minute),
            onChange: (input) => this.setField(section, "minute", input, 59),
          })
        )
      );
    });
    return View({ style: { padding: "12px 20px" } }, children);
  },
});
