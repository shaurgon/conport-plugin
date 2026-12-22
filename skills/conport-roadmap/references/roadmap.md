# Roadmap Milestones

A **milestone** is an ordered per-project group of epics — the layer above the
task tree that answers "what are we shipping next, and what is left before it
ships". Epics attach to a milestone; leaf tasks never do (they inherit the
roadmap position from their epic). The roadmap is the milestones in `sequence`
order, and the **current** milestone is the OPEN one with the smallest
`sequence`.

Before handing off or merging a branch, read *Release* in the installed
conport-roadmap skill or its published [Release](https://conport.app/docs/projects/skills/conport-roadmap/start.md#release)
section. For milestone calls, read *Tools* in the conport skill's roadmap
reference or its published [Tools](https://conport.app/docs/projects/skills/conport/references/roadmap.md#tools)
section. If neither copy is available, request the text and defer the dependent write.

## Model

| Field | Meaning |
|---|---|
| `sequence` | Position on the roadmap, dense and 1-based. Inserting shifts the milestones at or after the position one down; moving shifts only the ones jumped over, in the opposite direction. Out-of-range values are clamped, so the roadmap never grows holes. |
| `is_release` | The milestone is a release point. Record the release in its resolution according to [Discipline](#discipline). |
| `status` | `OPEN` → `DONE` or `CANCELLED`. A closed milestone leaves the roadmap (`list_milestones` hides it unless `include_closed=true`). |
| `ready_to_close` | Every epic of the milestone is closed **and** it has at least one epic. An empty milestone is an unfinished roadmap, not a completed one. A **release** milestone is exempt from the non-empty half — an empty release milestone is closable — but it is not ready while any earlier milestone is still open. |
| `resolution` | What was delivered (DONE) or why it was dropped (CANCELLED). Mandatory on close; the close also logs a progress entry carrying it. |

## Signals in init and get_agenda

After closing the last epic refresh `get_agenda`. The model lead alone
can receive `roadmap.current.close_action`. For a ready ordinary milestone
use its fresh ID and a nonempty summary in
`update_milestone(project, milestone_id, status="DONE", resolution=summary, as_model_lead=true)`.
Without that action, report only. `ready_to_close`, `epic_tails`, task
responses and `list_milestones` never supply permission. On
`milestone_action_stale` read the roadmap again. Never retry a refusal
manually. For a release, only interactive `init` may prompt a question
to the owner about actual shipment. Unattended runs report releases only.

Both responses carry two roadmap sections, and both are **omitted when empty** —
a missing section means "nothing to show", not "unknown".

- **`roadmap`** — `current` (`milestone_id`, `title`, `is_release`,
  `ready_to_close`, and `epics` with `task_id`, `title`, `open_children`,
  `total_children`), `next` (the following open milestone, id and title only, or
  `null`), and `open_milestones_total`. Absent when the project has no open
  milestone at all. `epics` lists **only the open epics** of the current
  milestone — a DONE/CANCELLED epic is already delivered; the full rollup
  (closed epics included) is in `list_milestones`.
- **`epic_tails`** — open epics near closing, closest-to-closing first:
  `epic_id`, `title`, `milestone_id`, `closable`, `open_tasks` and a
  `suggested_action` prescribing the single next move. `closable=true` means
  nothing is left but closing the epic with a resolution. A child waiting in
  REVIEW is open: its action is `Review task-N` (`review task-N` after a
  `Finish …` step), not to finish it.

The current milestone also gives the backlog a **soft focus**: `backlog.top`
(init) and `ready_top` (`get_agenda`) put urgent rows first, then the rows of
the current milestone, then the rest — and every row carries `milestone_id`, so
it is visible why a row floated up. Nothing is hidden: the roadmap reorders the
agenda, it never filters it.

## Discipline

- **Work the current milestone.** Taking work that belongs to a **later**
  milestone is the owner's decision, not a convenience — name the milestone the
  work sits in and ask first. Work attached to no milestone
  (`milestone_id: null`) is not off-limits: an interactive session takes it and
  says so, an autonomous routine run takes it on priority like any other ready
  row. The roadmap governs the order milestones ship in, not the right to touch
  anything outside them.
- **Finish tails before starting anything new.** An epic one task away from
  closing is worth more than a fresh start; the roadmap only advances when
  epics actually close.
- **Close with a resolution, always.** DONE says what was delivered, CANCELLED
  says why it was dropped.
- With versioned units, bump first and close the milestone after the release.
  Name the shipped versions or artifacts in the resolution.
  Without versioned units, close at the release step before pushing the main
  branch. In `resolution`, record what shipped and that no units were versioned.
  Closure proves neither push nor deployment. Closing all epics alone never
  marks a release.
- **A release milestone holds its own epics.** Create it with
  `is_release=true` and attach the epics that ship in that release to it, so
  the roadmap shows which epic goes into which release. An ordinary milestone
  followed by an empty release point is used only when the user asked for that
  shape. Closing a release milestone is refused while any earlier milestone is
  still open: close them first, or move their remaining epics to a later
  milestone.
- **Work after the deploy goes to the tails epic of the release.** A live
  check or a dry run after the deploy, and a finding after the version bump,
  go into the one tails epic of the release, titled `Tails of release <title
  of the release milestone>` — look for it before filing one. It is attached
  to the milestone right after the release — not to a later release milestone
  with work of its own, not to the backlog without a date — and is taken into
  work first after the push. It is filed with priority 1. Inspect the next
  open milestone after the release: if it is a release, find the oldest open
  tails epic with the exact title in that milestone, or create it there;
  otherwise find or create it without a milestone, file the work, and ask the
  user which milestone it goes to. A defect in this release's code is not a
  tail: it is closed before the push.
- **Work that waits goes to the waiting milestone.** Work that waits for a
  date, someone else's work or a measurement window lives in the standing
  waiting milestone, never in the tails epic; work without a date lives in the
  standing backlog without a date. Both stand after every release milestone,
  never in a release milestone.

## `milestone_not_ready`

Closing a milestone whose epics are still open is refused with a structured
payload instead of an exception:

```json
{
  "error": "milestone_not_ready",
  "message": "Close epics task-<id>, task-<id> first",
  "context": {
    "open_epics": [
      {"id": 41, "title": "...", "status": "IN_PROGRESS"},
      {"id": 47, "title": "...", "status": "TODO"}
    ]
  }
}
```

It is a prescription: close the listed epics (each with its own resolution),
then retry the milestone close. An empty ordinary milestone gets the same
refusal with the opposite instruction — attach the epic that carries the work
first (an empty **release** milestone is closable: it is a point, not a
container). A release milestone blocked by earlier open milestones carries
`context.open_milestones` instead — close those first, or move their remaining
epics to a later milestone.
Cancelling the milestone to get past the refusal is not a recovery; `CANCELLED`
means the milestone genuinely left the roadmap.

## Findings and a new task in an epic that has a plan

**A finding is fixed, not filed.** A task review's finding goes into a fix
round of that task by its implementer, every finding at once; a Minor outside
the task's diff is dropped. A final review's or end gap hunt's finding — one
in the code of a closed task included — goes into one fix round of the epic's
final-review task, the last section of its plan. A gap hunt of the spec edits
the spec; a merge, a gate red after a merge, a re-submission, a manifest or
skill edit is done, never filed. A finding outside the epic's goal goes to the
tails epic of the release.

**A new task in an epic that has a plan is the exception:** only new work the
goal needs that no plan task and no fix round can hold. Its description starts
with `Why not a fix round:`, and the person approves each one. An epic has a
plan when its plan has started or a plan document is linked to it; an epic
without a plan, and the tails epic of the release, take tasks as before.

In Claude Code the conport plugin's hook holds it. It refuses `add_task` with
a parent epic that has a plan — and `update_task` that attaches a task with no
epic to one; moving a task between epics is free — until the description
starts with `Why not a fix round:` and the person has replied with a message
that is exactly `allow epic <N> in <project>` (or `allow epic <N>` when the
session has a project). One reply lets one call through, and it is spent
before the server answers: a refused call needs a new yes. A subagent is
refused and hands the task to the session that dispatched it. Only the person
gives the yes; the agent never writes it. When ConPort does not answer whether
the epic has a plan, the call is refused with "call again in a minute", never
let through.

`CONPORT_EPIC_GROWTH_GUARD=off` in the environment of Claude Code turns the
hook off: it passes every call without asking ConPort. Turning it off removes
only the hook: the text of the rule and the server ceiling stay. Other hosts
(Cursor, Codex, other agents) do not have this hook: there the agent asks in one line
in the chat and waits for an explicit yes. The
[server growth ceiling](#bug-ordering-and-the-server-growth-ceiling) holds on every host.

## Bug ordering and the server growth ceiling

**Breaking: the server refuses ordinary growth past the epic ceiling; update
the plugin and the `conport` CLI together.** Plugins older than the Bug kind
meet `409 epic_growth_ceiling` where they add ordinary tasks past the ceiling;
older CLI versions do not know Bug or the `kind: bug` plan label.

A Bug (`kind='bug'`) is a confirmed behaviour defect found outside the fix
rounds of an epic that has a plan: outside an epic, in an epic without a plan,
a plan section labelled `kind: bug`, or an approved exception. New work stays
`kind='task'`. Open Bugs have status TODO, IN_PROGRESS, REVIEW or BLOCKED.
An open Bug goes first among the children of its epic: `list_tasks` with
`parent_task_id` and `order='priority'`, the subtasks of an epic and the
`open_tasks` of an epic tail list it ahead of the other children, and
`epic_tails` names it first, with `Fix bug task-N` or `Review bug task-N` for a
Bug in REVIEW. Outside its epic a Bug has no precedence: among roots, in
`backlog.top` and in the agenda it lifts neither itself nor its epic, and a
Bug without an epic ranks by its priority like an ordinary task. The value and
meaning of `effective_priority` stay unchanged; `order='created_at'` stays
unchanged too.

For all projects, the server counts and enforces growth only for epics of
release milestones with a plan started after rollout. Existing started epics,
epics without plans or release milestones, and `Tails of release …` epics are
outside the ceiling. The server identifies the ordinary plan batch by
attachment times within a 10-minute window; a lone design task is not a batch.
The plan starts when a batch leaf first leaves TODO. `plan_tasks` counts ordinary
leaves attached by that start, in any status; `ordinary_added` counts ordinary
leaves attached later, except CANCELLED. Bugs count in neither: conversion to
Bug removes the ordinary count, and conversion back counts as growth at the
time of conversion. The ceiling is `max(3, floor(3 × plan_tasks / 10))`:
10 or 11 plan tasks permit 3 additions, 14 permit 4, and 20 permit 6.

Clients read `epic_progress` on epic reads and child write echoes: `plan_tasks`,
`ordinary_added`, `bugs` (Bug children except CANCELLED), and `growth_ceiling`
(null outside the scope), alongside the existing open/total/closable signals.
The summary says `ordinary after plan N of C, bugs B` when the ceiling applies.
Clients do not recount the plan or growth from titles or their own history.

At the ceiling, creation, reparenting, conversion from Bug to task and reopening
cancelled ordinary work are refused atomically with `epic_growth_ceiling`.
MCP returns a structured refusal; REST returns HTTP 409 with the same body
under `detail`. No write happens. Follow `suggestions` in order: file in the
existing tails epic, or create it with `priority=1` and then file there. A
conversion prescription preserves `kind='task'`; a reopening preserves the
requested status. `context` includes the counters, `tails_epic`,
`tails_epic_title` and `next_milestone`. The latter is a release milestone only:
when the next open milestone is non-release or absent, it is null. Use the
existing unassigned tails epic or create one without a milestone if missing;
`ask_user_milestone` follows filing in either case, including when nothing
was created. Look up that open, unassigned tails epic before creating another one.
Bugs always stay in their epic; ordinary work sent to tails does not block its
readiness. A started plan cannot be revised to enlarge its allowance.
