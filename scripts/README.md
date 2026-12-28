# Editing the profile

Use the files at the root of this package in the `sriram-gt/sriram-gt` repository. Keep the hidden `.github` directory. The checked-in graphics work without Actions.

Edit `profile.json` to change the project names, descriptions, tech labels and order. Items under `more` appear inside a disclosure. The available animated symbols are `stacklens`, `vulnora`, `ev-trip-planner`, `signal` and `index`. The tool names refer to `scripts/marks.json`.

## Build locally

Run these commands from the repository root with Node.js 24.

```powershell
node scripts/build.mjs
node --test scripts/profile.test.mjs
node scripts/build.mjs --check
```

The default build uses the saved calendar and needs no dependency installation or network access. Edit the layout in `scripts/render.mjs` or `scripts/projects.mjs` rather than editing generated files. The project and section graphics use type outlines for consistent rendering. See [type and icon sources](NOTICE.md). Small screens get separate layouts. Animations in the project graphics, calendar and tool strip are disabled when reduced motion is requested. Neither the renderer nor the workflow changes the banner.

## Calendar

The initial snapshot is based on publicly verifiable commits by sriram-gt to the default branches of owned, non-fork projects, excluding the profile itself. The chart labels this subset as public commits. Dates use UTC committer time. In this snapshot the four nonzero intensity bands are 1, 2–3, 4–6 and 7 or more commits.

The first successful refresh switches the chart to GitHub's own calendar for the account. It uses the dates, counts and contribution levels returned by GraphQL. Its totals can differ from both the initial snapshot and your signed-in view. The workflow sees only activity visible to its repository token. No additional credentials are required in GitHub Actions. The JSON stores the date range and nonzero days as pairs of count and intensity. A failed query or inconsistent calendar aborts the refresh before rendering.

The workflow runs on the default branch after edits to its configuration or scripts, every 30 minutes at :13 and :43 UTC, or manually from **Actions → Refresh profile → Run workflow**. Only changed generated assets and README text are committed. The repository must allow Actions and the workflow to write to the default branch. If branch rules require a review, leave them in place and build on a branch instead.

To refresh outside Actions, set `GH_TOKEN` in your environment and run `node scripts/build.mjs --refresh`. Only use a token whose calendar view you want to make public. Never commit credentials. The offline command does not need this variable.

## Calendar animation

A silver sweep runs across the year and briefly illuminates active squares. It crosses each band in nine seconds. Reduced motion leaves a still calendar. The daily intensity levels come from the last successful GitHub refresh. The README links to the native calendar for the total so there is only one displayed count. The renderer changes both image URLs when either SVG changes.

The sweep and layout are in `scripts/circuit.mjs`. Project typography lives in `scripts/projects.mjs`. See [font and icon sources](NOTICE.md).
