# amazfit-streaks

A Zepp OS app for the Amazfit Active 2 that turns five daily habits into streaks.

<p align="center">
  <img src="screenshots/app_on_watch.jpeg" alt="Amazfit Active 2 showing the app on the watch" width="50%">
</p>

It tracks your bedtime, wake-up time, sleep length, gym and daily movement using the data your watch already collects. You don't need to log anything by hand.

## Usage
Open the app on your watch. You will see one row per habit with an emoji, a number and an arrow.

<p align="center">
  <img src="screenshots/app_page.png" alt="Main screen with five rows of streaks" width="50%">
</p>

Each row counts as a hit for the day when:
- 🛏️ **Bedtime**: You fall asleep between 6pm and the bedtime cutoff (11pm by default).
- ☀️ **Wake-up**: You are awake by the wake cutoff. It's 8am from November to February and 7am for the rest of the year.
- 💤 **Sleep length**: You sleep at least the sleep target (7 hours by default).
- 🏋️ **Gym**: You log a workout of 10 minutes or more. Saturdays always count.
- 🚶 **Move**: This one has no hits or misses. It tracks whether your activity score is at or above its 30-day median. The score is the average of your steps and stand hours against their goals, capped at 100.

> [!NOTE]
> Zepp only gives today's reading, so there is no history on the first day. The numbers fill in over the first week.

### Reading the number
The number is your streak.
- Green `+N` means you hit the habit on each of the last N days.
- Red `-N` means you missed it on each of the last N days.
- Grey `0` means there is nothing to judge yet.

If today has no data yet, the streak counts from yesterday instead of resetting. A past day with no data breaks the streak.

For Move, the number is how many days in a row you were at or above your 30-day median, or below it.

### Reading the arrow
The arrow looks at a shorter window than the number, so the two can disagree. For example, `💤 +1 ▼` means you hit your sleep target last night after missing it for most of the week.

- For 🛏️ ☀️ 💤 🏋️, the arrow looks at the last 7 days. `▲` means more hits than misses, `▼` means more misses than hits and `•` means they are equal.
- For 🚶, the arrow shows the direction of the current run. `▲` means you are at or above the median, `▼` means below and `•` means there is nothing to judge yet.

### Changing the cutoffs
Tap SET in the top right of the main screen, or swipe up, to open the Cutoffs page. Swipe down to go back.

<p align="center">
  <img src="screenshots/settings.png" alt="Cutoffs page with wake, bed, and sleep rows" width="50%">
</p>

There are three cutoffs that the streaks are checked against:
1. **WAKE**: The latest you can wake up for ☀️ to count. It's 8am from November to February and 7am otherwise.
2. **BED**: The latest you can fall asleep for 🛏️ to count, but no earlier than 6pm. It's 11pm by default.
3. **SLEEP**: The minimum sleep you need for 💤 to count. It's 7 hours by default.

Each row has an hour button to change it by one hour and a minute button to change it by five minutes. Every tap is saved right away and the main screen updates when you go back.

If you change WAKE by hand, it stops following the season. Tap "Reset to defaults" to reset all three cutoffs and make WAKE follow the season again.

## Development
You need [Node.js](https://nodejs.org/) v16+ and the [Zeus CLI](https://docs.zepp.com/docs/guides/tools/cli/) installed.

1. Clone the repo and install the dependencies.
    ```shell
    git clone https://github.com/amitness/amazfit-streaks
    cd amazfit-streaks
    npm install
    ```

2. Run the app in the simulator. It reloads when you edit a file.
    ```shell
    zeus dev
    ```
    In the simulator, pick the Amazfit Active 2 from the dropdown in the top bar before launching it. The app targets both the round (`r`) and square (`s`) variants, as set under `targets` in `app.json`.

3. To debug on a real watch without QR codes, turn on the Developer Bridge. On the Zepp app, go to Profile → Developer Mode → Bridge. On the simulator, press the Bridge button in the top bar. Then run `zeus bridge` and enter `connect`. You can now `install` or `uninstall` the app from the terminal.

## Install on your watch
1. Build the `.zab` package. It's saved in `dist/`, e.g. `20001-Trends-2.41.0-*.zab`.
    ```shell
    zeus build
    ```

2. Generate a QR code.
    ```shell
    zeus preview
    ```

3. Open the Zepp app on your phone and scan the QR code to install the app on your watch.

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
  defaults.js          #   Cutoff defaults, seasonal wake rule
  diary.js             #   Habit log, streaks, cutoffs
  log.js               #   Daily sensor logging
  rows.js              #   Row data and rendering
  rowgeom.js           #   Screen geometry and colors
  wdraw.js             #   Widget card drawing
dist/                  # Build output (git-ignored)
```

Other useful commands:
- `zeus config`: View or set the CLI config, e.g. the simulator host and port.
- `zeus status`: Show your login and simulator connection status.
- `zeus prune --ip`: Remove intermediate build files.
