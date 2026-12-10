# Time Tracker

A responsive weekly time tracker built with React, TypeScript, Vite, and Material UI.
Entries are stored in this browser under the versioned `time-tracker:v1` local-storage
key; no account or backend is required. The initial week is seeded on first use.
Appearance follows the system setting by default and can be overridden with the
System, Light, and Dark control.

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
