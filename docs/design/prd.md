---
doc_type: prd
status: draft
depends_on: []
last_updated: 2027-01-01
---

# Nexus — PRD

## Problem Statement & Goals
The Owner/PM manages deliverables and a team's day-to-day work across a fragmented toolchain — a Kanban-style board, a separate wiki/docs tool, and ad-hoc tracking (spreadsheets, chat, memory) for deadlines, milestones, and team leave. Context-switching between these tools costs time and lets things fall through the cracks, and every day starts with manually re-deriving a stand-up update from whatever state the Kanban board and to-do list happen to be in.

Nexus is a single, integrated, solo-operated tool that replaces that toolchain: one place to plan (Gantt, milestones, requirements), execute (Kanban, to-dos), document (an AI-assisted wiki), track the team's leave, and report (an auto-generated daily stand-up), so nothing needs to be reconstructed by hand each morning.

Above all it is a personal tool: projects and every task in one place, used daily as the to-do list, and readable by an AI agent (ideally Claude Duet). Phasing is in the [roadmap](roadmap.md).

**Goals**
- Replace the separate to-do app, not only the project tracker.
- Let an AI agent read (and update) tasks to answer "what do I need to do?" and draft the stand-up.
- Consolidate deliverable planning, task execution, documentation, and team leave tracking into one app.
- Eliminate the manual work of compiling a daily stand-up update.
- Give a single, reliable view of upcoming deadlines and milestones — for the Owner/PM's own work and for the team's availability.

## Target Persona
| Persona | Needs | Role / Permissions |
|---|---|---|
| Owner/PM | Plan and execute deliverables, document decisions, see all deadlines, know who's out and when, get a ready-to-share stand-up update | Sole user — full read/write access to everything. No other accounts exist in v1. |

Team members are represented as **data** (names attached to milestones, leave records) — they do not log in or hold accounts. See Out-of-scope.

## Feature Scope

### Must-haves
Delivered in phases; see the [roadmap](roadmap.md).

- **Today view** (Things 3 style): today's meetings and tasks together, with drag to prioritise.
- **Calendar**: show Outlook or Apple Calendar meetings (read only).
- **Agent access**: a remote MCP server so Claude Duet and other Claude apps can read and update tasks.
- **Mac app and web**, with cloud sync at no running cost.
- **Kanban board** — create, move, and manage cards representing the Owner/PM's own deliverables/tasks across configurable columns (e.g. To Do / In Progress / Done).
- **Personal to-do list** — lightweight, non-project-bound tasks alongside the Kanban board.
- **Deadline dashboard** — a single view of upcoming deadlines across the Owner/PM's tasks and team milestones, sorted by date/urgency.
- **Gantt chart** — visual project planning and scheduling for deliverables over time.
- **Key dates & milestones tracking** — a project-level list of milestones and target dates, distinct from individual tasks.
- **Project requirements tracking** — a place to record and reference requirements per project, linkable from Kanban cards and wiki pages.
- **LLM-powered wiki** — Confluence-style page editor plus:
  - AI Q&A over existing wiki content (ask a question, get an answer synthesized from the relevant pages with a link to the source).
  - AI-assisted writing (expand notes/outlines into prose, tidy up a page).
  - Auto-linking of related pages as content is written.
- **Team leave/absence tracker** — a log of each team member's off-days/leave, visible on the deadline dashboard so availability is visible alongside deadlines.
- **Daily stand-up generator** — produces a "what I did / what I'm doing / blockers" style update from Kanban card movement and to-do completion since the last stand-up, ready to paste into a status channel.

### Nice-to-haves
- Deadline/reminder notifications (e.g. overdue task or upcoming milestone alerts).
- Unified search across wiki pages, tasks, and requirements.
- Reporting/analytics dashboard (burndown, velocity).
- In-app AI chat, as an alternative to Duet.
- iPhone access, first as an installable web app.
- Slack, Jira and Microsoft Teams integrations (undecided).

### Out-of-scope
- Multi-user accounts or role/permission systems. This is a single-user tool; sign-in exists only to protect the owner's data.
- Native iOS app in v1.
- Email and Google Calendar integrations.
- Tracking team members' individual task work — only their leave/absence is tracked, not their deliverables.

## User Stories & Acceptance Criteria
| User Story | Feature | Summary |
|---|---|---|
| [Move a task across the Kanban board](#move-a-task-across-the-kanban-board) | Kanban board | Drag a card between columns to reflect progress |
| [Capture a quick personal to-do](#capture-a-quick-personal-to-do) | Personal to-do list | Add an ad-hoc task outside any project |
| [See what's due this week](#see-whats-due-this-week) | Deadline dashboard | View own tasks and team milestones sorted by date |
| [Plan a project timeline](#plan-a-project-timeline) | Gantt chart | Lay out deliverables against dates visually |
| [Record a project milestone](#record-a-project-milestone) | Key dates & milestones | Add a milestone with a target date to a project |
| [Attach a requirement to a project](#attach-a-requirement-to-a-project) | Project requirements tracking | Record a requirement and link it to relevant work |
| [Ask a question about past decisions](#ask-a-question-about-past-decisions) | LLM wiki — AI Q&A | Get a synthesized answer with a source link |
| [Turn rough notes into a wiki page](#turn-rough-notes-into-a-wiki-page) | LLM wiki — AI-assisted writing | Expand bullet notes into a proper page |
| [Log a team member's leave](#log-a-team-members-leave) | Team leave/absence tracker | Record off-days for a person |
| [Generate today's stand-up](#generate-todays-stand-up) | Daily stand-up generator | Produce a status update from recent Kanban/to-do activity |

### Move a task across the Kanban board
**Feature:** Kanban board
**As a** Owner/PM, **I want** to drag a task card between columns, **so that** its status reflects my actual progress without extra bookkeeping
**Given** a task card exists in the "In Progress" column, **When** the Owner/PM drags it to "Done", **Then** the card's status updates immediately and the change is reflected in that day's stand-up generation.

### Capture a quick personal to-do
**Feature:** Personal to-do list
**As a** Owner/PM, **I want** to add an ad-hoc to-do without tying it to a project, **so that** I can capture quick tasks without the overhead of Kanban card setup
**Given** the Owner/PM is on any screen, **When** they add a new to-do item without assigning it to a project, **Then** it appears in their to-do list and is included in deadline/stand-up views if it has a due date.

### See what's due this week
**Feature:** Deadline dashboard
**As a** Owner/PM, **I want** to see my tasks and the team's milestones in one sorted list, **so that** I know what's coming up without checking multiple tools
**Given** the Owner/PM has open tasks with due dates and the team has upcoming milestones, **When** they open the deadline dashboard, **Then** they see both, merged into a single list sorted by date, with overdue items flagged.

### Plan a project timeline
**Feature:** Gantt chart
**As a** Owner/PM, **I want** to see a project's deliverables plotted across a timeline, **so that** I can plan and communicate scheduling at a glance
**Given** a project has deliverables with start/end dates, **When** the Owner/PM opens the project's Gantt view, **Then** they see each deliverable plotted as a bar across the timeline, with milestones marked.

### Record a project milestone
**Feature:** Key dates & milestones tracking
**As a** Owner/PM, **I want** to record a milestone with a target date, **so that** it's visible everywhere I plan and track the project
**Given** the Owner/PM is planning a project, **When** they add a milestone with a name and target date, **Then** it appears on the Gantt chart, the deadline dashboard, and can be referenced from the wiki.

### Attach a requirement to a project
**Feature:** Project requirements tracking
**As a** Owner/PM, **I want** to record a requirement against a project and link it elsewhere, **so that** decisions and work stay traceable back to why they exist
**Given** a project exists, **When** the Owner/PM records a requirement against it, **Then** the requirement is listed under that project and can be linked from a Kanban card or wiki page.

### Ask a question about past decisions
**Feature:** LLM wiki — AI Q&A
**As a** Owner/PM, **I want** to ask a natural-language question over the wiki, **so that** I can find past decisions without hunting through pages myself
**Given** the wiki contains prior pages about a topic, **When** the Owner/PM asks a natural-language question, **Then** the app returns a synthesized answer with a link to the source page(s), rather than a plain keyword search result.

### Turn rough notes into a wiki page
**Feature:** LLM wiki — AI-assisted writing
**As a** Owner/PM, **I want** AI to expand my bullet-point notes into prose, **so that** I can document decisions quickly without writing full pages by hand
**Given** the Owner/PM has a bullet-point outline in a wiki page, **When** they request AI expansion, **Then** the outline is turned into readable prose they can edit further, without losing any of the original points.

### Log a team member's leave
**Feature:** Team leave/absence tracker
**As a** Owner/PM, **I want** to log a team member's leave dates, **so that** their availability shows up alongside deadlines
**Given** a team member will be off on specific dates, **When** the Owner/PM logs the leave against that person, **Then** it appears on the deadline dashboard for that date range so availability is visible alongside deadlines.

### Generate today's stand-up
**Feature:** Daily stand-up generator
**As a** Owner/PM, **I want** a stand-up update generated from my recent Kanban/to-do activity, **so that** I don't have to manually reconstruct it every morning
**Given** Kanban cards were moved and to-dos completed since the last stand-up, **When** the Owner/PM requests today's stand-up, **Then** the app produces a "what I did / what I'm doing / blockers" style summary they can copy and post as their update.

### See and order today's work
**Feature:** Today view
**As a** Owner/PM, **I want** today's meetings and tasks on one screen that I can reorder, **so that** I know what to do next
**Given** there are meetings and tasks for today, **When** the Owner/PM drags a task above another, **Then** the new order is saved and shown on every device.

### Ask an agent what to do
**Feature:** Agent access
**As a** Owner/PM, **I want** Claude Duet to read my tasks, **so that** I can ask what is due without opening the app
**Given** Nexus is added as a connector, **When** the Owner/PM asks what is due today, **Then** the answer matches the Today view.

## Success Metrics (KPIs)
Framework: **HEART** — appropriate for a single-user, usability-focused internal tool rather than a growth product.

| Metric | Target | How measured |
|---|---|---|
| Task success — time to compile a stand-up | Under 1 minute, down from ~10 minutes today | Time from opening the stand-up generator to having a postable update |
| Task success — time to answer "what's due / who's out" | Under 30 seconds via the deadline dashboard | Time from opening the app to identifying next deadline and any team absence |
| Engagement — daily active use | Used at least once per workday | App opened and at least one Kanban/to-do/wiki action taken per workday |
| Adoption — toolchain consolidation | Zero reliance on the prior separate Kanban/wiki tools within 4 weeks of daily use | Self-reported: no new items created in the old tools after week 4 |
| Happiness — perceived usefulness | Subjective "this saves me time" confirmation | Informal check-in after 4 weeks of daily use |

## Related
