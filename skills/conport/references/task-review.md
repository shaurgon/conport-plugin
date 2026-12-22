# Task review and journal

Before taking a task, read [Roadmap discipline](roadmap.md#roadmap-discipline)
and [Work of a team](backlog-discipline.md#work-of-a-team).
For a handoff, read [Dispatch from the journal](dispatch.md#dispatch-from-the-journal).

### Execution

| Trigger | Tool |
|---------|------|
| Starting work | `update_task` → IN_PROGRESS (**before the first write on a task**) — only your own or a free task, `backlog.mine` first |
| Brief for whoever executes or reviews the task | `add_task_journal_entry` with `kind='brief'` |
| Work finished and it needs a check | `add_task_journal_entry` with `kind='report'` — it moves the task to REVIEW (a TODO or BLOCKED task is started first); no `update_task` around it |
| Reviewing a task in REVIEW | read the round with `list_task_journal` (`include_body=true`), then `add_task_journal_entry` with `kind='review'` and `verdict='approve'` or `verdict='changes_requested'` — changes requested return the task to IN_PROGRESS for the next round by themselves |
| Review approved | `update_task` → DONE **with `resolution=...`** |
| Changes requested | the task is already back in IN_PROGRESS (the next round): fix, then `add_task_journal_entry` with `kind='fix'` — it moves the task to REVIEW |
| "What happened on this task?" | `list_task_journal` (`round` filters one round; texts only with `include_body=true`, a page carries `next_offset` while entries remain), one entry in full with `get_task_journal_entry` (`entry_id`, or `kind` for the latest of a kind) |
| Done / Finished | `update_task` → DONE **with `resolution=...`** (see below) |
| Cancelled | `update_task` → CANCELLED **with `resolution=...`** (why dropped; allowed from REVIEW too) |
| Blocked | `update_task` → BLOCKED (never from REVIEW) |
| Closing a milestone after all its epics close | `update_milestone` → DONE **with `resolution=...`**. Manual only on explicit user request or at the release step. Automatic only for an ordinary milestone with a fresh `roadmap.current.close_action` and `as_model_lead=true`. |
| Milestone dropped | `update_milestone` → CANCELLED **with `resolution=...`** (why it left the roadmap) |

For the close in this table, see [Closing tasks](#closing-tasks).
For who can take the task, see [The take](#the-take).

**IN_PROGRESS gate.** Before your first ConPort write against a task, move it to
IN_PROGRESS. This keeps `current_focus` accurate and the backlog honest. A
`brief` is the one write that may come first: it is written while the task is
still TODO, before anyone starts. A task another person leads (its `assignee`
is not your person) is not moved to IN_PROGRESS unless your person told you to
take it over: write to it without the take.

**The review cycle.** A task whose work must be checked goes through REVIEW,
and every step of the way is an entry in the task's journal:

```
brief → IN_PROGRESS → work → report → REVIEW → review
    approve           → DONE with resolution
    changes_requested → IN_PROGRESS (round + 1) → fix → REVIEW → review → …
```

- **An entry moves the task.** A `report` takes the task to REVIEW (a TODO
  or BLOCKED task is started first), a `fix` takes it back to REVIEW, a
  `review` with `changes_requested` returns it to IN_PROGRESS; a `brief` and an
  approval move nothing. `update_task` is not needed around an entry — only the
  close after an approval is one.
- **The implementer's addendum in REVIEW.** Work the executor does while the
  task is in REVIEW is written there too: the Minor findings of an `approve`
  fixed in the same pass — a `fix` entry — or the branch moved onto a fresh
  epic branch before the review — a `report` entry. The entry moves nothing:
  the task stays in REVIEW in the same round and waits for a new `review`,
  because a review written before the addendum no longer opens DONE
  (`done_needs_approval`) or a return (`return_needs_review`). Never move the
  task to IN_PROGRESS for it. A reviewer does not write an addendum
  (`addendum_by_reviewer`).
- **The reviewer is never the executor.** Whoever did the work writes the
  `report` or `fix`; someone else reads it and writes the `review`. The two
  sign their entries with different names in `author` (an agent role or a
  person): a `review` signed like a `report` or `fix` of the same round —
  ignoring case and surrounding spaces — is refused. Without `author` an entry
  is signed by its role — `orchestrator`, `implementer` or `reviewer` — so the
  defaults never collide.
- **Rounds are the server's.** Every entry gets the task's current
  `review_round`; you never pass it. The round grows by one when the task goes
  back from REVIEW to IN_PROGRESS and when a DONE or CANCELLED task is reopened,
  so a verdict of an earlier round never opens REVIEW or DONE again.
- **Which entry fits which status:**

  | `kind` | Task status | What it is |
  |---|---|---|
  | `brief` | TODO, IN_PROGRESS, BLOCKED, REVIEW | The assignment: for the executor, or in REVIEW for the reviewer |
  | `report` | IN_PROGRESS, REVIEW | The executor's report — the first round by convention; in REVIEW, the addendum of a moved branch |
  | `fix` | IN_PROGRESS, REVIEW | The report on the fixes — the second round and later by convention; in REVIEW, the addendum of fixed Minor findings |
  | `review` | REVIEW | The verdict, `verdict` required: `approve` or `changes_requested` |

- **The journal only grows.** An entry is never edited or deleted — a
  correction is a new entry. `get_task` shows the task's `review_round` and a
  `journal` summary (`counts` per kind, `last_verdict` and its round
  `last_verdict_round` — a round below `review_round` is an earlier round's verdict;
  both are `null` while an addendum of that round waits for a new review).
- **Review is opt-in, then binding.** A task nobody reviews still goes
  IN_PROGRESS → DONE. Once a task has a `report`, `fix` or `review` entry, it
  closes only through REVIEW — cancelling and reopening it, or closing it as an
  epic and demoting it, does not get around that. A `brief` alone binds nothing.
  An epic never enters REVIEW and takes no new journal entries, but keeps the
  journal of the task it was promoted from; that journal binds it only when it
  has no child tasks (it then closes only as a task) or when it is demoted.
- **REVIEW is open work.** A task in REVIEW blocks the tasks that depend on it
  (`ready`), keeps its epic and milestone open, and leaves REVIEW only to DONE
  (approved), to IN_PROGRESS (changes requested) or to CANCELLED. An epic tail
  with a child in REVIEW prescribes `Review task-N` (`review task-N` after a
  `Finish …` step); a task left in REVIEW
  is listed in `review_tasks` of `init` and in `stale_review` of `get_agenda`
  until a separate reviewer writes its `review` entry.

#### Review refusals

**Review refusals — one action each.** A refused write changes nothing. The
answer carries `error`, a `message` that prescribes the action, and `context`
(`task_id`, `status`, `review_round`, and the last verdict where it matters).

| Refusal | What it means | Do exactly this |
|---|---|---|
| `review_from_in_progress_only` | REVIEW was asked from a status other than IN_PROGRESS, or on a new task | Move the task to IN_PROGRESS, finish the work and the `report`, then REVIEW. Create tasks in TODO |
| `review_on_epic` | An epic was sent to REVIEW, or a task in REVIEW was promoted to an epic | Review the epic's children; close the epic with a `resolution` once they are closed |
| `review_needs_report` | IN_PROGRESS → REVIEW without a `report` or `fix` in the current round | Add a `report` (first round) or `fix` entry for the round in `context`, then REVIEW again |
| `done_needs_review` | DONE was asked outside REVIEW for a task with a `report`, `fix` or `review` entry, a closed epic with one was demoted to a task, or a childless epic with one was closed | Do what the `message` names for the starting state: from IN_PROGRESS move to REVIEW; from TODO, BLOCKED or CANCELLED move to IN_PROGRESS, then REVIEW; a closed epic is demoted in the write that reopens it to IN_PROGRESS; a childless epic gets child tasks or is demoted the same way. Then get an `approve` |
| `done_needs_approval` | REVIEW → DONE when the round's last `review` is not `approve`, or a `report` or `fix` was written after it | A reviewer adds a `review` with `verdict='approve'` in this round, then DONE. Never write your own approval for your own work |
| `done_needs_resolution` | REVIEW → DONE without a `resolution` | Repeat the call with `resolution` |
| `return_needs_review` | REVIEW → IN_PROGRESS when the round's last `review` is not `changes_requested`, or a `report` or `fix` was written after it | A reviewer adds a `review` with `verdict='changes_requested'` first. Work of the implementer in REVIEW needs no return: write it as a `fix` or `report` there |
| `review_exit_not_allowed` | REVIEW → TODO, BLOCKED or PARKED | Finish the review (approve → DONE, changes requested → IN_PROGRESS) or CANCEL with a `resolution` |
| `journal_on_epic` | A journal entry on an epic | Write it on the child task the work belongs to |
| `journal_task_closed` | A journal entry on a DONE or CANCELLED task | Reopen the task to IN_PROGRESS only if there is new work; otherwise write nothing |
| `journal_kind_not_allowed` | The `kind` does not fit the task's status; `context` lists the kinds that do | Write one of those kinds, or first move the task to the status the entry needs |
| `reviewer_is_author` | A `review` signed with the `author` of a `report` or `fix` of the current round; `context` names the `round` and the `author` | The reviewer adds the `review` under its own name; never review your own work |
| `addendum_by_reviewer` | A `report` or `fix` on a task in REVIEW signed `reviewer`, `reviewer:<agent>` or like a `review` of the current round; `context` names the `round`, the `kind` and the `author` | The implementer adds the entry under its own name |
| `invalid_verdict` (422 over REST) | `verdict` on an entry that is not `review`, or a `review` without one | Pass `verdict` on `review` only, `approve` or `changes_requested` |
| `task_assigned_to_other` | A take or an assignee change of a task another person leads (`context.assignee`) | Take another task, or tell your person who leads it and ask. `take_over=true` only on your person's word, never on your own |

#### Closing tasks

**Closing tasks — always pass `resolution`:**
On `status=DONE` or `CANCELLED`, pass a `resolution` argument with the verdict
(what was done / why cancelled). The server:

1. Appends a `## Resolution` section to the task's description (preserves the
   original spec verbatim).
2. Auto-creates a linked `progress_entry` so the close shows up in
   `recent_activity`, `list_progress`, and search.

A task in REVIEW closes as DONE only after an `approve` of its current round
with no `report` or `fix` written after it, and there `resolution` is required, not just expected (`done_needs_resolution`).
The verdict and the reports stay in the journal; the `resolution` says what
was delivered.

**Do NOT call `log_progress` separately for task closes** — that would
duplicate the entry. `log_progress` is for progress events that don't belong
to a single closing task (e.g. mid-implementation notes, infra changes).

For a child of an epic, check [Epic in its own branch](epic.md#epic-in-its-own-branch)
before closing the task.

## The review cycle

A task whose work must be checked goes through the **REVIEW** status, and
every step of the way is an entry in the **task journal**:

```
brief → IN_PROGRESS → work → report → REVIEW → review
    approve           → DONE with a resolution
    changes_requested → IN_PROGRESS (round + 1) → fix → REVIEW → review → …
```

The executor writes the `report` (and, in later rounds, the `fix`); a reviewer
who did not do the work writes the `review` with its `verdict`. Every entry
names its `author` — the role or name of who wrote it — and the executor and
the reviewer sign with different names: a `review` whose `author` matches the
author of a `report` or `fix` of the same round, ignoring case and surrounding
spaces, is refused with `reviewer_is_author`. The journal is
written with `add_task_journal_entry` and read with `list_task_journal` and
`get_task_journal_entry`. An entry written with `add_task_journal_entry` moves
the task by itself: a `report` takes it to REVIEW (a TODO or BLOCKED task is
started first), a `fix` back to REVIEW, a `review` with `changes_requested` back
to IN_PROGRESS; only the close after an approval is an `update_task`. An entry
written through the REST API (`POST /projects/{project}/tasks/{task_id}/journal`)
moves the task the same way, so no update of the task goes around it. The answer
(201) is the entry with `status` — where the entry moved the task, `null` when it
moved nothing — and `move_refused`: when the entry is written but the move after
it is refused, the entry stays and the refusal comes back there with its `error`,
`message` and `context` (otherwise `null`). `get_task` carries the task's `review_round` and a
summary (`counts` per kind, `last_verdict` and its round `last_verdict_round` — a
round below `review_round` is an earlier round's verdict; both are `null` while a
`report` or `fix` of that round written after it waits for a new review).

| `kind` | Task status | What it is |
|---|---|---|
| `brief` | TODO, IN_PROGRESS, BLOCKED, REVIEW | The assignment: for the executor, or in REVIEW for the reviewer |
| `report` | IN_PROGRESS, REVIEW | The executor's report — the first round by convention; in REVIEW, the addendum of a branch moved before the review |
| `fix` | IN_PROGRESS, REVIEW | The report on the fixes — the second round and later by convention; in REVIEW, the addendum of the Minor findings of an `approve` |
| `review` | REVIEW | The verdict: `approve` or `changes_requested` |

- **The implementer's addendum in REVIEW.** A `report` or `fix` on a task in
  REVIEW moves nothing: the task stays in REVIEW in the same round and waits
  for a new `review`, because a review written before the addendum no longer
  opens DONE or a return. An addendum signed `reviewer`, `reviewer:<agent>` or
  like a `review` of the round is refused with `addendum_by_reviewer`.
- **Rounds belong to the server.** An entry is stamped with the task's current
  `review_round`. The round grows by one when the task goes back from REVIEW to
  IN_PROGRESS and when a DONE or CANCELLED task is reopened, so the report and
  the verdict of an earlier round never open REVIEW or DONE again.
- **The journal only grows.** No entry is edited or deleted; a correction is a
  new entry. Deleting the task deletes its journal.
- **Review is opt-in, then binding.** A task nobody reviews still goes
  IN_PROGRESS → DONE. Once a task has a `report`, `fix` or `review` entry it
  closes only through REVIEW — cancelling and reopening it, or closing it as an
  epic and demoting it, does not get around that. A `brief` alone binds nothing.
- **Only leaf tasks are reviewed.** An epic never enters REVIEW and takes no
  new journal entries, but keeps the journal of the task it was promoted from;
  that journal binds it only when it has no child tasks (it then closes only
  as a task) or when it is demoted. Creating a task in REVIEW is refused too.
- **REVIEW is open work.** A task in REVIEW blocks the tasks that depend on it
  (`ready`), keeps its epic and milestone open, is listed by default, and
  leaves REVIEW only to DONE (approved), to IN_PROGRESS (changes requested) or
  to CANCELLED. Writing the status a task already has is never a transition.
- **Waiting reviews surface.** `init` lists the tasks in REVIEW that are
  not snoozed (`review_tasks`) with an instruction to have them reviewed before new work,
  and `get_agenda` flags the ones untouched for a day
  (`housekeeping.stale_review`) until a separate reviewer writes the `review`
  entry. In a shared team both list only the caller's own and free tasks.

Each refused step is a structured payload — `error`, a `message` prescribing
one action, and `context` with `task_id`, `status`, `review_round` (plus the
last verdict for `done_needs_approval` and `return_needs_review`). REST answers
`409` (`invalid_verdict`: `422`) with the same fields in `detail`; a refused
write changes nothing.

See [Review refusals](#review-refusals) for the condition and action for each code.

If the entry was saved but the move failed, follow the refusal in
`move_refused` and keep the entry ID.

## The assignee

In a team of several people, each with their own agents, a task has an
**assignee** — the member of the project's team who leads it — so that the
agents of two people never take the same task. Any kind has one: `task`, `bug`
and `epic` (the assignee of an epic is its lead).

A user is answered in one form everywhere: `{handle, email, former_member}`.
The `handle` is `us` and 8 characters (`^us[a-hjkmnp-z2-9]{8}$`), fixed for the
user's life and independent of how they sign in; `email` comes from the team's
member list and is `null` when there is none or the user is no longer a member;
`former_member` is `true` once the user is no longer an active member of the
project's team. A text a person reads names a user by the email, else by the
handle. No answer carries an internal user id.

Where a user is accepted (`assignee`, the list filter), pass a `handle`, an
email address (case does not matter) or `"me"`; surrounding spaces are
ignored. Only active members of the project's team are found.
`list_team_members` lists them.

### The take

Entering IN_PROGRESS is a **take**. The decision is made under the lock of the
task's row, so of two simultaneous takes of one task exactly one passes.

| Path | What it is |
|---|---|
| `update_task(status='IN_PROGRESS')` from TODO, BLOCKED, DONE or CANCELLED | A take |
| `update_task(status='IN_PROGRESS')` repeated on a task in IN_PROGRESS | A take (on your own task it renews the lease) |
| A `report` journal entry on a task in TODO or BLOCKED | A take |
| `add_task` / `add_linked_task` with `status='IN_PROGRESS'` and no `assignee` | A take by the creator |
| `add_task` / `add_linked_task` with `status='IN_PROGRESS'` and `assignee=X` | An assignment of X, not a take |
| The return of a `review` with `changes_requested` | Not a take and not checked: a move of the review cycle |

| The assignee now | Result of the take |
|---|---|
| None | The caller becomes the assignee |
| The caller | Passes; the assignee does not change |
| Someone else | Refused with `task_assigned_to_other`; nothing is written |

A take by a call with no user — a scheduled job, an operator's script —
passes and leaves the assignee as it is. A task in IN_PROGRESS with no
assignee is free: an agent that continues it takes it with a repeated
`status='IN_PROGRESS'`.

### Assign, take over, release

`update_task(assignee=…)` and `add_task` / `add_linked_task` (`assignee=…`)
set the assignee; `assignee="none"` removes it, on every surface (MCP, REST,
CLI, the list filter). An omitted `assignee` changes nothing; a JSON `null` is
refused by parameter validation (REST `422`): one action has one spelling.

| The assignee now | New value | Needs |
|---|---|---|
| None, or the caller | Any member, or `none` | Nothing |
| Someone else | Any member, or `none` | `take_over=true`, otherwise `task_assigned_to_other` |

`take_over=true` together with `status='IN_PROGRESS'` takes someone else's
task for yourself in one call. Any member of the team may assign and take
over, an admin and a member alike. An agent passes `take_over=true` only on
its person's word, never on its own initiative. A write that leaves the
assignee as it is — the current assignee again, `take_over=true` alone, a take
of your own task — records no assignment event. The summary of `update_task`
names a change: `— assigned to <handle>` or `— taken over from <handle>`.

The CLI does the same:
`npx -y conport@^0.17.0 task assign <id> <handle|email|me|none> [--take-over]`,
and `npx -y conport@^0.17.0 task list --assignee me|<handle>|none`; in a
project with roots, `npx -y conport@^0.17.0 task list --in-root <root>|none`
lists the tasks of one root (`none`: the tasks without a root). The
dashboard shows the assignee in the task list, filters by it (mine, free, a
member) and sets it on the task card; a change of someone else's assignee, or
IN_PROGRESS on someone else's task, asks `<name> leads this task. Take it over?`
first.

### What is not guarded

Only the take and the change of the assignee are guarded. Editing the title,
the description, the priority, the epic or the milestone, BLOCKED, CANCELLED,
closing after an `approve`, and every journal entry but the `report` that
starts a task stay open to any member, as before. The lease belongs to the
task, not to a person: any edit of a task in IN_PROGRESS, someone else's
included, renews it. A change of the assignee through `update_task` is an edit
like any other: it moves `updated_at` and renews the lease of a task in
IN_PROGRESS.

### Life cycle

- DONE and CANCELLED keep the assignee. Reopening to IN_PROGRESS is a take: on
  someone else's task it needs a take over. Reopening to TODO keeps the
  assignee.
- The expiry of the lease returns the task to TODO and keeps the assignee.
- **Children of an epic with another assignee.** A child of an epic may be
  assigned to someone other than the epic's lead. The lead's session neither
  takes nor takes over such a child: its assignee leads it in their own
  session from the epic's branch and merges it into that branch. The epic
  still closes only once every child is closed (`epic_not_ready`).
- **A member leaves or is removed** from the team: their open tasks (TODO,
  IN_PROGRESS, REVIEW, BLOCKED) lose the assignee in the same transaction;
  their closed tasks keep it, shown with `former_member: true`.
- **An account is deleted:** its open tasks lose the assignee when the
  membership ends; the closed ones keep it until the account itself is purged,
  then the reference is cleared.
- **A project moves to another team:** assignees who are not members of the
  target team are removed in the same transaction, open and closed tasks
  alike.

Removing an assignee this way changes neither the status nor `updated_at` nor
the lease of the task.

### Assignment history

Every change of the assignee is recorded as an event — `cause`, the user
before (`from`), the user after (`to`), who made it (`actor`, `null` for the
system) and when (`at`). The causes: `assign`, `take`, `take_over`, `release`,
`member_left`, `account_deleted`, `project_transferred`. Events are only ever
added.

The history lives only in the project export: each task there carries its
`assignee` and its whole `assignment_history`, users in the same form. No task
answer carries the history — `get_task`, the lists, REST reads and the
answers of writes carry only `assignee` (`{handle, email, former_member}` or
`null`).

### In a Private Team

The server records the assignee by the same rules — a take makes the owner
the assignee, so a project moved to a shared team arrives with its history —
but shows nothing: task answers carry no `assignee` key, the export carries
neither `assignee` nor `assignment_history`, `init` and `get_agenda` give no
new keys and filter nothing, and the dashboard shows no assignee. `assignee`
and `take_over` are accepted and change nothing but the record.

### Refusals

Both refusals have the shape of the review cycle's: `error`, a `message`
prescribing one action, and `context`.

| Refusal | HTTP | Raised when | `context` | `message` |
|---|---|---|---|---|
| `task_assigned_to_other` | 409 | A take of someone else's task, or a change of someone else's assignee, without `take_over` | `task_id`, `assignee` (`{handle, email, former_member}`) | `Pick another task, or pass take_over=true only on your person's word` |
| `assignee_not_member` | 422 | `assignee` is not an active member of the project's team: an unknown handle, an address from outside the team, a former member | `assignee` — the value as sent | `Name a member of the project's team: list_team_members` |

An unknown handle and a user of another team are answered identically: the
refusal never tells whether someone exists outside the team.
