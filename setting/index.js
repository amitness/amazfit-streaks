// Phone settings page (Zepp App): wake-time cutoff for the sleep score.
// Values persist in settingsStorage and reach the watch via app-side.
AppSettingsPage({
  state: {
    props: {},
    hour: 6,
    minute: 30,
  },
  loadState(props) {
    this.state.props = props;
    const stored =
      parseInt(props.settingsStorage.getItem("wakeCutoff", "390"), 10) || 390;
    this.state.hour = Math.min(23, Math.max(0, Math.floor(stored / 60)));
    this.state.minute = Math.min(59, Math.max(0, stored % 60));
  },
  persist() {
    this.state.props.settingsStorage.setItem(
      "wakeCutoff",
      String(this.state.hour * 60 + this.state.minute)
    );
  },
  setHour(val) {
    const h = parseInt(val, 10);
    if (Number.isFinite(h) && h >= 0 && h <= 23) {
      this.state.hour = h;
      this.persist();
    }
  },
  setMinute(val) {
    const m = parseInt(val, 10);
    if (Number.isFinite(m) && m >= 0 && m <= 59) {
      this.state.minute = m;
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
              this.setHour(val);
            },
          })
        ),
        Section(
          {},
          TextInput({
            label: "Minute (0-59)",
            value: String(this.state.minute),
            onChange: (val) => {
              this.setMinute(val);
            },
          })
        ),
      ]
    );
  },
});
