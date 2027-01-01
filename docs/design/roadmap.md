---
doc_type: roadmap
status: draft
depends_on: []
last_updated: 2027-01-01
---

# Nexus Roadmap

## Goal
Nexus is my own personal project management tool: projects and all my tasks in one place, used daily as my to-do list, and readable by an AI agent (ideally Claude Duet) so it can tell me what to do and draft my stand-up.

## Principles
These were agreed on 2027-01-01 and can still change.

1. **One task, many views.** A board card and a to-do are the same record. The board groups tasks by column, Today and Upcoming group them by date, the Gantt plots them by start and end. A to-do with no project is simply not on a board. Nothing is ever copied or kept in step by hand.
2. **Agent-readable from the start.** Data lives in the cloud behind a remote MCP server, so Duet can read it even when the Mac is asleep.
3. **Free to run.** No paid hosting or developer account is required for phases 1 to 4. Cloud AI is the exception and stays optional.
4. **Mac first.** One React and TypeScript web app, wrapped in Electron for macOS. The same app serves the browser and the iPhone.

## Proposed architecture
| Layer | Choice | Why |
|---|---|---|
| App | React + TypeScript | One codebase for Mac, web and iPhone |
| Mac shell | Electron, with a small Swift helper for calendars | Primary platform; global shortcuts, notifications |
| Cloud | Cloudflare Workers + D1 | Free plan: 5 GB, 5 million row reads and 100,000 row writes a day ([pricing](https://developers.cloudflare.com/d1/platform/pricing/)) |
| Agent access | Remote MCP server on the same Worker | Added to Claude as a custom connector; sign-in required |
| iPhone | Installable web app (home screen) | Free. A native app needs the paid Apple Developer Program or frequent re-signing |

Alternative considered: Supabase (more built in, but free projects can be paused when idle). iCloud sync was set aside because Duet and the web app need to reach the data.

## Phases

### Phase 0: Engineering foundations (priority, before any feature)
- Project skeleton with TypeScript strict mode, linting, formatting and a test runner
- Pre-commit hook: format, lint and secret scan on changed files
- Pre-push hook: type check and tests
- CI on every pull request and on main (GitHub Actions): the same checks plus a build. Linux runners for most jobs, macOS only to build the app
- Checks must pass before a pull request merges
- *Suggested:* automated dependency updates, and automatic deploy of the web app and Worker from main

**Done when:** a change that breaks lint, types or tests is stopped locally and in CI.

### Phase 1: Tasks (replace the to-do list)
- Projects and areas, tasks with notes, checklists, tags, start date and deadline
- Things 3 style views: Inbox, Today (with This Evening), Upcoming, Anytime, Someday, Logbook
- Drag to prioritise in Today
- Board with configurable columns; create, move and manage cards
- Cloud storage and sign-in; Mac app and web
- *Suggested:* quick capture from a global shortcut, typed dates ("fri", "next week"), repeating tasks, keyboard command palette
- *Suggested:* one-time import from Things 3
- *Suggested:* activity history (what moved or was completed, and when), which later feeds stand-ups and reports
- *Suggested:* export and backup to JSON and Markdown

**Done when:** I no longer need my old to-do app for a working week.

### Phase 2: Calendar and agent
- Meetings in Today beside tasks. The Mac app reads the calendars already in Apple Calendar (which Fantastical can also use), including the work Outlook account if it is added there, then syncs them to the cloud
- Copy only title, time, location and description. Never copy attachments
- MCP server: read today, deadlines, projects and activity; create and update tasks
- Daily stand-up: done, doing, blocked
- *Suggested:* "Plan my day" prompt that proposes a Today order around meetings

**Done when:** Duet can answer "what do I need to do today?" and draft my stand-up.

### Phase 3: Planning and iPhone
- Dashboard: today, overdue, upcoming deadlines
- Key dates and milestones; Gantt chart
- Project requirements, linkable from tasks
- iPhone web app with Today, capture and board
- Deadline and reminder notifications
- *Suggested:* weekly review screen (stale tasks, slipping milestones, projects with no next action)

### Phase 4: Wiki and AI
- Confluence style page editor with links to tasks and requirements
- Unified search across tasks, pages and requirements
- AI-assisted writing, Q&A over the wiki with sources, related page links
- In-app chat, for when Duet is not available or not wanted
- Model choice: local (MLX, free, Mac only) or cloud (API key, billed separately from a Claude subscription)

### Later, only if wanted
- Analytics and reporting dashboard
- Native iOS app (widgets, share sheet, native calendar access)
- Slack, Jira, Microsoft Teams. Duet has its own connectors, so it may be able to combine these with Nexus without Nexus integrating them
- Full offline editing with conflict handling

## Open questions
| Question | Working assumption |
|---|---|
| Can the work Outlook account be added to Apple Calendar? Some employers block this | Yes. Check at the start of phase 2 |
| Is Claude Duet available to me? It needs a paid Claude plan and is not offered in the EEA, UK or Switzerland ([announcement](https://claude.com/resources/articles/claude-duet-waitlist-lifted)) | Yes. The MCP server also works with other Claude apps |
| Is an installable web app enough on iPhone? | Yes for now |
