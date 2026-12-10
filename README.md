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
**Add time today**. Hours still missing is the sum of each weekday's shortfall
against 8.4 h, and every hour change updates the summary.
Use the **Show weekends** switch to toggle Saturday and Sunday columns;
the choice is remembered in this browser. A legend above the grid explains the
column colours (today, hours missing, weekend).
Use the small copy icons to clone a whole day (in the day header) or a single entry
to the next calendar day, in both the week grid and the day list; tooltips name the
target day. Copies keep project, activity, hours, and comment (including entries on
inactive projects), and a copy that would push the next day over 24 h is rejected.
Choose **Add time** in a cell: hours are pre-filled (and selected) with what is still
missing that day, and the activity carries over from the most recent earlier entry
for that project (or, failing that, any project). Press Enter to save or Esc to cancel.
The **Add time** dialog likewise pre-selects the last-used project, its activity, and
the day's missing hours. Click an entry to edit it. Deleting (from the grid, the day
list, or the edit dialog) happens immediately and can be undone from the notification,
as can copies. Inactive projects remain visible but cannot receive new entries.
**Day list** restores the original layout, which is always used on
mobile and tablet. There, **Add time today** first scrolls today's card to just below the
sticky header (switching to the current week if needed) before opening the form.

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
