# Time Tracker

A responsive weekly time tracker built with React, TypeScript, Vite, and Material UI.
Entries are stored in this browser under the versioned `time-tracker:v1` local-storage
key; no account or backend is required. The initial week is seeded on first use.
Appearance follows the system setting by default and can be overridden with the
System, Light, and Dark control. Dates use `DD/MM/YYYY`, except in weekly grid
headers (`Dec 9`) and day-list headings (`Monday, December 7`).

On desktop (900 px and wider), the default week grid shows every project and
Monday–Sunday columns. The grid uses the full available width and scrolls
horizontally when the columns do not fit, keeping project labels pinned on the left.
When the week summary starts scrolling out of view, it is replaced by a compact bar
pinned to the top with the week, missing and weekday totals, week navigation, and
**Log today**. Hours still missing is 42 h minus the weekday total, so every hour
change updates the summary.
Use **Hide weekends** / **Show weekends** to toggle Saturday and Sunday columns;
the choice is remembered in this browser.
Use the small copy icons to clone a whole day (in the day header) or a single entry
to the next calendar day, in both the week grid and the day list. Copies keep
project, activity, hours, and comment (including entries on inactive projects),
and a copy that would push the next day over 24 h is rejected.
Choose **Add time** in a cell to enter hours and an activity,
then **Save** (or press Enter). The activity defaults to the most recent earlier
entry for that project, including previous weeks; hours are never copied. If that
day has multiple entries, its last-listed activity is suggested. Existing entries
can be edited or deleted directly from the grid; inactive projects remain visible
but cannot receive new entries. Daily totals show progress against the weekday
reference. **Day list** restores the original layout, which is always used on
mobile and tablet.

Every day shows its entered hours in both views, with the remaining weekday
hours in parentheses: `5h (-3.4)`. At exactly the 8.4-hour reference, only the
entered hours are shown (`8.4h`); above it, the surplus is added (`8.7h (+0.3)`).
Weekends always show entered hours only.
Counters retain exact decimal precision so small shortfalls are not rounded to zero.
Today's whole grid column (and its day-list card) has a tinted background, and
weekdays below reference are highlighted.
The grid repeats these live counters in its column headers and daily-total footer.

## Requirements

- Node.js and npm

## Run locally

From the project directory:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite in your browser.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check the project and create a production build in `dist/`. |
| `npm run preview` | Serve the production build locally for preview. |

## Deploy to GitHub Pages

In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
Push to `main` or run **Deploy to GitHub Pages** manually from the Actions tab.
The workflow builds with Node.js 24 and publishes `dist/` to
<https://bernatcg.github.io/lda-ux/>.

Vite uses `/lda-ux/` for the asset base. To check a production build locally,
run `npm run build` and `npm run preview`, then open `/lda-ux/` on the preview server.

## Project structure

```text
src/
  data/         Time-entry catalogs, seed data, validation, and local storage
  hooks/        Notification provider
  theme/        MUI theme, color mode, and component customizations
  TimeTrackerApp.tsx
  main.tsx
```

## Technology

- React and TypeScript
- Vite
- Material UI and MUI X Date Pickers
- Day.js
