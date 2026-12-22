# Tasks and milestones

See [Call format](command_list.md#call-format) for the tool prefix and the difference between **Refusals** and **Errors**.

## Tasks

In a shared team every task answer — `get_task`, the rows of `list_tasks`,
the answers of `add_task`, `add_linked_task` and `update_task` — carries
`assignee`: `{handle, email, former_member}`, or `null` for a free task. No
task answer carries the assignment history; the project export alone holds
it, each task with its whole `assignment_history`. In a Private Team the
answers carry no `assignee` key, and `assignee` and `take_over` are accepted
and only recorded. The take, the take over, the release and their refusals
are on the task hierarchy page.

See [task hierarchy](https://conport.app/docs/projects/task-hierarchy.md) for assignment rules.

`kind='bug'` is a leaf with the same journal, review, time and hierarchy rules
as `task`. An open Bug goes first among the children of its epic: priority
lists of an epic's children (`parent_task_id` with `order='priority'`) put it
first, before `effective_priority`; creation order is unchanged. Among roots,
in the `init` backlog and in the agenda a Bug lifts neither itself nor its
epic.

### add_task

Create a task or an epic, with optional hierarchy and priority

```
mcp__conport__add_task({
  project: <project>,
  title: "Implement auth",
  status: "TODO",
  priority: 2,
  estimated_seconds: 5400
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| title | string | yes | Title (max 200 chars) |
| description | string | no | Description (max 2000 chars) |
| status | string | no | TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED (default: TODO). A new task is never created in REVIEW (`review_from_in_progress_only`): a task enters REVIEW from IN_PROGRESS |
| priority | integer | no | 1-5 (1=critical, 5=idle, default: 3) |
| parent_task_id | integer | no | Per-project ID of parent task. The parent must be `kind='epic'` |
| kind | string | no | `task` (default, ordinary leaf), `bug` (defect leaf), or `epic` (root container). Tasks and Bugs attach under epics; an epic can never have a parent |
| estimated_seconds | integer | no | Estimated effort in seconds. Epic rows reject it (`epic_does_not_carry_time_fields`) — an epic's effort is summed from its children |
| routine_eligible | boolean | no | Opt-in marker for the autonomous routine cycle: `true` lets an agent pick the task up on its own (`selection='tagged'`). Orthogonal to priority (default: false) |
| milestone_id | integer | no | Per-project ID of the roadmap milestone this epic belongs to. Only `kind='epic'` rows may carry one (`milestone_on_non_epic`); an unknown milestone is rejected with `milestone_not_found`. `0` means no milestone — exactly the same as omitting it (there is nothing to detach on create) |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the project's team; `"none"` leaves the task free; omit to leave it free too. `null` is refused. A task created with `status: "IN_PROGRESS"` is assigned to that member; with no `assignee` it is taken by you |

**Returns:** a slim echo — `id`, `tags`, `summary` — plus the applied `kind`,
`estimated_seconds` and `milestone_id`, and `assignee`
(`{handle, email, former_member}` or `null`; in a shared team only). Creating a child under an epic also
returns `epic_progress`: `epic_id`, `epic_title`, `open_children`,
`total_children`, `closable` (no open children and the epic still open),
`plan_tasks`, `ordinary_added`, `bugs`, `growth_ceiling`, `plan_started`
(`true` once the epic's plan has started) and `plan_document` (`true` when a
document of type `plan` clarifies the epic). Read the ceiling
from `epic_progress.growth_ceiling`; `null` means no ceiling applies, not zero
or a request to calculate one locally. When a ceiling applies, the server
summary includes `ordinary after plan N of C, bugs B`.

The optional `grew_after_start: true` marks an ordinary task added after an
ordinary sibling in an attachment batch has started (a `started_at` value or
status other than TODO). A batch has another ordinary sibling attached
within ten minutes. A Bug never gets this marker and never consumes the
ordinary ceiling. The summary marks this as tail growth; a root task has no
`epic_progress`.

**Growth refusal:** `epic_growth_ceiling` (HTTP 409 on REST) supplies
`context.tails_epic`, `context.tails_epic_title`, `context.next_milestone` and
ordered `suggestions`. Execute those calls in order; `plan import` prints
them too. They route the refused ordinary work to the release tails epic.
`ask_user_milestone` appears whenever that target epic has no milestone,
whether it was found or created: ask the person and attach it to the chosen
milestone. Do not infer a milestone or count growth locally. The same
refusal can apply when re-parenting, converting a Bug to an ordinary task,
or reopening a cancelled ordinary task through `update_task`.

**Plan import.** Every run of `npx -y conport@^0.23.0 plan import <file>`,
including edits after `plan pull`, checks the selected document in the same
project before writing. Selection order is `--spec doc-N`, the single spec
that clarifies the epic, then `spec_doc_id` in `<file>.conport.json`.
`--epic <id>` alone suffices with one linked spec. Resolve conflicting or
multiple specs first. A missing, invalid, deleted or non-spec sidecar
reference cannot establish a spec. A failed spec check leaves the sidecar untouched.
Success links both documents to the epic with `clarifies`, the plan to its
tasks with `clarifies` and description `Task N`, and `plan -derived_from-> spec`.

**Recovering an import.** Keep the file and `<file>.conport.json` together.
`plan pull` saves the server's `document_hash` alongside the file checks
`sha256` and `tail_sha256`. The CLI checks the source project, document
and hash before writing and verifies the raw plan after writing markers.
An old sidecar can prove the base with a `sha256` matching the raw body.
Without a proven base only a verified replay is safe, even with `--epic`.

On a late conflict or lost response stop. Keep the `partial` sidecar and
compare the raw plan, markers, tasks and links with the recorded numbers.
Keep existing work and `awaiting-plan`. If only the plan was linked,
reuse `--epic <id> --spec doc-N` for that epic. On divergence save both
local files separately, run `npx -y conport@^0.23.0 plan pull <epic>`
in the original project and team, and carry over only missing edits above
`<!-- conport-pull-tail -->`. Reconcile existing markers before a new
import. Reuse task numbers and fill only missing links. Never resend a
stale body with a newer hash.

**CLI refusals.** Check completed actions before continuing. Do not launch
work on a refusal.

| Code | Commands | One action |
|---|---|---|
| `document_write_unknown` | `plan import`, `superpowers migrate`, `documents upload`, document writes through `conport api`, `proposal accept` and `proposal decline` | Reread the raw document to verify what was saved. |
| `document_hash_missing` | `conport epic`, `proposal accept` and `proposal decline` | Read again after the server is updated. |
| `task_write_unknown` | `proposal accept` and `proposal decline` | Verify the proposal, tasks and links before another run. A task or link may already exist even if the state line is unchanged. |
| `proposal_state_missing` | `proposal accept` and `proposal decline` | Restore the state line in the proposal. |

**Plan import refusals:** `plan import` refuses before it writes anything:
- `plan_missing_final_review`: a first import of a plan whose last section is not `Final review` — add a last section `### Task N: Final review` and import again.
- `plan_section_needs_task`: a new section without a task marker in an epic whose plan has started — file the task with `add_task` first (the person approves it), then put its marker under the heading.
- `spec_has_epic`: an import with `--spec` and no `--epic` of a spec that already clarifies an open epic — import again with the `--epic <id>` the refusal names.
- `spec_required` — No spec was found for the plan. For an existing epic, link the spec to the epic with `clarifies` and retry. For a new epic, run `npx -y conport@^0.23.0 plan import <file> -p <project> [--team-id <team>] --spec doc-N --milestone <id>` with the original project and team.
- `milestone_required`: an import that would create a new epic without `--milestone` — ask the person which milestone the epic goes to and import again with `--milestone <id>`.

With both missing, `spec_required` comes first. The CLI's retry uses its exact
version and the original arguments, including a supplied milestone. Omit
the team option when absent and the brackets in all cases.

**Historical plans.** These commands report first. Add `--apply` only after
checking the report. An ordinary document upload can store a plan without
starting an epic.

- `npx -y conport@^0.23.0 superpowers migrate` moves anchored plans of closed
  epics and leaves open ones in place. Keep all existing outgoing
  `derived_from` links to verified specs. If none exist, check the design
  anchor at the `**Spec:**` or `**Спека:**` path and the plan's own
  `conport-spec` even if the design file is gone. Resolve conflicts with the
  epic's specs. Only without a valid candidate use the sole distinct spec
  that clarifies the epic. With zero or several, migrate without guessing.
  Both reports flag “план без спеки” by file or number with the known epic
  and reason when no spec link results. Reconcile old specs after plans,
  checking anchors and handling differences by amendment or manual review.
  A spec alone needs no plan.
- `npx -y conport@^0.23.0 superpowers relink` converts `Plan: [[doc-M]]`
  into a plan-to-task `clarifies` even without `Spec:`. Only `· Task K` adds
  `Task K` to a new link. Preserve an existing description. A consistent
  pair adds `plan -derived_from-> spec`. Remove converted lines on apply,
  leave ambiguous ones with reasons in `kept`. In preview and on apply,
  `plansWithoutSpec` lists “план без спеки” once per remaining plan after
  all tasks and existing links are considered. A later pair counts, a link
  to `other` does not. The field is `[]` when all plans have specs.

**Confirming replacements.** If the file differs from an existing document
and its sidecar cannot prove the base in that project, preview reports
`diverged`. Compare the file with the raw document in the project named
in the report. For each replacement you verify, pass the matching
`--expected_hash doc-N=<hash>` on both preview and apply. Repeat the flag
for multiple documents in that same project.

```
npx -y conport@^0.23.0 superpowers migrate --expected_hash doc-PLAN=<plan_hash> --expected_hash doc-SPEC=<spec_hash>
npx -y conport@^0.23.0 superpowers migrate --apply --expected_hash doc-PLAN=<plan_hash> --expected_hash doc-SPEC=<spec_hash>
```

Only apply after checking the new preview. A pair cannot override a spec
that still needs manual reconciliation. Without proof the file stays
`diverged`. On a conflict keep the failed file and its related specs for
fresh comparison. Never use a later hash to force the old replacement.

**Two files for one closed epic.** Merge manually before running
`superpowers migrate` again. Never use `plan import` to merge history.

1. Fold additions into the first file if present. If it already moved to
   `doc-M`, combine its stored body with the additions in the remaining
   file. For one epic without specs, run `npx -y conport@^0.23.0 plan pull doc-M`
   and use only the body above `<!-- conport-pull-tail -->`. With multiple specs go straight
   to `get_document(project=<project>, document_id=M, raw=true)`. Preserve
   every spec link to the epic.
2. Keep the same `conport-epic` or verify a single common parent of all
   `conport-task` markers. Keep existing section numbers. Merge additions
   for a task in its section under one marker. If different tasks occupy
   the same number, stop before `--apply`. Preserve the files and links
   until a person resolves the numbering. Never drop a marker to bypass it.
3. Check every previous task link against the merged markers. Require each
   marker and section number exactly once. Leave just one merged input and
   check the preview for that epic and `updated` on the same document if
   already moved. For a replacement use the verified pairs on preview
   and apply as in *Confirming replacements* above.
   Successful migration removes the migrated file.

**Refusals:** the hierarchy invariants come back as structured errors:
`parent_not_epic` (with `suggestions` naming the promote / attach call to make
next), `epic_with_parent`, `epic_does_not_carry_time_fields`,
`milestone_on_non_epic`, `milestone_not_found`; `status: "REVIEW"` on create
comes back as `review_from_in_progress_only`. An `assignee` that names no
active member of the project's team comes back as `assignee_not_member` (see
`update_task`).

An ordinary write that exceeds the server ceiling is refused as
`epic_growth_ceiling` (REST HTTP 409 under `detail`, structured MCP result).
The body has `message`, `context` (epic id, counters, `tails_epic`,
`tails_epic_title`, `next_milestone`) and ordered `suggestions` with `action`
and `call`. Follow `file_in_tails_epic`, preceded by `create_tails_epic` when
needed (`priority=1`). The next open milestone must itself be a release;
otherwise `next_milestone` is null and `ask_user_milestone` follows filing,
whether an existing unassigned tails epic was found or a new one was created.
The call preserves a requested Bug-to-task conversion or reopening
status. Creation, reparenting, conversion and reopening use the same atomic
check; no refused write changes the task. See [Roadmap](roadmap.md) for the
counting rules and scope.

| Tool | Required params | Notes |
|---|---|---|
| `add_task` | `title` | `status` (never REVIEW on create), `priority` (1=critical … 5=idle, default 3), `parent_task_id`, `kind` (task\|bug\|epic), `estimated_seconds`, `routine_eligible`, `milestone_id` (epics only), `assignee` — the handle, email or `"me"` of a member of the project's team. `status=IN_PROGRESS` without `assignee` is a take by the creator; with one, an assignment. `root` — the name of a root of the project, the repository the task changes (`root_not_found` otherwise); an epic carries none (`root_on_epic`) |

### update_task

Update a task. Closing it (`status: "DONE"` / `"CANCELLED"`) always carries a
`resolution`.

```
mcp__conport__update_task({
  project: <project>,
  task_id: 5,
  status: "DONE",
  resolution: "Auth shipped behind a feature flag"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| title | string | no | New title |
| description | string | no | New description |
| status | string | no | New status: TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED. On an epic, `DONE` requires every child to be closed first (`epic_not_ready`) and `REVIEW` is refused; `CANCELLED` is allowed in any state. The review cycle gates REVIEW, DONE and the way back to IN_PROGRESS — see *Review cycle* below |
| priority | integer | no | New priority 1-5 (1=critical, 5=idle) |
| parent_task_id | integer | no | Re-parent the task. Positive per-project task id attaches under that parent (must be `kind='epic'`), `0` detaches to root level, omit to leave unchanged. A parent from another project is rejected as not-found, and so is any move that would attach the task under one of its own descendants (cycle) |
| resolution | string | no | Verdict recorded on close — applied only when `status` moves to DONE or CANCELLED, ignored otherwise. Upserted as a `## Resolution` section of the description (the original body is preserved) and logged as a linked progress entry. Required on REVIEW → DONE (`done_needs_resolution`) |
| kind | string | no | Convert `task` ↔ `bug`, promote either leaf kind → `epic` (the leaf must be root — combine with `parent_task_id: 0` to detach and promote in one call), or demote `epic` → `task` / `bug` (the epic must have no children) |
| estimated_seconds | integer | no | Estimated effort in seconds. Epic rows reject it (`epic_does_not_carry_time_fields`) |
| snooze_until | string | no | ISO 8601 timestamp — hide the task from default listings until then (status unchanged, it wakes on its own when the time passes). A timestamp without a timezone is read as UTC. Empty string clears the snooze, omit to leave unchanged |
| routine_eligible | boolean | no | Autonomous-cycle opt-in marker (see `add_task`). Pass `true`/`false` to set, omit to leave unchanged |
| milestone_id | integer | no | Attach this epic to a roadmap milestone. Positive id attaches, `0` detaches, omit to leave unchanged. Epics only (`milestone_on_non_epic`); unknown milestone → `milestone_not_found`; an epic must be detached before it can be demoted to a task (`epic_has_milestone`) |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the project's team; `"none"` removes the assignee; omit to leave it. `null` is refused. Changing the assignee of a task another person leads needs `take_over` |
| take_over | boolean | no | Take a task another person leads — with `assignee`, or with `status: "IN_PROGRESS"` to take it yourself in one call. Pass `true` only on your person's word, never on your own (default: false) |

**Taking a task.** `status: "IN_PROGRESS"` — from any status, or repeated on a
task already in IN_PROGRESS — is a take: a free task gets you as its assignee,
your own passes unchanged, and a task another person leads is refused with
`task_assigned_to_other` unless `take_over` is `true`. Edits that are not a
take (title, description, priority, epic, milestone, BLOCKED, CANCELLED,
closing after `approve`) pass on anyone's task.

**Returns:** a slim echo — `id`, `tags`, `summary`, `resolution_applied` (true
when the close upserted the `## Resolution` section) and, for post-write
verification, the applied `status`, `review_round`, `kind`, `estimated_seconds`,
`routine_eligible`, `snooze_until`, `milestone_id` and, in a shared team,
`assignee` (`{handle, email, former_member}` or `null`). A change of the
assignee ends the `summary` with `— assigned to <handle>` or
`— taken over from <handle>`. Plus the rollups that save
a follow-up read: `parent_epic_ready_to_close` (`id` + `title` of the parent
epic when this close left it with no open children — close it next; `null`
otherwise), `started_at` / `completed_at` (stamped on the first entry into
IN_PROGRESS and on DONE), `claim_expires_at` (the IN_PROGRESS lease — renewed
on every touch while the task is IN_PROGRESS, cleared when it leaves that
status — a task in REVIEW holds no lease and is never returned to TODO by it) and `estimate_drift` (`estimated_seconds`, `actual_seconds`, `ratio`),
present only when a task that carried an estimate actually transitions to DONE.
A write that moves the parent epic's tail — a status change, re-parent or kind
change —
also returns `epic_progress` (same shape as under `add_task`, without
`grew_after_start`); an edit that leaves the tail alone (title, description,
priority, …) carries none. On a detach (`parent_task_id: 0`) the rollup
describes the epic the task **left** — that is the tail that just changed. A
move between epics (A → B) echoes only the **new** parent B, so when you need
A's tail after the move, read it with `list_tasks(parent_task_id=A)`.

**Refusals:** closing an epic (`status: "DONE"`) while any of its children is
still open comes back as a structured `epic_not_ready` with
`context.open_children` (`id`, `title`, `status`) naming exactly what to close
first — a snoozed child counts as open, a snooze hides a task, it does not
close it. `CANCELLED` is never gated: dropping the work is an explicit act.
The hierarchy invariants come back the same way: `parent_not_epic` (with
`suggestions`), `epic_with_parent`, `task_has_parent`, `epic_has_children`,
`milestone_on_non_epic`, `milestone_not_found`, `epic_has_milestone`. The
`epic_growth_ceiling` refusal and its ordered `suggestions` are described
under `add_task`.

The assignee refusals carry `error`, `message` and `context`; nothing is
written:

| Refusal | Raised when | Next call |
|---|---|---|
| `task_assigned_to_other` (409 over REST) | A take, or an assignee change, of a task another person leads, without `take_over`; `context`: `task_id`, `assignee` (`{handle, email, former_member}`) | Pick another task, or ask your person; repeat with `take_over: true` only on their word |
| `assignee_not_member` (422 over REST) | `assignee` names no active member of the project's team — an unknown handle, a user of another team and a former member answer alike; `context.assignee` is the value as sent | `list_team_members`, then name one of its members |

**Review cycle.** A task whose work is checked goes IN_PROGRESS → REVIEW →
DONE, or back from REVIEW to IN_PROGRESS for another round; every step is
gated by the task's journal (`add_task_journal_entry`). Writing the status the
task already has is not a transition and is never refused by the cycle (a
repeat of IN_PROGRESS is still a take, above). The refusals carry
`error`, a `message` with one action and `context` (`task_id`, `status`,
`review_round`, and the last verdict for `done_needs_approval` and
`return_needs_review`); a refused write changes nothing:

| Refusal | Raised when | Next call |
|---|---|---|
| `review_from_in_progress_only` | REVIEW from any status but IN_PROGRESS | From TODO or BLOCKED: the `report` entry, which starts the task and moves it to REVIEW; otherwise `update_task` → IN_PROGRESS first |
| `review_on_epic` | REVIEW on an epic, or `kind: "epic"` on a task in REVIEW | Review the children instead |
| `review_needs_report` | IN_PROGRESS → REVIEW with no `report` or `fix` in the current round | `add_task_journal_entry` with `kind: "report"` or `"fix"` |
| `done_needs_review` | DONE from a status other than REVIEW on a task with a `report`, `fix` or `review` entry, a closed epic with one demoted to a task, or a childless epic with one closed | The action in `message`: IN_PROGRESS → REVIEW; from TODO, BLOCKED or CANCELLED → IN_PROGRESS, then REVIEW; demote an epic together with `status: "IN_PROGRESS"`, or give a childless epic child tasks |
| `done_needs_approval` | REVIEW → DONE when the last `review` of the round is not `approve`, or a `report` or `fix` was written after it | A reviewer's `review` with `verdict: "approve"` |
| `done_needs_resolution` | REVIEW → DONE without `resolution` | Repeat with `resolution` |
| `return_needs_review` | REVIEW → IN_PROGRESS when the last `review` of the round is not `changes_requested`, or a `report` or `fix` was written after it | A reviewer's `review` with `verdict: "changes_requested"` |
| `review_exit_not_allowed` | REVIEW → TODO, BLOCKED or PARKED | Finish the review, or CANCELLED with `resolution` |

REVIEW → IN_PROGRESS raises `review_round` by one, and so does reopening a
DONE or CANCELLED task, so the reports and verdicts of an earlier round never
count again. A task without any `report`, `fix` or `review` entry (a `brief`
alone included) still goes IN_PROGRESS → DONE directly.

| Tool | Required params | Notes |
|---|---|---|
| `update_task` | `task_id` | Pass `resolution` on `status=DONE`/`CANCELLED` (appends `## Resolution`, auto-logs progress). `status=REVIEW` hands finished work to a reviewer; REVIEW, DONE after a review and the way back to IN_PROGRESS are gated by the task journal (see the task hierarchy page). The echo carries `review_round`. `parent_task_id`/`kind` (task\|bug\|epic) for reparent/promote/demote or task ↔ bug conversion; `estimated_seconds`, `routine_eligible`, `snooze_until` (empty string clears); `milestone_id` attaches an epic to a milestone (`0` detaches). `assignee` — a handle, email or `"me"` of a member of the project's team; `"none"` removes the assignee; omit it to leave it (`null` is refused). `take_over=true` takes a task another person leads — pass it only on your person's word. `status=IN_PROGRESS` is a take: someone else's task is refused with `task_assigned_to_other` unless `take_over=true`; an `assignee` who is not an active member of the project's team is refused with `assignee_not_member` (see the task hierarchy page). The summary names a change of the assignee. `root` as in `add_task`; `"none"` removes it, `null` is refused; a task with a root made an epic is refused `root_on_epic` unless the same call passes `root="none"` |

See [task hierarchy](https://conport.app/docs/projects/task-hierarchy.md) for review and assignment rules.

See **Review cycle** in this section for status changes and the assignee refusal table for the conditions on taking a task.

### list_tasks

List tasks with filters. Defaults to active tasks (TODO + IN_PROGRESS + REVIEW).
Pass `status: "ALL"` for all statuses, or a comma-separated list.

```
mcp__conport__list_tasks({
  project: <project>,
  status: "IN_PROGRESS"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| status | string | no | Filter by status. Comma-separated or "ALL" (default: "TODO,IN_PROGRESS,REVIEW") |
| priority | integer | no | Filter by priority 1-5 (1=critical, 5=idle) |
| parent_task_id | integer | no | Filter by parent per-project ID (0 = root tasks only) |
| kind | string | no | Filter by kind: `task`, `bug` or `epic`. Omit to include all three |
| ready | boolean | no | Only tasks with no open blocking dependency — a `blocks`/`requires` dependency on a task in TODO/IN_PROGRESS/BLOCKED/REVIEW excludes it; `suggests` and DONE/CANCELLED targets never block (default: false) |
| include_snoozed | boolean | no | Include tasks snoozed into the future (`snooze_until` > now). Default false — snoozed tasks stay hidden from the list and the count until their snooze elapses |
| routine_eligible | boolean | no | Filter by the autonomous-cycle opt-in marker: `true` — only marked tasks, `false` — only unmarked. Omit for no filter |
| assignee | string | no | Filter by assignee: `"me"`, `"none"` (free tasks), or a member's handle or email. A value that names no active member of the project's team is refused `assignee_not_member`. Omit for no filter |
| order | string | no | `created_at` (default, newest first) or `priority` — rank by effective priority (the smallest of the task's own priority and the priorities of its active TODO/IN_PROGRESS/REVIEW direct children; ties broken by newest first). With `parent_task_id` of an epic, an open Bug goes first among the children of its epic; among roots a Bug has no precedence. With `priority` each task carries `effective_priority` |
| limit | integer | no | Max results (default: 50) |
| offset | integer | no | Pagination offset — page deeper than the first `limit` tasks (default: 0) |
| include_description | boolean | no | Include task descriptions (default: false) |

**Returns:** `tasks` (`id`, `title`, `status`, `priority`, `parent_task_id`,
`kind`, `estimated_seconds`, `actual_seconds`, `started_at`, `completed_at`,
`snooze_until`, `claim_expires_at`, `routine_eligible`, `milestone_id`,
timestamps, and in a shared team `assignee` (`{handle, email, former_member}`
or `null`) — plus `effective_priority` with
`order: "priority"`), `total` and a
one-line `summary`. Epic rows carry the time sums of their children.

| Tool | Required params | Notes |
|---|---|---|
| `list_tasks` | — | Defaults to TODO+IN_PROGRESS+REVIEW; `status="ALL"` or comma list; `parent_task_id` (0 = roots), `kind` (task\|bug\|epic), `ready`, `include_snoozed`, `routine_eligible`, `order` (created_at\|priority), `assignee` (`me`, `none`, a handle or an email), `root` (a name: the tasks of that root; `none`: the tasks without a root; with `ready=true`, the tasks of that root and those without one). In a shared team each row carries `assignee`; each row carries `root` — the name of its root, or `null` (always `null` in a project without roots) |

### get_task

Task details with dependencies and subtasks

```
mcp__conport__get_task({
  project: <project>,
  task_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |

**Returns:** the full task row (description always included, with
`review_round`) plus `dependencies`, `dependents`, `subtasks_count` and
`journal` — the summary of the task's journal: `counts` per kind (`brief`,
`report`, `review`, `fix`), `last_verdict` and `last_verdict_round` — the
round of that verdict (both `null` before the first review and while a
`report` or `fix` of that round written after it waits for a new review; a round below
`review_round` means the verdict belongs to an earlier round). The entries themselves come
from `list_task_journal`. An epic reports the `estimated_seconds` /
`actual_seconds` summed across its children and `epic_progress` (the rollup
and growth fields described under `add_task`, without `grew_after_start`).
In a shared team the row carries `assignee` (`{handle, email, former_member}`
or `null`); `former_member: true` names a closed task's assignee who left the
team. No task answer carries the history of assignments: it is recorded and
goes only into the project export (`assignment_history` of each task).

`get_task` on an epic and child write echoes include `epic_progress`:
`open_children`, `total_children`, `closable`, `plan_tasks`,
`ordinary_added`, `bugs`, `growth_ceiling`, `plan_started` and
`plan_document`. The ceiling is null outside
release epics with plans started after rollout (release tails are exempt).
`plan_started` is `true` once the epic's plan has started; `plan_document` is
`true` when a document of type `plan` clarifies the epic.
Bugs are excluded from plan and growth counts; `bugs` excludes CANCELLED.
`grew_after_start` appears only in a write response, and only as `true` when
that write grew the epic after its start; it is not a standing read field.

| Tool | Required params | Notes |
|---|---|---|
| `get_task` | `task_id` | Details with deps + subtasks, `review_round` and the `journal` summary (`counts` per kind, `last_verdict`, `last_verdict_round`). In a shared team `assignee`: `{handle, email, former_member}` or `null` — only the current one; the assignment history is in the project export alone |

### add_task_dep

Add a dependency between two tasks

```
mcp__conport__add_task_dep({
  project: <project>,
  task_id: 5,
  depends_on_task_id: 3,
  dependency_type: "blocks"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project ID of the dependent task |
| depends_on_task_id | integer | yes | Per-project ID of the task it depends on |
| dependency_type | string | no | blocks \| requires \| suggests (default: blocks) |

**Returns:** `task_id`, `depends_on_task_id`, `dependency_type`, `created_at`
and the target's `depends_on_title` / `depends_on_status`. A self-dependency, a
duplicate edge or an unknown task on either side is an error.

| Tool | Required params | Notes |
|---|---|---|
| `add_task_dep` | `task_id`, `depends_on_task_id` | `dependency_type`: blocks \| requires \| suggests |

### delete_task

Delete a task (also removes its dependencies)

```
mcp__conport__delete_task({
  project: <project>,
  task_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |

**Returns:** a `message` confirming the deletion plus `deleted: true` and the
`id` that was removed; deleting a child of an epic also returns `epic_progress`
— the shrunk epic's rollup (same shape as under `add_task`, without
`grew_after_start`), so a delete that empties a tail says so on the spot.
Dependencies and links of the task are removed with it; an unknown
task is an error.

| Tool | Required params | Notes |
|---|---|---|
| `delete_task` | `task_id` | Also removes its dependencies |

### add_linked_task

Create a task in **another** project of the same team without switching
context, and record the backref in the current project. The current project
is `project`, as everywhere, and the target is `target_project`. The team is
the one of the source project: a linked task never crosses a team boundary.

```
mcp__conport__add_linked_task({
  project: <project>,
  target_project: "other-project",
  title: "Expose the new endpoint in the SDK",
  priority: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Handle or name of the project you are working in — the "from" side of the link |
| target_project | string | yes | The project the task is created in: its handle, its short name, or `team/project` (`k7m2qx9d/other-project`) naming the team of the source project. Anything outside that team is not found |
| title | string | yes | Task title (max 200 chars) |
| description | string | no | Task description (max 2000 chars) |
| priority | integer | no | 1-5 (1=critical, 5=idle, default: 3) |
| status | string | no | TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED (default: TODO). A new task is never created in REVIEW (`review_from_in_progress_only`): a task enters REVIEW from IN_PROGRESS |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the team; `"none"` or omitted leaves the task free; `null` is refused. As under `add_task`: with `status: "IN_PROGRESS"` and no `assignee` the task is taken by you; a value that names no member is refused `assignee_not_member` |

**Returns:** `target_task` (the created task, full body — this one is not
slimmed), `source_progress` (the log entry written in the source project)
and `summary`. The link between them is named by these two ends; it has no
number of its own in the answer.

**Errors:** passing the same project on both sides fails with 400 — use
`add_task` for a task in the project you are already in. A `team/` prefix of a
team you are not a member of fails with `team_not_found` (404), whether that
team exists or not; a prefix of another team of yours fails with
`cross_team_link_not_supported` (422). A malformed target fails with
`invalid_project_name` (422): rewrite it as `<team ID>/<project>`
(`k7m2qx9d/other-project`), `pers/<project>`, or a name without `/`.

| Tool | Required params | Notes |
|---|---|---|
| `add_linked_task` | `project`, `target_project`, `title` | A task in another project of the same team, no context switch. `project` is the source; the target is addressed by handle or name. The backref is logged as progress in the source project. `assignee` as in `add_task`, a member of the team; `status=IN_PROGRESS` without it is a take by the creator |

### list_team_members

The active members of the project's team: who a task's `assignee` can name.
The action an `assignee_not_member` refusal prescribes, so it is in the
`core` profile.

```
mcp__conport__list_team_members({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `project` (its handle), `members` in order of joining — each
`{handle, email, former_member, role, me}`: `handle` is the member's permanent
`us…` address, `role` is `admin` or `member`, `me` marks you, `former_member`
is always `false` (only active members are listed) — and `summary`. Pass a
member's `handle` or `email` (or `"me"`) as `assignee`. When you tell your
person who a member is, name them by `email`, else by `handle`. A Private Team
has one member, its owner.

| Tool | Required params | Notes |
|---|---|---|
| `list_team_members` | — | The active members of the project's team in order of joining, each `{handle, email, former_member, role, me}` (`me` marks you): who `assignee` can name. The action an `assignee_not_member` refusal prescribes; in the `core` profile. A Private Team has one member, its owner |

### add_task_journal_entry

Add an entry to a task's journal — the history of its review cycle: the
assignments, the reports, the verdicts and the reports on fixes, by round. The
journal only grows: an entry is never edited or deleted. The entry also moves
the task's status the way the review cycle needs, so no `update_task` call
goes before or after it (table below).

```
mcp__conport__add_task_journal_entry({
  project: <project>,
  task_id: <task_id>,
  kind: "report",
  body: "Implemented the endpoint; tests: 12 passed."
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID (a task, never an epic) |
| kind | string | yes | `brief` \| `report` \| `review` \| `fix` — which one fits depends on the task's status (table below) |
| body | string | yes | The text, Markdown, up to 200000 chars |
| author | string | no | Who writes the entry: a role or an agent name, 1-100 chars. Default: the role of the kind — `orchestrator` for a brief, `implementer` for a report or a fix, `reviewer` for a review |
| verdict | string | no | `approve` \| `changes_requested` — required on `review`, refused on every other kind |

| `kind` | Task status | What it is | How it moves the task |
|---|---|---|---|
| `brief` | TODO, IN_PROGRESS, BLOCKED, REVIEW | The assignment: for the executor, or in REVIEW for the reviewer | No move |
| `report` | IN_PROGRESS (TODO and BLOCKED are started first), REVIEW | The executor's report — the first round by convention; in REVIEW, the addendum of a branch moved before the review | A TODO or BLOCKED task is moved to IN_PROGRESS before the entry; after it the task goes to REVIEW; in REVIEW no move |
| `fix` | IN_PROGRESS, REVIEW | The report on the fixes — the second round and later by convention; in REVIEW, the addendum of the Minor findings of an `approve` | To REVIEW; in REVIEW no move |
| `review` | REVIEW | The reviewer's verdict | `changes_requested`: back to IN_PROGRESS, the next round; `approve`: no move — close the task with `update_task` (DONE with a `resolution`) |

The server stamps the entry with the task's current `review_round`, its own
`id` and `created_at`; a round is never passed. The implementer and the
reviewer sign with different names: a `review` signed like a `report` or `fix`
of the same round is refused (`reviewer_is_author`) — the default authors never
are.

A `report` or `fix` on a task in REVIEW is the implementer's addendum: the task
stays in REVIEW in the same round and waits for a new `review` — a review
written before the addendum opens neither DONE (`done_needs_approval`) nor a
return (`return_needs_review`). An addendum signed `reviewer`,
`reviewer:<agent>` or like a `review` of the round is refused
(`addendum_by_reviewer`); the implementer writes it under its own name.

**Returns:** a slim echo — `id`, `task_id`, `kind`, `round`, `verdict` and
`summary`, plus `status` (the status the task is in now) when the entry moved
it. When the entry is written but the move after it is refused, the answer
carries the refusal under `move_refused`, and the task keeps its status.

**Refusals** (a dict with `error`, `message`, `context`; nothing is written):
`journal_on_epic` (write on the child task instead), `journal_task_closed`
(the task is DONE or CANCELLED — reopen the task, then write the entry),
`journal_kind_not_allowed` (`context` carries `kind`, `status` and the kinds
that fit), `invalid_verdict` (`verdict` missing on `review` or present on
another kind; 422 over REST), `reviewer_is_author`, `addendum_by_reviewer`, a refusal of the move
before a report (the transition's own code — a `report` that starts a TODO or
BLOCKED task is a take, so on a task another person leads it is
`task_assigned_to_other`, see `update_task`) and `not_found`
(`context.task_id` — the task is not in the project, a task of another team
included; check the id with `list_tasks`).

| Tool | Required params | Notes |
|---|---|---|
| `add_task_journal_entry` | `task_id`, `kind`, `body` | One entry of the task's review cycle: `brief`, `report`, `review` (with `verdict`: approve \| changes_requested) or `fix`. The entry moves the task's status, so no `update_task` goes around it: a `report` takes the task to REVIEW (a TODO or BLOCKED task is started first — a take, refused with `task_assigned_to_other` and nothing written when another person leads the task), a `fix` back to REVIEW, `changes_requested` back to IN_PROGRESS for the next round; a `brief` and an approval move nothing. The answer carries `status` when the task moved. The server stamps the round; entries are never edited or deleted. `author` names who wrote the entry, by default the role of the kind (`orchestrator`, `implementer`, `reviewer`): a `review` signed like a `report` or `fix` of the same round is refused with `reviewer_is_author`. A DONE or CANCELLED task refuses every entry with `journal_task_closed`: reopen it first |

Use the **Task status** column of the `kind` table in this section to choose an entry.

### list_task_journal

The journal of one task, oldest entry first. Texts are left out unless asked
for, so a long history stays cheap to scan.

```
mcp__conport__list_task_journal({
  project: <project>,
  task_id: <task_id>,
  round: 2,
  include_body: true
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| round | integer | no | Only the entries of this review round |
| include_body | boolean | no | Include each entry's text (default: false). One answer holds at most 200000 characters of text: the page stops before the entry that would pass it |
| limit | integer | no | Max entries (default: 50, at most 200) |
| offset | integer | no | Pagination offset (default: 0) |

**Returns:** `entries` — `id`, `task_id`, `kind`, `round`, `verdict`,
`author`, `created_at` and `body_length`, plus `body` with
`include_body: true` — and `total`, plus `next_offset` whenever entries remain
after the page: call again with `offset: next_offset` to read the journal in
full.

**Refusals:** `not_found` (`context.task_id`) when the task is not in the
project.

| Tool | Required params | Notes |
|---|---|---|
| `list_task_journal` | `task_id` | Oldest first; `round` filters one round, `include_body` adds the texts (default false; one answer holds at most 200 000 characters of text), `limit` (≤ 200), `offset`; `next_offset` is where the next page starts while entries remain |

### get_task_journal_entry

One journal entry with its text: the entry `entry_id`, or the latest entry of
a `kind` — the brief an agent is handed, the report or the review to answer.

```
mcp__conport__get_task_journal_entry({
  project: <project>,
  task_id: <task_id>,
  kind: "brief"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| entry_id | integer | one of the two | Per-project ID of the journal entry |
| kind | string | one of the two | `brief` \| `report` \| `review` \| `fix` — the latest entry of this kind |

**Returns:** the entry — `id`, `task_id`, `kind`, `round`, `verdict`,
`author`, `body`, `created_at`.

**Refusals:** `validation_error` when neither or both of `entry_id` and `kind`
are passed; `not_found` — for a task not in the project (`context.task_id`),
for an entry that is not in this task's journal (`context.task_id`,
`context.entry_id`) and for a task with no entry of that kind yet
(`context.task_id`, `context.kind`); `list_task_journal` shows the entries.

| Tool | Required params | Notes |
|---|---|---|
| `get_task_journal_entry` | `task_id`, and `entry_id` or `kind` | One entry with its text: the entry `entry_id`, or the latest entry of a `kind` (the brief to work from, the report to review) |

---

## Milestones (roadmap)

A milestone is an ordered per-project group of epics. Epics attach through
`add_task` / `update_task` with `milestone_id` — there is no separate attach
tool. The **current** milestone is the OPEN one with the smallest `sequence`.

Epics attach through `add_task`/`update_task` `milestone_id` — see the
**roadmap** page for the model, the init/`get_agenda` sections and the
discipline.

See the [roadmap](https://conport.app/docs/projects/roadmap.md) for milestone selection.

### add_milestone

Create a milestone. Omit `sequence` to append after the last one.

```
mcp__conport__add_milestone({
  project: <project>,
  title: "MVP stabilisation",
  is_release: true
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| title | string | yes | Milestone title |
| description | string | no | What this milestone delivers |
| sequence | integer | no | Position on the roadmap. Omitted = append after the last milestone; an explicit value inserts at that position and shifts the milestones at or after it one down. Clamped to the existing range (1 … last+1) |
| is_release | boolean | no | Mark it as a release point — its closing resolution should confirm the actual release (default: false) |

**Returns (slim):** `id`, `summary`, `sequence`, `is_release`, `status`. `title`
is deliberately not echoed — `sequence` / `is_release` are the post-write
verification channel.

| Tool | Required params | Notes |
|---|---|---|
| `add_milestone` | `title` | `description`, `sequence` (omit to append; clamped into the dense range), `is_release`. Slim echo: `sequence`, `is_release`, `status` — not `title`. |

### update_milestone

Edit fields, move the milestone (`sequence`) or close it (`status` + `resolution`).

For automatic closure refresh `get_agenda` after the last epic closes.
Only on a fresh `roadmap.current.close_action` for an ordinary milestone use
`update_milestone(project, milestone_id, status="DONE", resolution=summary, as_model_lead=true)`.
The server rechecks the lead, current milestone and readiness together.
On `milestone_action_stale` reread the roadmap. Never retry a refusal
manually. Releases require a separate manual decision, as in the example.

```
mcp__conport__update_milestone({
  project: <project>,
  milestone_id: 2,
  status: "DONE",
  resolution: "v1.3 released"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| milestone_id | integer | yes | Per-project milestone ID |
| title | string | no | New title |
| description | string | no | New description |
| sequence | integer | no | Move to this position; the milestones it jumps over shift one place the other way. Clamped to the existing roadmap range |
| is_release | boolean | no | Set / clear the release marker |
| status | string | no | OPEN \| DONE \| CANCELLED. DONE requires every epic of the milestone to be closed; CANCELLED is allowed in any state |
| resolution | string | no | Required when closing — what was delivered (DONE) or why it was dropped (CANCELLED). The close also logs a progress entry carrying it |
| as_model_lead | boolean | no | Defaults to false. With true send only DONE and a nonblank resolution besides the address. Releases are excluded. |

**Returns (slim):** `id`, `summary`, `sequence`, `is_release`, `status` — same
post-write verification channel as `add_milestone`.

**Refusals:** `milestone_not_ready` when DONE is asked for while epics are still
open — `context.open_epics` lists what to close first (an empty milestone with
no epics attached is refused too). A release milestone held back by earlier
open milestones is refused with the same code: `context.open_milestones`
(`id`, `title`, `sequence`) lists them, and the `message` says to close them
first. `validation_error` on an
unknown status or a close without `resolution`. `not_found` for an unknown
milestone.

| Tool | Required params | Notes |
|---|---|---|
| `update_milestone` | `milestone_id` | Fields, `sequence` (move), or close via `status` (DONE \| CANCELLED) + mandatory `resolution`. DONE while epics are open → `milestone_not_ready` with the epics to close first. |

### list_milestones

Roadmap view: milestones by `sequence`, each with its epics.

```
mcp__conport__list_milestones({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| include_closed | boolean | no | Include DONE/CANCELLED milestones (default: false — the roadmap shows what is still ahead) |

**Returns:** `milestones` (each with `id`, `title`, `description`, `sequence`,
`is_release`, `status`, `resolution`, `closed_at`, `ready_to_close`,
`is_current`, `summary`, and `epics` — per epic `task_id`, `title`, `status`,
`open_children`, `total_children`, plus the tail signals `is_tail` (open epic
with at least one closed child and at most 3 open ones) and `closable` (its
zero-open case — close it with a resolution)) and `total`.

| Tool | Required params | Notes |
|---|---|---|
| `list_milestones` | — | Roadmap by `sequence` with per-milestone epics (`open_children`/`total_children` plus the `is_tail` / `closable` signals), `ready_to_close`, `is_current`; `include_closed=true` for history. |

---

[Call format and tool index](command_list.md#call-format)
