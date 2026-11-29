# amazfit-streaks

A Zepp OS app for the Amazfit Active 2. It turns five daily habits into streaks.

<p align="center">
  <img src="screenshots/app_on_watch.jpeg" alt="Amazfit Active 2 showing the app on the watch" width="50%">
</p>

## How it works

The main screen has one row per habit: an emoji, a number, and an arrow.

<p align="center">
  <img src="screenshots/app_page.png" alt="Main screen with five rows of streaks" width="50%">
</p>

| Row | Habit | Counts when |
| --- | --- | --- |
| 🛏️ | Bedtime | You fall asleep between 6pm and the bedtime cutoff, 11pm by default. |
| ☀️ | Wake-up | You are awake by the wake cutoff, 7am by default. |
| 💤 | Sleep length | Total sleep reaches the sleep target, 7 hours by default. |
| 🏋️ | Gym | You log a workout of 10 minutes or more. Saturdays always count. |
| 🚶 | Move | Days in a row your activity score stayed at or above its 30-day median, or below it. The score is the average of steps and stand hours against their goals, capped at 100. |

> [!NOTE]
> Zepp only gives today's reading, so there is no history on day one. The numbers fill in over the first week.

The number is a streak. Green `+N` means the last N days were all hits; red `-N` means they were all misses. Grey `0` means there is nothing to judge yet. If today has no data, the streak anchors on yesterday instead of resetting. A past day with no logged data breaks the run.

Move is different. It has no hits or misses, so its number is a trend run: how many days in a row you were at or above your 30-day median, or below it.

The arrow covers a different window than the number, so the two can disagree. `💤 +1 ▼` means one hit in a row after a mostly missed week.

| Rows | ▲ | ▼ | • |
| --- | --- | --- | --- |
| 🛏️ ☀️ 💤 🏋️ | More hits than misses over 7 days | More misses than hits | Exactly balanced |
| 🚶 Move | The run is at or above the median | The run is below the median | Nothing to judge yet |

For the four habit rows, the arrow looks at 7 days and the streak looks at the whole history. For Move, the arrow is the direction of the same run the number counts.

### Settings

Tap SET in the top right of the main screen, or swipe up, to open the Cutoffs page. Swipe down to go back.

<p align="center">
  <img src="screenshots/settings.png" alt="Cutoffs page with wake, bed, and sleep rows" width="50%">
</p>

The page sets the three deadlines the streaks are judged against. Every tap saves right away, and the main screen redraws when you return.

| Row | Sets | Default |
| --- | --- | --- |
| WAKE | The latest you can wake up and still count as a hit for ☀️ | 7am |
| BED | The latest you can fall asleep and still count as a hit for 🛏️, but no earlier than 6pm | 11pm |
| SLEEP | The minimum sleep you need for 💤 to count as a hit | 7 hours |

Each row has an hour button (plus or minus one hour) and a minute button (plus or minus five minutes).

## Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [Zeus CLI](https://docs.zepp.com/docs/guides/tools/cli/), the Zepp OS command-line toolset

## Setup

```sh
npm install
```

## Development

Run the app in the simulator:

```sh
zeus dev
```

This opens the device simulator, watches for file changes, and reloads on edit.

### Setting the default device

The target device is set in `app.json` under `targets`. This project targets the round (`r`) and square (`s`) Amazfit Active 2 variants, both at 480px design width.

In the Simulator, pick the device model from the dropdown in the top bar before you launch it.

### Bridge mode

Connect directly to a real device or the simulator for debugging without QR codes:

1. Enable Developer Bridge. On the Zepp App, go to Profile → Developer Mode → Bridge. On the Simulator, press the Bridge button in the top bar.
2. Run `zeus bridge` in the project root, then enter `connect`.

Once connected you can `install` or `uninstall` the app directly from the terminal.

## Build

Compile the `.zab` installation package:

```sh
zeus build
```

Output lands in `dist/` (for example `20001-Trends-2.41.0-*.zab`).

## Install on device

1. Build the app (`zeus build`).
2. Open the Zepp app on your phone.
3. Use `zeus preview` to generate a QR code, then scan it to sideload the `.zab` onto the watch.

## Project structure

```
app.js                 # App entry, extends BaseApp
app.json               # App manifest (permissions, targets, i18n)
app-side/              # Phone-side code (settings sync, widget refresh)
setting/               # Phone settings form (Zepp App)
page/gt/home/          # Main app page
page/gt/settings/      # On-watch Cutoffs page
secondary-widget/      # Secondary widget
app-widget/            # App widget
utils/                 # Shared utilities
  diary.js             #   Habit log, streaks, cutoffs
  log.js               #   Daily sensor logging
  rows.js              #   Row data and rendering
  rowgeom.js           #   Screen geometry and colors
  wdraw.js             #   Widget card drawing
dist/                  # Build output (git-ignored)
```

## Key commands

| Command           | Purpose                            |
| ----------------- | ---------------------------------- |
| `zeus dev`        | Launch simulator and reload on changes |
| `zeus build`      | Build `.zab` for device install    |
| `zeus bridge`     | Connect to device/simulator for debugging |
| `zeus preview`    | Generate QR code for phone install |
| `zeus config`     | View/set CLI config (for example simulator host/port) |
| `zeus status`     | Show login and simulator connection status |
| `zeus prune --ip` | Remove intermediate build products |
