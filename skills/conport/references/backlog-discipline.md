# Backlog discipline in full

The rules behind the *BACKLOG DISCIPLINE* section of the conport skill: what
goes into ConPort, when a piece of work gets a task, what a finding becomes,
how an epic is kept from growing without end, and whose task an agent may
take in a team. The roadmap itself — milestones, the release point,
what waits — is the **conport-roadmap** skill.

## What to record

Record what was decided and why: the rationale, the options rejected and the
reason for each, the constraints that shaped the choice, and numbers together
with the method that produced them. Do not record a chronology of actions
("did A, then B, then C"), a retelling of the conversation, or a duplicate of
what is already saved — search before writing.

## A decision with a list of work spawns tasks

When the body of a `sync_decision` holds a list of things to do ("to remove:
…", "to migrate: …", "remaining: …"), each item gets its own task in the same
message — `add_task`, under an epic when there are two or more — and the task
numbers are written into the decision (`update_decision`). Under an epic that
has a plan, each such task is the exception of *A new task in an epic that has
a plan* below. A list in prose is read by no mechanism; a decision is not a
place to store work.

This holds during a design session too. The tasks that implement a spec wait
for its plan; the tasks that remove something or carry out a consequence of an
accepted decision are filed at once.

## A question from the user is not an instruction

A remark in the form of a question ("which X was Y made with?", "is there any
point in Z?") is not an instruction, a decision or a task.

1. Answer it first, and check the answer before giving it.
2. File a task only when the answer showed a defect, and only when what the
   defect concerns is still in use.
3. Record a decision as the user's only for what the user stated
   affirmatively. Your own conclusion in reply to a question is an ordinary
   decision of yours.

An affirmative instruction from the user on the substance of the work is
recorded at once, in the same message and in the user's words: `add_task` or
`sync_decision`.

## Two or more related tasks: an epic first

Planning or filing two or more related tasks starts with `add_task` with
`kind='epic'`; the tasks go under it with `parent_task_id`. Related tasks are
never left loose at the root of the backlog. The exception is work before a
plan: an idea is one task, the approved spec closes it and waits with the tag
`awaiting-plan`, and the import of the plan creates the epic with its tasks —
see the Planning rows *Work that needs a design, before the design*, *The spec
is approved* and *The plan is approved* of the conport skill.

## Findings: a finding is fixed, not filed

A finding from a review, a gap hunt or your own work is checked before
anything is done with it. "Cannot check it" or "only if X" is no reason to skip
it: the check is the diagnosis. A symptom is not a finding; the fix goes to an
established cause.

A finding is fixed, not filed. Where each one goes:

- A task review's finding: a fix round of that task by its implementer, every
  finding at once (a Minor outside the task's diff is dropped). Important and
  Minor go together; nothing is sorted into "later". The Minor findings of an
  `approve` are fixed while the task stays in REVIEW: the implementer writes
  them there as a `fix` entry, and the task waits for a new review.
- A final review's or end gap hunt's finding, one in the code of a closed task
  included: one fix round of the epic's final-review task, one fixer dispatch
  with the whole list, recorded in that task's journal. That task is the last
  section of the plan, *Final review*, and the session that leads the epic
  runs it.
- A gap hunt of the spec: an edit of the spec.
- A merge, a gate red after a merge, a re-submission, a manifest or skill
  edit: done, never filed.
- A finding outside the epic's goal: the tails epic of the release.

A Note is a question: when only the user can answer it, ask the user at once,
and the answer goes into the same fix round. A finding is never kept aside for
the end of the run.

**An epic is not ready while a finding of it is open.** A finding goes to its
fix round as the next action: a list nobody runs is the same list in another
place. A report "after the epic I found N problems" as text, with no work
started, is forbidden — those findings are fix rounds of this epic, and the
epic is not ready while one is open.

**A new task in an epic that has a plan is the exception: only new work the
goal needs that no plan task and no fix round can hold.** Its description
starts with `Why not a fix round:`, and the person approves each one (in Claude
Code the plugin's hook asks for it; elsewhere ask in one line and wait for an
explicit yes). The server still bounds what the epic takes after the plan
(`epic_growth_ceiling`): on that refusal execute the calls in `suggestions`.
How the hook holds it and how the person says yes: *A new task in an epic that
has a plan* below.

**What a Bug is.** File a Bug (`kind='bug'`) only for a confirmed behaviour
defect found outside the fix rounds of an epic that has a plan; new work is
`kind='task'`. That is a defect found outside an epic, in an epic without a
plan, a plan section labelled `kind: bug`, or an approved exception. A finding
inside the epic's goal is never a Bug: it is fixed in its fix round, or in the
spec for a gap hunt of the spec. One outside the goal goes to the tails epic of
the release, where a defect is a Bug. A defect is the work not doing what its
spec, plan or contract says.

## Depth: one level

The re-review after a fix round checks only that round's diff, and what it
finds goes into the next fix round of the same task — nothing from it is filed
or dropped. After the third failed fix round the task is BLOCKED, the finding
stays in its journal, the epic is not ready, and the user is told one action.
Work that waits on someone else (another party's service, a date, a
measurement window) goes to an epic of the waiting milestone; a check after the
deploy goes to the tails epic of the release. This is what keeps the rule from
looping: "the reviewer found nothing" never converges — the stronger the
reviewer, the more it finds.

## A new task in an epic that has a plan

The plan is the make-up of the epic. A new task in it is the exception of
*Findings* above, and the person approves each one.

**What the hook holds.** In Claude Code the plugin's hook stands before
`add_task` and `update_task` of the ConPort MCP server. It holds only an epic
that has a plan: a plan started (`epic_progress.plan_started`) or a plan
document linked to the epic (`epic_progress.plan_document`). An epic without a
plan is a container, and a direct request "add a task to the epic" passes. The
tails epic of the release is not held: it is where a finding outside the goal
goes. It holds `add_task` with a parent epic, and an `update_task` that
attaches a task with no epic to an epic; moving a task between epics is free.

**Its refusals.** Each names one action:

| Refusal | When | The one action |
|---|---|---|
| R1 | The description does not start with `Why not a fix round:` | A finding is a fix round of the task it came from, or of the epic's final-review task (or, in an epic without one, of the task whose code it is in); one outside the goal goes to the tails epic of the release. Only for new work the goal needs: start the description with `Why not a fix round:` and call again. |
| R2 | The prefix is there, the person has not said yes | Ask the person in a plain message, not with a question tool, in one line why this is not a fix round and to reply `allow epic <N> in <project>`; then call again — a refused call needs a new yes. |
| R3 | The call comes from a subagent | Put the task you would file, with its `Why not a fix round:` line, into your answer; the session that dispatched you decides. |
| R4 | ConPort did not say whether the epic has a plan (no answer, an error, an answer without the fields) | Call again in a minute. The cause is a line of `epic-growth-guard.log` in the plugin's data folder. |

**The person's yes.** The person replies with a message that is exactly
`allow epic <N> in <project>` (case and the spaces around it do not matter) —
or `allow epic <N>` when the session has a project. `<project>` is the handle,
the name or `team/project`; R2 prints the form with the handle. The hook
records the yes for that project and that epic; the call it lets through
removes it. One yes is one task, and it is spent before the server answers: a
refused call needs a new yes. The reply is the only way to give it. Only the
person gives it: never write that reply or the consent file yourself, by any
tool — the plugin's command guard refuses a Bash command that names the
consent file.

**The switch.** `CONPORT_EPIC_GROWTH_GUARD=off` in the environment of Claude
Code turns the hook off: it passes every call without asking ConPort. Any other
value, or none, leaves it on. Turning it off removes only the hook: the text of
the rule and the server ceiling stay. It is the person's decision; a refusal
never names it.

**What the hook does not see.** Hosts without this hook (Cursor, Codex, other
agents), `conport api tasks create` with a parent epic run through the shell,
and the switch turned off: there the rule is this text and the server ceiling —
ask the person in one line in the chat and wait for an explicit yes before the
call. `plan import` runs over REST and passes no hook: after the plan has
started it refuses a new section without the marker of its task, so an
approved exception is filed with `add_task` first and its marker then goes
under the section's heading.

## A change to behaviour a spec describes changes the spec

A task that changes behaviour a spec describes — a text the spec quotes, an
interface, the order of steps, a structure — changes the spec in the same task,
with the block tools (`update_block`, `insert_block`), before the task is
closed. Otherwise the spec and the code part ways without anyone noticing.

- Before either block write, select the ULID with `list_blocks` and check
  the target with `get_block`. Match both `document_hash` values and pass
  that hash as `expected_hash`. Rebuild on a fresh read after a conflict.
  For an uncertain result check raw text before continuing. Follow the
  skill's *POST-WRITE VERIFICATION*. A changed claim needs a new spec
  with `supersedes`.
- "The epic is closed" and "the code is the source of truth" are no reasons to
  skip it: a spec stays the description of the system until another spec
  replaces it.
- A task filed from a finding — after its epic is closed too — names in its
  acceptance the section of the spec it changes, or says "does not touch the
  spec".

When the work has no spec, this rule does not apply.

## Epic growth ceiling

Where the ceiling applies, the server takes at most
max(3, floor(0.3 × plan tasks)) ordinary tasks into an epic after its plan,
approved exceptions included; a Bug never counts. A plan of 10 tasks: the
server takes 3 added ordinary tasks and refuses the 4th. A plan of 20 tasks:
the server takes 6 added ordinary tasks and refuses the 7th. The ceiling bounds
the exceptions of *A new task in an epic that has a plan*; it is no allowance
for filing findings, which are fix rounds.

- The ceiling is the server's. Never recount it locally: read
  `epic_progress.plan_tasks`, `ordinary_added`, `bugs` and `growth_ceiling`;
  `null` means no ceiling (the epic is outside its scope). The server summary
  with a ceiling is "ordinary after plan N of C, bugs B", and a report of the
  epic's progress gives the ordinary tasks added and the Bugs as two numbers.
- On `epic_growth_ceiling`, take one action: execute the call in
  `suggestions[].call`, then the rest of the ordered calls in `suggestions`.
  The tails epic is the one named by that refusal — the one tails epic of the
  release described under *The release epic is frozen at the version bump*;
  there is no second tails epic per epic. Do not pick another epic.
  `ask_user_milestone` is present whenever the target tails epic has no
  milestone, whether found or created.

## Epic progress is counted by its children

- The progress of an epic is its open children in ConPort —
  `list_tasks(parent_task_id=<epic>)` or the `epic_progress` a write echoes —
  never the task list of a plan file. A plan does not see the tasks added
  after it.
- Recount after every close and every merge.
- A report to the user carries both numbers: "plan tasks N of M, open children
  of the epic K".

A filed task sends no notification and drops out of the working plan, so a
tail nobody counts feels done while it is not.

## The release epic is frozen at the version bump

Prepare work from a milestone after a release point on a separate branch. Merge it into the main branch only after the version bump of the release before it. If that release has no versioned units, closing its milestone at the release step before pushing the main branch counts as the bump.

Check every earlier release point. Use milestone order in each root before
handoff and again before merging, including after a move. See
[Roadmap discipline](roadmap.md#roadmap-discipline) for the two release orders.

The make-up of a release epic is frozen at the moment the version is bumped.

- **An epic does not bump a version.** It writes its changes into the
  changelog of the unit under `## Unreleased`. The version of every changed
  unit is bumped once, at the release step, after every epic of the release
  milestone has merged: `## Unreleased` becomes the number. That one bump is the freeze.
  Parallel epics of one milestone that each bumped would ship diverging
  numbers.
- Before the freeze the rule of *Findings* above holds. A finding is fixed,
  not filed. The findings of the epic go to their fix rounds and are closed
  before the bump; one outside the epic's goal goes to the tails epic of the
  release, and readiness does not wait for it.
- A finding made after the freeze goes into the tails epic of the release as a
  task — not into the release epic, not into an epic of a later milestone with
  work of its own, not into a report line — except a defect in code that is
  already in this release, which is closed before the push.
- Once every epic of the release milestone has merged, only the Critical and
  Important findings of the final review in this release's code hold the
  bump, and so does a defect in this release's code; anything else found then
  goes to the tails epic of the release.
- Work that can be done right after the push (a live check after the deploy, a
  dry run on an environment) goes to the tails epic of the release too.
- Work that cannot be finished before the push for an outside reason (another
  party's service, a date, a measurement window) is waiting work: it goes to
  an epic of the waiting milestone, with the reason written into the task —
  never into the tails epic.

**The tails epic of the release** is one per release, filed at the first such
finding or work. It is attached to the milestone right after the release — not
to a later release milestone with work of its own, not to the backlog without
a date — and is taken into work first after the push, before any other
milestone. It holds no waiting work, is never held waiting and never closed as
CANCELLED because it waits. Its title is `Tails of release <title of the
release milestone>`, written literally and never translated: look for an epic
with that title before filing one, so two sessions never start two. It is
filed with priority 1. Inspect the next open milestone after the release: if
it is a release, find the oldest open tails epic with the exact title in that
milestone, or create it there; otherwise find or create it without a
milestone, file the work, and ask the user which milestone it goes to.

"An epic closes only with its children closed" applies to the frozen make-up.
Without a freeze, a tail becomes a child, the epic cannot close, there is no
release, the hunt for gaps goes on and finds the next tail — a loop with no
exit.

## Session start: interrupted attempts

At every session start — after a crash, a context reset or a compaction too,
not only on a fresh start — read `reconciliation.stale_tasks` of `init`: your
own and free tasks in IN_PROGRESS (in a Private Team, every task in
IN_PROGRESS). Do not read them from `list_tasks(status="IN_PROGRESS")`: in a
shared team it lists the work of other people too. No `reconciliation` in the
answer means there is nothing to reconcile.

A task of `stale_tasks` with no live executor and no commit since the last
session is an interrupted attempt: tell the user, then either continue it from
what it left behind (its journal, its branch) or return it to TODO. A free
task you continue is taken first with a repeat
`update_task(status='IN_PROGRESS')`: it makes your person its assignee, and the
server answers `task_assigned_to_other` when another session took it in
between. Hanging tasks pile up at ordinary session boundaries, not only after
a crash.

`in_progress_by_others` lists the tasks other people lead in IN_PROGRESS, for
information only. Never touch them: do not continue, return, close or block
them, and never call them interrupted — their own sessions reconcile them.

## Work of a team

In a project of a shared team a task may have an **assignee** — the person
whose agents lead it. Every task answer carries `assignee`:
`{handle, email, former_member}`, or `null` for a free task. Your person is
`init.me` (`{handle, email, former_member, role}`). A task is **your own** when
its assignee is your person, **free** when it has none, and **another's**
otherwise. A Private Team shows no assignee and adds no key: every task there
is yours, and the rules below change nothing in your work.

A person reads a name as the email, else the handle: an `us…` handle tells
nobody who the colleague is. Every report, question and line to your person
names a user that way.

**Take only your own or a free task.** A take is any way into IN_PROGRESS:
`update_task(status='IN_PROGRESS')` from any status (a reopen of a DONE or
CANCELLED task too), a repeat of it on a task already in IN_PROGRESS, a
`report` entry on a TODO or BLOCKED task, and `add_task` or `add_linked_task`
created with `status='IN_PROGRESS'` and no `assignee`. A take of a free task
makes your person its assignee; a take of your own changes nothing. The server
decides under the lock of the task row, so of two sessions that take one task
at the same moment one passes and the other is refused. A return by a
`review` with `changes_requested` is no take: any reviewer writes it.

**Where to take from.** `backlog.mine` (your person's open tasks whatever their
epic: IN_PROGRESS and REVIEW first, then TODO and BLOCKED; up to 10) comes
before `backlog.top`. `backlog.top` and `ready_top` of `get_agenda` leave out
the roots others lead, and an epic another person leads drops out with its
children; a child of such an epic assigned to your person is in
`backlog.mine`. `backlog.total_others` counts the open tasks of others;
`total_todo`, `total_in_progress` and `total_review` stay project-wide.
`reconciliation.stale_tasks`, `review_tasks`, `epic_tails` and, in
`get_agenda`, `stale_in_progress`, `stale_review` and `woken_tasks` hold only
your own and free tasks. `blocked_too_long` keeps every task and names the
assignee of each.

**A task another person leads is not taken.** Unless your person told you to
take it over (`take_over=true`, below), never move it to IN_PROGRESS and never
write its first `report`. The writes the server does not guard pass
without a take, by any member: the title, the description, the priority, the
epic, the milestone, BLOCKED, CANCELLED, a `brief`, a `review`, closing after
an `approve`. That is the exception to the IN_PROGRESS gate: write to another's
task without moving it.

**`task_assigned_to_other`** (HTTP 409 over REST) answers a take or an
assignee change of a task another person leads; nothing is written. Its
`context` carries `task_id` and the `assignee` card. Take another task, or tell
your person `<name> leads task-N` and ask what to do. Pass `take_over=true`
only on your person's word about that task — never on your own initiative: not
because the assignee looks idle, not to unblock your own work. A launch with
`npx -y conport@^0.17.0 prompt … --take-over` is that word, for the task the
launch names.

**Assigning.** `assignee` on `add_task`, `add_linked_task` and `update_task`
takes a handle, an email (any case) or `"me"`; `"none"` removes the assignee.
An omitted field changes nothing; `null` is refused by validation. Any member of
the team assigns, an admin and a member alike. Assigning a task another person
leads, or removing its assignee, needs `take_over=true` on `update_task` — the
same rule as above. `take_over=true` together with `status='IN_PROGRESS'` takes
another's task in one call. A new task created with `status='IN_PROGRESS'` and
an `assignee` is assigned to that person, not taken by you.

**`assignee_not_member`** (HTTP 422 over REST; `context.assignee` is the value
as sent) — the value names no active member of the project's team: an unknown
handle, a user of another team, a former member. Name a member:
`list_team_members(project)` lists them (`handle`, `email`, `former_member`,
`role`, `me`).

**An epic** is led by its assignee. The lead session takes the epic with
`update_task(status='IN_PROGRESS')`; on `task_assigned_to_other` it tells the
person `the epic is led by <name>` and takes nothing over. A child of the epic
assigned to another person is not taken by the lead session: its assignee
leads it in their own session from the epic branch and merges it there. The
epic closes, as always, only when every child is closed.

**Questions of `init`** about a task — an epic near its close, an open child
under a closed parent, a task blocked too long — go to the assignee of that
task first; to anyone when the task is free, its assignee left the team, or
the assignee has not received the question within a week of its detection.

**Reports name the assignee.** A report to your person of open tasks names the
assignee of every task another person leads; your own and free tasks need no
name.

**People change the assignee themselves** in the dashboard (the task list
filters Mine, Free and a member; the task card picks the assignee and asks
`<name> leads this task. Take it over?` before a take over) and with the CLI:
`npx -y conport@^0.17.0 task assign <id> <handle|email|me|none> [--take-over]`
and `npx -y conport@^0.17.0 task list --assignee me|<handle>|none`. In a
project with roots, `npx -y conport@^0.17.0 task list --in-root <root>|none`
lists the tasks of one root (`none`: the tasks without a root).

**Leaving the team.** When a member leaves or is removed, when their account is
deleted, or when the project moves to a team without them, their open tasks
become free. A closed task keeps its assignee, shown with
`former_member: true`.

**History.** Task answers carry only `assignee`. Every change of an assignee is
recorded, and the project export carries the whole history of each task
(`assignment_history`: `cause`, `from`, `to`, `actor`, `at`).

See [The assignee](task-review.md#the-assignee) for the take, reassignment
and assignment history. For the idea and plan rows, see
[Planning](planning.md#planning).

## BACKLOG DISCIPLINE

One line per rule; the full text with the reasons is
`references/backlog-discipline.md` — read it before acting on findings, growing an
epic or reporting an epic's progress.

The full rules are in the sections above on this page.
Use [Planning](planning.md#planning) for the planning rows and
[Review only the submitted work](dispatch.md#review-only-the-submitted-work)
for the limits of a fix round. For interrupted work, see
[Work of a team](#work-of-a-team).

- **Record** the decision and why, the options rejected, numbers with their
  method — never a chronology, a retelling or a duplicate.
- **A decision with a list of work** spawns one task per item in the same
  message, and their numbers go into the decision.
- **A question from the user** is not an instruction, a decision or a task:
  answer it first, checked; file a task only when the answer showed a defect;
  record a decision as the user's only for what the user stated.
- **Two or more related tasks** — an epic first; work before a plan is one
  idea task, and the import of the plan creates the epic (the Planning rows
  above).
- **A finding** is checked first, then fixed. A finding is fixed, not filed.
  A task review's finding: a fix round of that task by its implementer, every
  finding at once (a Minor outside the task's diff is dropped). The Minor
  findings of an `approve` are fixed while the task stays in REVIEW, written
  there as a `fix` entry and reviewed again. A final
  review's or end gap hunt's finding, one in the code of a closed task
  included: one fix round of the epic's final-review task, one fixer dispatch
  with the whole list, recorded in that task's journal. A gap hunt of the spec:
  an edit of the spec. A merge, a gate red after a merge, a re-submission, a
  manifest or skill edit: done, never filed. A finding outside the epic's goal:
  the tails epic of the release. A Note only the user can answer is asked at
  once; the answer goes into the same fix round. A finding goes to its fix
  round as the next action; the epic is not ready while one is open. A report
  "after the epic I found N problems" as text, with no work started, is
  forbidden. A new task in an epic that has a plan is the exception: only new
  work the goal needs that no plan task and no fix round can hold. Its
  description starts with `Why not a fix round:`, and the person approves each
  one (in Claude Code the plugin's hook asks for it; elsewhere ask in one line
  and wait for an explicit yes). The person's yes is the reply
  `allow epic <N> in <project>`; never write it, or the consent file,
  yourself. The server still bounds what the epic takes after the plan
  (`epic_growth_ceiling`): on that refusal execute the calls in `suggestions`.
  File a Bug (`kind='bug'`) only for a confirmed behaviour defect found outside
  the fix rounds of an epic that has a plan; new work is `kind='task'`.
- **Depth is one level:** the re-review after a fix round checks only
  `FIX_BASE..HEAD` from review V to fix W as in *Review only the submitted
  work*. What it finds goes into the next fix round of the same task —
  nothing from it is filed or dropped. After the third failed fix round the
  task is BLOCKED, the finding stays in its journal, the epic is not ready, and
  the user is told one action.
- **The epic growth hook** of the plugin holds a new task in an epic that has a
  plan in Claude Code: it refuses one without `Why not a fix round:`, asks for
  the person's reply, and refuses a subagent, which hands the task to the
  session that dispatched it. `CONPORT_EPIC_GROWTH_GUARD=off` in the
  environment of Claude Code turns it off; that removes only the hook: the
  text of the rule and the server ceiling stay.
- **A change to behaviour a spec describes** changes the spec in the same task,
  by blocks (`update_block`, `insert_block`), before the task is closed — "the
  epic is closed" is no reason to skip it.
- **Epic growth ceiling:** the server takes at most
  max(3, floor(0.3 × plan tasks)) ordinary tasks into an epic after its plan,
  approved exceptions included; a Bug never counts. Never recount it locally:
  read `epic_progress.plan_tasks`, `ordinary_added`, `bugs` and
  `growth_ceiling`; `null` means no ceiling (the epic is outside its scope),
  never a fallback count. With a ceiling, the server summary is "ordinary
  after plan N of C, bugs B". On `epic_growth_ceiling`, take one action:
  execute the call in `suggestions[].call`, using the tails epic the server
  names; follow the ordered calls and do not choose another epic.
  `ask_user_milestone` asks where the target tails epic belongs whenever it has
  no milestone, whether that epic was found or created.
- **Epic progress** is its open children in ConPort, not a plan file's list;
  recount after every close; a report gives both numbers.
- **An epic does not bump a version:** it writes its changes under
  `## Unreleased`; the version is bumped once, at the release step, after
  every epic of the release milestone has merged.
- **A release epic is frozen at the version bump:** a later finding, and work
  that can be done right after the push (a live check after the deploy), go to
  the tails epic of the release — one per release, attached to the milestone
  right after the release, taken first after the push, never holding waiting
  work. Its title is `Tails of release <title of the release milestone>`,
  written literally and never translated: look for an epic with that title
  before filing one. It is filed with priority 1. Inspect the next open
  milestone after the release: if it is a release, find the oldest open tails
  epic with the exact title in that milestone, or create it there; otherwise
  find or create it without a milestone, file the work, and ask the user which
  milestone it goes to. Work that cannot be finished before the push for an
  outside reason (another party's service, a date, a measurement window) goes
  to the waiting milestone. A defect in this release's code is closed before
  the push.
- **At session start** a task of `reconciliation.stale_tasks` (your own and
  free tasks in IN_PROGRESS — not `list_tasks`) with no live executor and no
  commit is an interrupted attempt: tell the user, then continue it from what
  it left — a free one taken by a repeat `status='IN_PROGRESS'` — or return it
  to TODO. `in_progress_by_others` is never touched nor called interrupted
  (`references/backlog-discipline.md` *Work of a team*).

---

For assignment and review transitions, see [Execution](task-review.md#execution).
