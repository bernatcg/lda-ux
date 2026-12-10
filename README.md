# LDA UX

A browser-based dashboard built with React, TypeScript, Vite, and Material UI.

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
  components/   Dashboard layout and employee list, detail, and form views
  data/         Employee model, validation, and localStorage-backed data operations
  hooks/        Dialog and notification providers
  theme/        Material UI theme and component customizations
  CrudDashboard.tsx
  main.tsx
```

## Technology

- React and TypeScript
- Vite
- Material UI, including MUI X Data Grid and Date Pickers
- React Router
- Day.js