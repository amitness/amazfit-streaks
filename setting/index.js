// Phone settings page (Zepp App): wake-time cutoff for the sleep score.
// Values persist in settingsStorage and reach the watch via app-side.
AppSettingsPage({
  state: {
    props: {},
    hour: 6,
    minute: 30,
    bedHour: 23,
    bedMinute: 0,
    sleepHour: 7,
    sleepMinute: 30,
  },
  loadState(props) {
    this.state.props = props;
    const stored =
      parseInt(props.settingsStorage.getItem("wakeCutoff", "390"), 10) || 390;
    this.state.hour = Math.min(23, Math.max(0, Math.floor(stored / 60)));
    this.state.minute = Math.min(59, Math.max(0, stored % 60));
    const bed =
      parseInt(props.settingsStorage.getItem("bedCutoff", "1380"), 10) || 1380;
    this.state.bedHour = Math.min(23, Math.max(0, Math.floor(bed / 60)));
    this.state.bedMinute = Math.min(59, Math.max(0, bed % 60));
    const sleep =
      parseInt(props.settingsStorage.getItem("sleepTarget", "450"), 10) || 450;
    this.state.sleepHour = Math.min(23, Math.max(0, Math.floor(sleep / 60)));
    this.state.sleepMinute = Math.min(59, Math.max(0, sleep % 60));
  },
  persist() {
    this.state.props.settingsStorage.setItem(
      "wakeCutoff",
      String(this.state.hour * 60 + this.state.minute)
    );
    this.state.props.settingsStorage.setItem(
      "bedCutoff",
      String(this.state.bedHour * 60 + this.state.bedMinute)
    );
    this.state.props.settingsStorage.setItem(
      "sleepTarget",
      String(this.state.sleepHour * 60 + this.state.sleepMinute)
    );
  },
  setField(field, val, max) {
    const v = parseInt(val, 10);
    if (Number.isFinite(v) && v >= 0 && v <= max) {
      this.state[field] = v;
      this.persist();
    }
  },
  build(props) {
    this.loadState(props);
    return View(
      { style: { padding: "12px 20px" } },
      [
        Section(
          {},
          Text({
            style: { fontSize: "16px", bold: true },
            text: "Wake-up cutoff",
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "12px", color: "#666" },
            text: "Score counts days you woke at or before this time.",
          })
        ),
        Section(
          {},
          TextInput({
            label: "Hour (0-23)",
            value: String(this.state.hour),
            onChange: (val) => {
              this.setField("hour", val, 23);
            },
          })
        ),
        Section(
          {},
          TextInput({
            label: "Minute (0-59)",
            value: String(this.state.minute),
            onChange: (val) => {
              this.setField("minute", val, 59);
            },
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "16px", bold: true },
            text: "Bed-time cutoff",
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "12px", color: "#666" },
            text: "Score counts days you were in bed at or before this time.",
          })
        ),
        Section(
          {},
          TextInput({
            label: "Bed Hour (0-23)",
            value: String(this.state.bedHour),
            onChange: (val) => {
              this.setField("bedHour", val, 23);
            },
          })
        ),
        Section(
          {},
          TextInput({
            label: "Bed Minute (0-59)",
            value: String(this.state.bedMinute),
            onChange: (val) => {
              this.setField("bedMinute", val, 59);
            },
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "16px", bold: true },
            text: "Sleep-time target",
          })
        ),
        Section(
          {},
          Text({
            style: { fontSize: "12px", color: "#666" },
            text: "Score counts days you slept at least this long.",
          })
        ),
        Section(
          {},
          TextInput({
            label: "Sleep Hours (0-23)",
            value: String(this.state.sleepHour),
            onChange: (val) => {
              this.setField("sleepHour", val, 23);
            },
          })
        ),
        Section(
          {},
          TextInput({
            label: "Sleep Minutes (0-59)",
            value: String(this.state.sleepMinute),
            onChange: (val) => {
              this.setField("sleepMinute", val, 59);
            },
          })
        ),
      ]
    );
  },
});
