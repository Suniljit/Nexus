# Nexus

A personal project management and to-do app: a web app, wrapped with Electron
for macOS, with a Cloudflare Worker behind it.

## Setup

Needs Node 24.15 or later (see `.nvmrc`). Building the Mac app also needs Xcode's
command line tools (`xcode-select --install`).

```sh
npm install   # also installs the git hooks
```

## Your data

The Mac app saves to `~/Library/Application Support/Nexus/nexus-data.json`. A
copy is kept in `backups/` beside it before the first change of each day (the
last 30 are kept), and before every import. To restore one, use **Import**.

The web app saves in the browser. Neither syncs yet; **Export backup** and
**Import** move data between them. **Export Markdown** writes a readable copy,
which cannot be imported.

## Finding things

Command K (Control K in a browser on other systems) searches to-dos, jumps to a
list, project or area, and adds a to-do. The When and Deadline boxes also take
words such as `tomorrow`, `fri`, `next week`, `12 jan` or `in 3 days`; `12/1` is
12 January.

## Quick capture

In the Mac app, press Control Shift Space in any app, type a to-do and press
Return to send it to the Inbox, or Command Return for Today. Nexus has to be
running; its window can be closed.

## Meetings

In the Mac app, Today lists the day's meetings from Apple Calendar once you allow
it. **Calendars** chooses which ones to show. Nexus only reads: it never changes
your calendar, reads no attachments or attendees, and saves no meeting details.

## Commands

| Command               | What it does                                 |
| --------------------- | -------------------------------------------- |
| `npm run dev`         | Web app with hot reload                      |
| `npm run dev:mac`     | Build, then open the Mac app                 |
| `npm run package:mac` | Package `Nexus.app` into `release/`          |
| `npm run check`       | Everything CI checks, apart from the Mac job |
| `npm run format`      | Format all files                             |

## Layout

| Folder      | Contents                             |
| ----------- | ------------------------------------ |
| `src/`      | Web app (React, Tailwind, shadcn/ui) |
| `src/core/` | Data model and rules, no React       |
| `src/data/` | Where data is saved                  |
| `electron/` | Mac app shell                        |
| `native/`   | Swift helper that reads the calendar |
| `worker/`   | Cloudflare Worker (the API)          |

## Checks

- **Pre-commit:** formats, lints and scans the staged files for secrets.
- **Pre-push:** type checks and runs the tests.
- **CI:** runs all of the above on the whole project, builds the web app, the
  Worker and the Mac app, and checks that the Mac app starts. `main` requires the
  `CI passed` check.

## Deploying

Pushes to `main` deploy the web app and Worker once these repository secrets
exist: `CLOUDFLARE_API_TOKEN` (created from the "Edit Cloudflare Workers"
template) and `CLOUDFLARE_ACCOUNT_ID`. Until then the deploy step is skipped.
There is no sign-in yet, so a deployed app is reachable by anyone with its URL.
