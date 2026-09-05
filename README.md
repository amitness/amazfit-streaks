# amazfit-streaks

A Zepp OS application for daily health metric trends on Amazfit Active 2.


<p align="center">
  <img src="screenshots/app_on_watch.jpeg" alt="Amazfit Active 2 showing the app on the watch" width="50%">
</p>

## How It Works

The main screen shows six habits, one per row. Each row has an emoji for the habit, a number, and an arrow.

<p align="center">
  <img src="screenshots/app_page.png" alt="Trends screenshot" width="50%">
</p>


| Row | Habit | Counts when |
| --- | --- | --- |
| 🛏️ | Bedtime | You fall asleep between 6pm and the bedtime cutoff. Default 11pm. |
| ☀️ | Wake-up | You are awake by the wake cutoff. Default 6.30am. |
| 💤 | Sleep length | Total sleep is at least the sleep target (default 7 and a half hours). |
| 🏋️ | Gym | You log a workout of 10 minutes or more. Saturdays always count. |
| 🫀 | PAI | Streak counts days in a row the 7 day PAI rose, or fell. A flat day counts as a rise. |
| 🚶 | Move | Streak counts days in a row your activity score stayed at or above its 30 day baseline, or below it. The score is the average of steps and stand hours against their goals, capped at 100. |

> [!NOTE]
> The scores need 7 days of data to calibrate. Zepp only provides daily readings to start with, so the streaks and trends fill in over the first week.

**The number.** For most rows this is a streak. Green `+N` means the last N days in a row were hits. Red `-N` means they were all misses. Grey `0` means there is nothing to judge yet. If you have no data today, the streak anchors on yesterday instead of resetting. A day you never opened the app breaks the run.

PAI and Move are different. They have no hits or misses, so their numbers are trend runs. PAI is how many days in a row the number went up or down, where a flat day counts as up. Move is how many days in a row you were at or above your 30 day baseline, or below it.

**The arrow.** The arrow shows which way the week is heading. It is separate from the streak, and each row works it out slightly differently.

| Rows | ▲ | ▼ | • |
| --- | --- | --- | --- |
| 🛏️ ☀️ 💤 🏋️ | More hits than misses over 7 days | More misses than hits | Exactly balanced |
| 🫀 PAI | PAI rising or flat | PAI falling | Always ▲ or ▼ |
| 🚶 Move | At or above your 30 day baseline | Below your baseline | Nothing to judge yet |

The arrow uses a longer window than the streak, so they can disagree. `💤 +1 ▼` means you hit one day in a row, after a mostly missed week.

### Settings

Swipe up on the main screen to open the Cutoffs page. Swipe down to go back.

<p align="center">
  <img src="screenshots/settings.png" alt="Settings screenshot" width="50%">
</p>

The page sets the three deadlines the streaks are judged against. Every tap saves right away and the main screen redraws.

| Row | Sets | Default |
| --- | --- | --- |
| WAKE | The latest you can wake up and still count as a hit for ☀️ | 6.30am |
| BED | The latest you can fall asleep and still count as a hit for 🛏️, but no earlier than 6pm | 11pm |
| SLEEP | The minimum sleep you need for 💤 to count as a hit | 7 and a half hours |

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

### Setting the Default Device

The target device is set in `app.json` under `targets`. This project targets the round (`r`) and square (`s`) Amazfit Active 2 variants, both at 480px design width.

In the Simulator, pick the device model from the dropdown in the top bar before you launch it.

### Bridge Mode

Connect directly to a real device or the simulator for debugging without QR codes:

1. Enable Developer Bridge. On the Zepp App, go to Profile → Developer Mode → Bridge. On the Simulator, press the Bridge button in the top bar.
2. Run `zeus bridge` in the project root, then enter `connect`.

Once connected you can `install` or `uninstall` the app directly from the terminal.

## Build

Compile the `.zab` installation package:

```sh
zeus build
```

Output lands in `dist/` (for example `20001-Trends-2.40.0-*.zab`).

## Install on Device

1. Build the app (`zeus build`).
2. Open the Zepp app on your phone.
3. Use `zeus preview` to generate a QR code, then scan it to sideload the `.zab` onto the watch.

## Project Structure

```
app.js                 # App entry, extends BaseApp
app.json               # App manifest (permissions, targets, i18n)
app-side/              # Phone-side (companion) code
setting/               # Phone settings form (Zepp App)
page/gt/home/          # Main app page
page/gt/settings/      # On-watch Cutoffs page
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
| `zeus dev`        | Launch simulator and reload on changes |
| `zeus build`      | Build `.zab` for device install    |
| `zeus bridge`     | Connect to device/simulator for debugging |
| `zeus preview`    | Generate QR code for phone install |
| `zeus config`     | View/set CLI config (for example simulator host/port) |
| `zeus status`     | Show login and simulator connection status |
| `zeus prune --ip` | Remove intermediate build products |
