# Routines — Periodic Backlog Cycles

A **routine** is a recurring, policy-driven pass over a project's backlog: one
invocation fetches the agenda, reconciles stale work, does housekeeping,
executes what the policy allows, and files a run digest. ConPort provides the
server half — the stored policy, a one-call agenda, a run journal, and the task
mechanics the cycle relies on.

Before executing a cycle read the installed **conport-routine** skill or
[its published runbook](https://conport.app/docs/projects/skills/conport-routine/start.md).
For the rest of the policy, use [Selection mode](#selection-mode) and
[Empty-day protocol](#empty-day-protocol) on this page.

## Pull model

ConPort **never launches agents**. The server prepares data on its own
schedule — aggregating the agenda, detecting rhythm gaps, waking snoozed
tasks, and auto-releasing expired task leases — and the harness (cron,
scheduler, platform loop) wakes the agent. The agent then pulls the prepared
state and runs one iteration.

## Server surface

### get_agenda

`get_agenda(project, ready_limit=10, delta_hours=24, root=None)` returns the
whole starting agenda in one call. Empty sections are omitted. `root` — the
root of the session in a project of several repositories (see *Roots* on the
architecture-model page): `ready_top` then holds the tasks of that root and
the tasks without a root; `root="none"` keeps only the tasks without a root.
The other sections stay project-wide. A name that is not a root of the project
is refused `root_not_found`.

| Section | Contents |
|---|---|
| `woken_tasks` | Tasks whose `snooze_until` has elapsed since the last hygiene pass |
| `ready_top` | Up to `ready_limit` unblocked, non-snoozed TODO tasks ranked with `effective_priority <= 2` across milestones first, then the current milestone, then the rest; within each group, effective priority then most recently updated (an open Bug goes first among the children of its epic and lifts neither itself nor its epic here); with `selection='tagged'` only tasks marked `routine_eligible` |
| `housekeeping` | `stale_in_progress` (in progress > 24 h), `stale_review` (in REVIEW and untouched > 24 h, with `hours_in_review`: hours since the task in REVIEW was last touched, by a journal entry or an edit), `blocked_too_long` (blocked > 7 days) |
| `activity_delta` | Closed tasks and new progress entries within the last `delta_hours` |

In a shared team the agenda is the caller's: `woken_tasks`, `ready_top`,
`stale_in_progress`, `stale_review` and `epic_tails` hold only the caller's
own tasks and free ones (with no assignee). `ready_top` leaves out other
people's roots, and someone else's epic drops out with its children.
`blocked_too_long` keeps every row and each carries its `assignee`
(`{handle, email, former_member}`, or `null`). In a Private Team the agenda
gives no new key and filters nothing. The assignee, the take and the take
over are on the task hierarchy page.

See the conport skill for [roots](https://conport.app/docs/projects/skills/conport/references/roots.md)
and [assignments](https://conport.app/docs/projects/skills/conport/references/backlog-discipline.md).

### get_routine_config / set_routine_config

One config row per project — the stored policy of the cycle, portable across
clients. `get_routine_config(project)` returns the row, or the defaults
with `is_default: true` when no row exists (running on the defaults is fine).
`set_routine_config(project, ...)` upserts with partial update;
`enabled=false` switches the cycle off entirely.

| Field | Values | Default | Meaning |
|---|---|---|---|
| `enabled` | bool | `true` | Master switch |
| `cadence` | `daily` \| `weekly` | `daily` | Weekly adds a reflection block |
| `max_tasks_per_run` | 1–20 | 2 | Execution cap per iteration |
| `priority_threshold` | 1–5 | 3 | A run may only pick tasks with `priority <= threshold` |
| `autonomy_level` | 0–2 | 1 | How much a run may do (below) |
| `selection` | `threshold` \| `tagged` | `threshold` | Which tasks a run may pick up (below) |

| Level | Name | What a run may do |
|---|---|---|
| 0 | Report | Fetch the agenda, reconcile stale work, file the digest — nothing else |
| 1 | Housekeep | Level 0 + unblocking/snoozing stuck tasks |
| 2 | Execute | Level 1 + executing ready tasks, up to `max_tasks_per_run` |

### Selection mode

`selection` decides which tasks a level-2 run may pick up on its own:

| Mode | Execution pool |
|---|---|
| `threshold` (default) | Any ready task with `priority <= priority_threshold` |
| `tagged` | Only tasks explicitly marked `routine_eligible=true` — which must additionally satisfy `priority <= priority_threshold` |

`routine_eligible` is an opt-in flag on the task itself (`add_task` and
`update_task` accept it; `list_tasks` filters by it; default `false`). It
keeps **importance and agent-executability orthogonal**: a task is marked
because an agent may safely do it unattended, not because it is important or
urgent. Never down-prioritize a task or park it behind a permanent snooze
just to keep the routine away from it — switch to `selection='tagged'` and
simply leave it unmarked.

In tagged mode the agenda's `ready_top` is filtered server-side; nothing else
is filtered by the flag — housekeeping, `woken_tasks`, the activity delta,
and init's `backlog.top`. Two semantics to keep straight:

- Eligibility gates **presence, not ranking**: a marked epic's
  `effective_priority` and `subtask_count` still roll up from all of its
  active children, including unmarked ones.
- Mark the exact row the agent may pick up: an unmarked epic is excluded
  even if its children are marked (and children of an active epic are
  hidden behind it anyway) — when the whole epic is agent-executable, mark
  the epic itself.

### routine_run_start / routine_run_finish

Every iteration is journaled. `routine_run_start(project)` opens the entry
and returns `{id, started_at, already_open}`. `already_open: true` means the
previous run never finished — the same open run is returned instead of a new
one; resolve it first (a dead run is closed with `outcome='aborted'`).

`routine_run_finish(project, run_id, outcome, summary, task_ids)` closes
the run. The `outcome` vocabulary:

| Outcome | When |
|---|---|
| `completed` | Anything was done — including reconcile-only or housekeeping-only runs |
| `empty` | The empty-day protocol fired |
| `aborted` | The run was abandoned (typically when closing a dead `already_open` run) |

The finish call **creates the run's progress entry itself** — a separate
progress log for the run would duplicate it. Finishing an already-closed or
unknown run is an error.

### routine_suggestion in init

The `init` response may carry a `routine_suggestion` — an offer to set up a
periodic cycle. It appears only when the project has **no routine config row**
and looks routine-ripe: at least five TODO tasks and at least five progress
entries over the last fourteen days. The signal carries the reason counters, a
`suggested_config`, and a hint.

It fades permanently as soon as **any** config row exists: accept with
`set_routine_config(...)`, or dismiss forever with
`set_routine_config(enabled=false)`. There is no separate dismissal memory —
the presence of the row is the memory.

### Task mechanics the cycle relies on

- **`list_tasks(ready=true, order="priority", offset=N, root=…)`** — a deeper
  priority-ordered slice when the agenda's `ready_top` isn't enough. With
  `ready=true`, `root` keeps the tasks of that root and those without a root,
  as the agenda does; each row carries its `root`.
  `ready=true` excludes tasks with an unresolved `blocks`/`requires`
  dependency (`suggests` never blocks); `order="priority"` ranks by
  `effective_priority` (the task's own priority rolled up with the minimum
  priority of its active children) and includes that field in each row;
  `offset` paginates the slice. A `routine_eligible=true` filter narrows the
  slice to opted-in tasks — required when extending the pool under
  `selection='tagged'`.
- **`snooze_until`** — `update_task(snooze_until=<ISO timestamp>)` hides a
  task from default listings until the date; an empty string clears it. Tasks
  wake dynamically the moment the timestamp passes; a nightly hygiene job
  clears elapsed values, and freshly woken tasks surface in the agenda's
  `woken_tasks`.
- **Lease on IN_PROGRESS** — moving a task to IN_PROGRESS sets a claim lease
  (default 24 hours); any further update while the task is IN_PROGRESS renews
  it; leaving IN_PROGRESS clears it. An hourly job returns expired-lease tasks
  to TODO with a progress note, so a crashed run cannot hold tasks hostage. A
  task in REVIEW holds no lease: it waits for a reviewer, not for its executor.
  The lease belongs to the task, not to a person: any edit renews it, someone
  else's included, and its expiry keeps the task's assignee.
- **The take** — in a shared team moving a task to IN_PROGRESS is a take: a
  free task becomes the caller's, the caller's own passes, and a task another
  person leads is refused with `task_assigned_to_other` and nothing written.
  A run never passes `take_over=true`: that is only on a person's word. The
  rules are on the task hierarchy page.
- **REVIEW and the task journal** — finished work that needs a check goes to
  REVIEW with a `report` entry (`add_task_journal_entry` moves the task); a separate reviewer
  reads the round (`list_task_journal`) and writes a `review` with a verdict,
  signed with its own name rather than the report's author. `approve` lets
  the task close as DONE with a resolution; `changes_requested` sends it back
  to IN_PROGRESS for the next round. A task in REVIEW blocks its dependents in
  `ready=true` and cannot be moved to TODO or BLOCKED. The full
  cycle and its refusals are on the task hierarchy page.

For a take or a review, read the conport skill's [task and journal rules](https://conport.app/docs/projects/skills/conport/references/task-review.md).

### Rhythm gaps

Scheduled gap detection watches the cycle's rhythm. The server resolves these
gaps itself: it closes a dead run on its own, and asks a person about the rest
through the questions of an interactive session's `init` (see
`projects/gaps`). A run triages none of them.

| Gap type | Fires when | Resolution |
|---|---|---|
| `routine_run_missed` | An enabled config exists but the last finished run — or the config itself, when no run has ever finished — is older than the cadence window plus slack (daily → 36 hours, weekly → 9 days) | Question: run now, disable the routine, or keep it |
| `routine_run_died` | A run started and never finished within a day | The server finishes the run as `aborted` |
| `task_blocked_too_long` | A task has sat BLOCKED for over a week | Question — to the task's assignee while they are a member of the team; to anyone when there is none, or when the assignee has not received it within a week of its detection: snooze for 14 days, back to TODO, or cancel |
| `backlog_starving` | TODO tasks exist but none are ready (blocked by dependencies or snoozed) | Question: review the dependency chains, or keep |

For interactive sessions, see [Questions from init in conport](https://conport.app/docs/projects/skills/conport/references/questions.md).

## The runbook — one iteration

The **conport-routine skill operationalizes this runbook**; the phases below
are the contract it follows.

1. **Start** — `init(questions=false, root=…)`: a run has no person to answer the
   questions `init` hands out; `get_routine_config` (disabled → report and exit);
   `routine_run_start` (resolve an `already_open` run first); `get_agenda`.
   The run passes the root of its session — `root` of the `.conport.json` of
   the repository it works in — to `init`, `get_agenda` and `list_tasks`; a
   repository whose `.conport.json` names no root passes none. A task of
   another root is not executed: the digest names it with its root.
2. **Reconcile** (all autonomy levels) — every `stale_in_progress` task gets
   an explicit verdict: continue (refresh the lease), return to TODO, or close
   with a resolution. Nothing is dropped silently. The routine reconciles only
   its own and free work: in a shared team `stale_in_progress` holds nothing
   else, and a free task the run continues is taken with a repeated
   `status='IN_PROGRESS'`. `woken_tasks` need no
   separate handling — a woken task re-enters the general ready pool and gets
   a mention in the digest, except when the snooze was set as "re-check X by
   this date": then the re-check itself is the task's work.
3. **Housekeeping** (level ≥ 1) — resolve each `blocked_too_long` task that
   is the run's own or free: unblock, decompose, or snooze with a concrete
   date; a task another person leads is only named in the digest with its
   assignee. Tasks in `stale_review` are never sent back to TODO or BLOCKED:
   they are reviewed in the execute phase, or named in the digest below level 2.
4. **Execute** (level 2 only) — take at most `max_tasks_per_run` tasks from
   the ready pool filtered to `priority <= priority_threshold` (under
   `selection='tagged'`, only `routine_eligible` tasks), one at a time,
   each through IN_PROGRESS → work → verify → DONE with a resolution. A take
   refused with `task_assigned_to_other` means another person leads the task:
   pick another one. Tasks
   waiting in REVIEW come first, and each review counts against
   `max_tasks_per_run` as one taken item, as an epic tail does. Work that needs a check — always a task whose
   journal has a `report`, `fix` or `review` entry — goes IN_PROGRESS → `report` → REVIEW → a `review` by
   a separate reviewer, never by the run that did the work → DONE on `approve`,
   or back to IN_PROGRESS on `changes_requested`, then `fix` and REVIEW again.
   With no separate reviewer available the task stays in REVIEW and the digest
   names it.
   `max_tasks_per_run` counts the **pool items you take**, not the tasks you
   close. If a taken item turns out to be a body of work rather than a leaf,
   the run's work on it **is the decomposition**: promote it to an epic, create
   its subtasks and dependencies, and stop there — that completes the run's
   work on that item. Do not then drain the new subtree in the same run;
   executing those subtasks belongs to later iterations, each picking up one on
   priority like any other ready task.
5. **Digest** — `routine_run_finish` exactly once: the outcome, a short
   factual summary (including the stale-task verdicts), and every task the run
   touched.
6. **Empty day** — the protocol below.

### Empty-day protocol

When nothing is ready **and** housekeeping holds nothing actionable at the
configured autonomy level: `routine_run_finish(outcome='empty')` with a
one-line summary, then exit. Do not invent work, do not re-prioritize or
rewrite the backlog on your own initiative, do not expand scope. An empty
agenda is a valid, healthy outcome — the correct output is a truthful `empty`
record, not manufactured activity.

### Weekly reflection

With `cadence = 'weekly'` the same runbook gains one reflection block before
the digest: compare estimated against actual durations on the tasks closed during
the week, and walk every BLOCKED task — is the blocker still real? Only the
run's own and free BLOCKED tasks are changed; one another person leads is
named with its assignee. The
findings fold into the same run summary; there is no separate report entity.

The estimate-vs-actual comparison is served by
`get_estimation_stats(project, limit=50)` — plan/actual calibration stats
over the freshest closed estimated tasks (sample size, median actual/plan
ratio, p50/p90 actual durations, a per-priority breakdown, recent samples) —
call it before estimating new tasks and scale by the historical ratio. Each
individual close also echoes its own drift: when a task with an estimate and
measurable timing transitions to DONE, the `update_task` response carries an
`estimate_drift` object (`estimated_seconds`, `actual_seconds`, `ratio`).
