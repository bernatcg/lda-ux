# Time tracker implementation plan

[Academy brief](https://github.com/R4ffi/lda-ux/blob/main/TASK.md) · Budget: about 3 hours 45 minutes · Submit by December 16 at 17:00

## 1. Product decision

Make the **week** the home screen and the **day** the starting point for adding time. On Fridays, Lisa should be able to scan the gaps and fill them without repeatedly selecting dates. On her phone, she should be able to log a meeting without opening a day first. Use one responsive screen and one entry form rather than separate desktop and mobile flows.

| Laptop | Phone |
|---|---|
| Put the week range, Previous/Next/This week controls, and week status above a compact Monday–Sunday list. Each day shows its total, entries, and a date-specific add action. Show the difference from 8.4 h on weekdays only. | Keep the missing-hours figure and **Log today** near the top. Stack the same day sections without sideways scrolling. Open the entry form full-screen with Save and Cancel easy to reach. |
| Offer **Log remaining** on short days. It prefills the date and gap but never chooses the project or activity. Keep a plain **Add time** action available, including on days over target. | **Log today** uses the actual local date even when browsing an older week. Include a **Yesterday** shortcut alongside the date field on both layouts. |
| Make the inactive Omega booking easy to spot with a text label and a visible Edit action. | Use the same labels and actions on entry cards; do not hide corrections behind swipes or icon-only controls. |

Use descriptive labels, visible keyboard focus, sufficient contrast, and touch targets with clear spacing. On submit, send focus to the first invalid field. On dialog close, return focus to the trigger or to the day heading if that trigger was deleted. Announce saves, deletions, and errors without relying on color.

Support **light and dark themes** on laptop and phone. Follow the device preference by default and put a keyboard-accessible appearance control in the header with **System**, **Light**, and **Dark** options. Remember the selection across reloads; changing it must not reset the displayed week or saved entries.

**Leave out:** timers, bulk entry, reports, project administration, accounts, and sync. They do not help enough with the five live scenarios to justify the extra UI.

## 2. Rules and acceptance criteria

### Entries and corrections

- Require date, project, activity, and hours; comment is optional. On submit, keep the form open with entered values intact if validation or persistence fails.
- Hours must be finite and strictly greater than zero. All entries on the same local calendar date together may total **at most 24 h**. Use decimal-safe sums; do not validate against a rounded display. For an edit, exclude the original entry from the destination day's sum, including when moving the entry to a different date. Show the remaining allowance in a validation error. Exactly 24 h is valid.
- New entries and project replacements offer only active projects. Existing inactive entries stay visible. In edit mode, show the original inactive project as the current assignment, not a selectable option. Lisa can keep it while editing other fields, replace it with an active project, or delete the entry. A project-only correction must preserve the date, activity, hours, and comment.
- Confirm deletion with the date, project, and hours before removing the entry. After saving or deleting, refresh the affected day and week totals without a reload. After saving an entry outside the displayed week, show its destination week.

### Week status

- A week starts Monday. Each weekday has an **8.4 h reference**, not a minimum or cap. Show a text status per day: hours missing, on target, or hours over. Weekend entries are allowed and count toward their own 24 h daily limit, but weekends have no target.
- Answer S5 with **hours still missing**: add each weekday's positive shortfall. A surplus on Tuesday does not fill a gap on Wednesday. Also show the **weekday total vs. 42 h** with its net difference, using a distinct label so it cannot be confused with hours still missing. Weekend hours do not affect either comparison.
- Fresh seed checkpoint: Monday 8.4 h, Tuesday 10 h (**1.6 h over**), Wednesday through Friday 0 h. The summary shows **25.2 h still missing** and **18.4 of 42 h logged (23.6 h below reference)**. A fully seeded prior week shows 0 h missing and 42 of 42 h.

### Seed and storage

- Use the brief's exact project and customer labels: Alpha – Intranet Relaunch (Contoso AG), Beta – CRM Integration (Fabrikam Ltd), Gamma – Cloud Migration (Northwind), Delta – Data Platform (Tailwind Traders), Internal – Training and Internal – Administration (both isolutions). Omega – Legacy Support (Adventure Works) is inactive; the other six are active. Activities: Development, Meeting, Consulting, Requirements Engineering, Testing, Project Management, and Travel.
- On first use, generate the prior three full Monday-to-Friday weeks, exactly 8.4 h per weekday across 2–4 distinct projects each day. Seed the current Monday with 8.4 h and Tuesday with 4 h of valid work plus a separate 6 h Omega entry intended for Beta. Leave Wednesday through Friday empty. Anchor dates to the local week at first use, store them as `YYYY-MM-DD`, and never shift or regenerate saved entries on reload or week rollover.
- Use a single versioned `localStorage` key. Seed only when the key is absent; a saved empty list is valid. Show a brief loading state while initializing, without artificial delay. Empty days keep an add action; a wholly empty week explains that no time has been logged and keeps week navigation and logging available.
- For unavailable storage or invalid saved data, show a clear load error and **Retry**; do not silently replace data with a fresh seed. If a save or delete fails, leave the last successfully saved data visible and report the failure without clearing the form or claiming success. Do not add a failure toggle.

## 3. Build order

**Starting point:** The React/TypeScript/Vite scaffold is already in place. `src/main.tsx` mounts `CrudDashboard.tsx`, whose hash routes and fallback open the Employees example. The example uses its own `employees-store` key. Keep MUI, `AppTheme`, `CssBaseline`, and the existing notification provider. Use the same MUI X `DatePicker` and Day.js adapter already used in `EmployeeForm.tsx`. No new UI library, backend, or simulated API.

1. **Replace the Employees shell (25 min).** In `src/main.tsx`, replace `CrudDashboard` with a `TimeTrackerApp` that renders a single week screen at the app URL. Carry over `AppTheme`, `CssBaseline`, `NotificationsProvider`, and the picker and form-input theme overrides. Use a simple MUI `Container` and header instead of the sidebar and breadcrumbs. Remove `CrudDashboard.tsx`, the five `Employee*.tsx` components, `src/data/employees.ts`, and dashboard-only layout/sidebar helpers with no remaining callers. Remove unused theme exports and dependencies alongside their callers (React Router, MUI X Data Grid, and Date Pickers Pro after removing its type-only augmentation); keep the community Date Pickers package and Day.js. Update `package.json` and the lockfile together, and replace the template title/favicon in `index.html`. Do not read, migrate, or clear `employees-store`. **Done when** `npm run dev` opens the MUI week shell directly and `npm run build` succeeds without the demo code.
2. **Implement dates, entries, seed, and storage (40 min).** Add `src/data/timeEntries.ts` for typed project/activity catalogs, entries (`id`, local `date`, `projectId`, `activity`, `hours`, optional `comment`), validation, and persistence. Use Day.js for local calendar-day arithmetic and calculate Monday explicitly rather than relying on the locale's week start. Keep hours as decimal text in the form and use exact decimal sums and comparisons for the cap and status; round only for display. In one versioned key such as `time-tracker:v1`, read and validate saved entries before rendering; seed only if the key is absent and persist the seed before marking the screen ready. Keep startup safe under the existing React Strict Mode. Separate load/retry from mutations: write the candidate entry list first and only then update React state. Derive day totals, weekday shortfalls, and the net weekday difference from that same saved list. **Done when** a fresh load matches the seed checkpoint, a reload preserves edits or a saved empty list, and corrupt data shows Retry instead of reseeding.
3. **Build the week and wire up the entry actions (60 min).** In `TimeTrackerApp`, hold the displayed Monday and the open form's mode and draft; derive the seven day sections rather than storing separate totals. Render Previous/Next/This week, both week metrics, and the dated sections with MUI `Stack`, `Paper`, `Typography`, and labeled `Button`s. Add time prefills the section's date, Log remaining also prefills the exact shortfall, and Log today uses the current local date regardless of the week on screen. Build one `TimeEntryDialog` using MUI `Dialog`, `DatePicker` with `LocalizationProvider`/`AdapterDayjs`, project and activity selects, hours and comment text fields, and a Yesterday shortcut. In edit mode, show the current inactive assignment separately from the active replacements. Validate against the destination date, excluding the entry being edited, then save and switch to the destination week if needed. Confirm deletion in a MUI `Dialog` using the entry's date, project, and hours. **Done when** Add, Edit, and Delete update totals immediately after a successful write, and changing Omega to Beta leaves Tuesday at 10 h.
4. **Finish responsive layout, themes, and recovery states (35 min).** Use MUI breakpoints to stack the week controls, keep Log today and missing hours near the top, and make the entry dialog full-screen on phones. Reuse the light and dark schemes in `AppTheme` and mount `ColorModeIconDropdown` in the tracker header instead of carrying over the dashboard's two-mode `ThemeSwitcher`. Give the trigger an accessible name that includes the current selection and match its menu ID to `aria-controls`. Use MUI's `useColorScheme` and built-in persistence, separate from the time-entry store. Use theme palette tokens for backgrounds, text, borders, and statuses so the week view, form, calendar, and feedback all adapt. Show progress only during initialization, a persistent `Alert` with Retry on load failure, and a clear empty-week message without hiding the add buttons. Keep save errors inline with the draft intact and announce successful writes and delete failures using the existing notification provider. Focus the first invalid field after submission; restore focus to the trigger or to a day heading if it is gone. **Done when** both themes are readable, the picker and calendar work by keyboard, the dialog actions remain reachable at 360 px, and a failed write leaves the previous totals and entries visible.
5. **Verify and document (45 min).** Run the scenarios and boundary checks in section 4. Update `README.md` to describe the tracker, local storage, and the existing `dev`, `build`, and `preview` scripts. Run `npm run build` (TypeScript plus Vite), then smoke-test the built app with `npm run preview`. **Done when** scenario outcomes, action counts, and timings are recorded and the built app opens directly to the week.
6. **Publish to GitHub Pages and prepare the presentation (20 min).** Follow the setup and verification checklist in section 5. **Done when** the Pages URL serves the week view with no missing assets and logging works on a phone, or the public-repository fallback runs from a clean clone.

## 4. Verify before submission

Start each scenario with fresh seed data when measuring it independently, then do a cumulative run to catch stale totals and navigation issues. Use local dates; on Monday, **Yesterday** should correctly target the previous week. Record elapsed time, clicks or taps, and whether a first-time tester succeeded without coaching. If no tester is available, mark the run as a self-test.

| Scenario | Pass condition |
|---|---|
| **S1 · Desktop** | Log 2.5 h for yesterday on Alpha, Meeting, with the comment `Sprint review`. Verify the date, fields, and updated total after saving. |
| **S2 · Desktop** | Bring all current-week weekdays to at least 8.4 h using active projects. Missing hours reach 0; Tuesday's existing 10 h is not treated as an error or as credit against another day. |
| **S3 · Desktop** | Identify the inactive 6 h Tuesday booking, change Omega to Beta, and verify Tuesday still totals 10 h and other fields are unchanged. |
| **S4 · Phone** | From the opening screen, log 1 h today on Gamma, Consulting. Verify the new entry can be found after saving. |
| **S5 · Phone** | Read 25.2 h still missing on a fresh seed and 0 h when the weekdays are complete, without doing arithmetic or opening an entry. |

Also verify:

- Reject blank, zero, negative, and nonnumeric hours. Accept a day totaling exactly 24 h and reject one over 24 h. Editing an unchanged 24 h day must not double-count the old entry; moving time to a day with insufficient room must fail. Confirm 8.4 h is displayed as on target.
- Verify inactive projects are absent from new and replacement choices; an existing inactive entry can be retained during other edits, corrected, or deleted. Cancel and confirm delete in separate runs.
- Navigate weeks across a month boundary. Check an empty week, a saved empty data set after reload, and a weekend entry that leaves weekday targets unchanged. In a separate browser profile, check invalid saved data and a rejected write without adding an app-side error switch.
- Complete one add and one correction using only the keyboard. Check focus order, error announcements, contrast, and narrow-phone layout at about 360 px, then try S4/S5 on a real phone.
- In a fresh browser session, verify System follows both light and dark device preferences. Use the keyboard to select Light and Dark and confirm each override survives reload. Check the header, week statuses, inactive project label, dialog, picker, errors, and focus indicators in both themes at desktop and phone widths. Confirm switching themes does not change the displayed week or its entries.

## 5. Submit and present

### GitHub Pages deployment

1. **Check eligibility.** GitHub Pages is free for public repositories. A private repository on a personal account requires GitHub Pro. The target URL is [bernatcg.github.io/lda-ux/](https://bernatcg.github.io/lda-ux/).
2. **Configure Vite for the project URL.** In `vite.config.ts`, add `base: '/lda-ux/'` alongside `plugins: [react()]`. Make sure the built scripts, styles, and favicon resolve under `/lda-ux/` rather than the domain root. The planned tracker has one screen and removes the demo hash router, so it needs neither a router basename nor an `index.html` copy as `404.html`.
3. **Add `.github/workflows/deploy.yml`.** Trigger on pushes to `main` and on `workflow_dispatch`; use a `pages` concurrency group with `cancel-in-progress: true`. On `ubuntu-latest`, check out the repo, set up Node.js 24 with npm caching, run `npm ci` and `npm run build`, then upload `dist/` with `actions/upload-pages-artifact`. Set `contents: read` for the workflow and grant `pages: write` and `id-token: write` to the deploy job. Make that job depend on the build, use `actions/deploy-pages` with step ID `deployment`, and link the `github-pages` environment to `${{ steps.deployment.outputs.page_url }}`.
4. **Enable and verify deployment.** In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. Push to `main` or run the workflow manually. After the deploy job succeeds, open the target URL in a fresh browser session, confirm the seed totals and that assets load without 404s, then log an entry on a phone and reload to verify it persists.

Submit the verified Pages URL by **December 16, 17:00**. If Pages is unavailable, submit a public repository and verify `npm install && npm run dev` from a clean clone.

Keep the 5–8 minute presentation focused on the design choice (start with the day on desktop and with today on mobile), what was left out, where AI accelerated the build, and one usability observation that changed the design.
