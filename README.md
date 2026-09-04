# Trends

Weekly habit scores for Amazfit Active 2 — a Zepp OS application.

## Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [Zeus CLI](https://docs.zepp.com/docs/guides/tools/cli/) — Zepp OS command-line toolset

## Setup

```sh
npm install
```

## Development

Run the app in the simulator:

```sh
zeus dev
```

This launches the device simulator, watches for file changes, and hot-reloads on edit.

### Setting the Default Device

The target device is configured in `app.json` under `targets`. This project targets both round (`r`) and square (`s`) Amazfit Active 2 variants with a 480px design width.

In the **Simulator**, select the device model from the dropdown in the top bar before launching the Device Simulator.

### Bridge Mode

Connect directly to a real device or the simulator for debugging without QR codes:

1. Enable Developer Bridge on the Zepp App (Profile → Developer Mode → Bridge) or on the Simulator (Bridge button in top bar).
2. Run `zeus bridge` in the project root, then enter `connect`.

Once connected you can `install` or `uninstall` the app directly from the terminal.

## Build

Compile the `.zab` installation package:

```sh
zeus build
```

Output lands in `dist/` (e.g. `20001-Trends-2.40.0-*.zab`).

## Install on Device

1. Build the app (`zeus build`).
2. Open the Zepp app on your phone.
3. Use `zeus preview` to generate a QR code, then scan it to sideload the `.zab` onto the watch.

## Project Structure

```
app.js                 # App entry — extends BaseApp
app.json               # App manifest (permissions, targets, i18n)
app-side/              # Phone-side (companion) code
setting/               # Settings page
page/gt/home/          # Main watch face pages
secondary-widget/      # Secondary widget
app-widget/            # App widget
utils/                 # Shared utilities
  diary.js             #   Habit diary
  scores.js            #   Score calculations
  wdraw.js             #   Watch drawing helpers
  rowgeom.js           #   Row geometry helpers
dist/                  # Build output (git-ignored)
```

## Key Commands

| Command           | Purpose                            |
| ----------------- | ---------------------------------- |
| `zeus dev`        | Launch simulator + hot reload      |
| `zeus build`      | Build `.zab` for device install    |
| `zeus bridge`     | Connect to device/simulator for debugging |
| `zeus preview`    | Generate QR code for phone install |
| `zeus config`     | View/set CLI config (e.g. simulator host/port) |
| `zeus status`     | Show login & simulator connection status |
| `zeus prune --ip` | Remove intermediate build products |
