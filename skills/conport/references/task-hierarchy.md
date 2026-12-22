# Task Hierarchy (2 Levels, Schema-Enforced)

ConPort tasks form a strict two-level tree:

- `kind='task'` — a leaf node. May have a `parent_task_id` pointing to an epic; it cannot
  have children of its own.
- `kind='bug'` — a leaf fixing a confirmed behaviour defect found outside the
  fix rounds of an epic that has a plan, excluded from the epic growth
  ceiling. A finding inside the epic's goal is fixed in its fix round and
  never becomes a Bug; one outside the goal goes to the tails epic of the
  release, where a defect is a Bug. An open Bug goes first among the children
  of its epic and has no precedence outside it. Like an ordinary task, it may
  have an epic parent.
- `kind='epic'` — a root container. Always `parent_task_id=NULL`; other tasks attach under it.

There is no third level. Attaching a task under a leaf (`task` or `bug`) parent is rejected at
the database level, and the API maps that rejection to a structured `parent_not_epic` payload
offering two recoveries: promote the parent to an epic, or attach to the nearest ancestor epic.

Cross-references stay `task-N` for all three kinds — an epic is a subtype, not a separate namespace.

## TASK HIERARCHY (2 levels, schema-enforced)

The task tree is **two levels** and the database enforces it:

- `kind='task'` — ordinary work (the default), a leaf node. May have `parent_task_id` pointing to an epic. Cannot have children.
- `kind='bug'` — a confirmed behaviour defect found outside the fix rounds of
  an epic that has a plan: outside an epic, in an epic without a plan, a plan
  section labelled `kind: bug`, or an approved exception. A finding inside the
  epic's goal is fixed in its fix round and never becomes a Bug; one outside
  the goal goes to the tails epic of the release, where a defect is a Bug. It
  is a leaf with the same parent rules as an ordinary task, and it cannot have
  children. It
  differs from an ordinary task in two ways only: it never counts toward the
  epic's ordinary-task growth ceiling, and an open Bug goes first among the
  children of its epic and nowhere else.
- `kind='epic'` — root container. Always `parent_task_id=NULL`. Other tasks attach under it.

The three kinds are exactly `task | bug | epic`; a leaf has `kind != 'epic'`.
No third level. Trying to attach a leaf under another leaf is **rejected at the DB level**. The MCP/REST layer maps the rejection to a structured `parent_not_epic` payload with two recovery options.

### Recovery: `parent_not_epic` error

When `add_task(parent_task_id=X)` or `update_task(parent_task_id=X)` returns:

```json
{
  "error": "parent_not_epic",
  "message": "Cannot attach a task under task-X — a task can only have an epic as parent.",
  "context": {
    "intended_parent": {"id": X, "kind": "task", "title": "..."},
    "resolved_epic":   {"id": Y, "kind": "epic", "title": "..."}
  },
  "suggestions": [
    {"action": "promote_parent",  "call": "update_task(task_id=X, kind='epic')"},
    {"action": "attach_to_epic",  "call": "add_task(..., parent_task_id=Y)"}
  ]
}
```

Decide by local context:

- **promote_parent** when X is itself a substantial body of work and the new task is a subtask of it → make X an epic, attach the new task under it.
- **attach_to_epic** when X is just another leaf inside an epic Y → attach the new task to Y as a sibling of X.

If `resolved_epic` is `null`, only `promote_parent` is offered — there's no ancestor epic in the chain.

### Promote / demote rules

- **Promote `task` → `epic`**: task must be root (no parent). Combine `kind='epic'` with `parent_task_id=0` in one `update_task` call to atomically detach + promote.
- **Demote `epic` → `task`**: epic must have no children. Close or reparent subtasks first.

Cross-references stay `task-N` for both kinds — epic is a subtype, not a separate namespace.

---

## From an idea to an epic

A piece of work moves through three stages, and an epic exists only in the last one:

1. **Idea.** An open root task (`kind='task'` or `kind='bug'`, no parent), not snoozed, with no
   spec linked to it. There is no separate kind for an idea: brainstorming decides with the person whether
   it is a small edit, a piece of research or a design.
2. **Spec.** The approved design is uploaded as a `spec` document with the tag
   `awaiting-plan` (`npx -y conport@^0.21.0 documents upload <file> --doc-type spec --tags awaiting-plan`),
   linked to the idea with `link_items(source_type='doc', target_type='task', relationship='clarifies')`.
   Then close the idea task with a resolution naming the spec: the work of the design is done.
   A spec carries no milestone and has no epic yet; it waits with its tag for its plan.
3. **Epic.** A plan is written only right before the work, because a plan that waits goes
   stale. Once the plan is approved, the import of the plan creates the epic:
   `npx -y conport@^0.21.0 plan import <plan> --spec doc-N --milestone <id>` makes the epic in
   that milestone, links the spec and the plan to it with `clarifies`, files the plan's tasks
   as its children and takes the tag `awaiting-plan` off the spec. The epic's description is
   the description of the idea the spec clarifies.

Every import, including an edit after `plan pull`, verifies a `spec` in the
same project before writing. The CLI takes `--spec` first, then the epic's
single linked spec, then `spec_doc_id` from the sidecar. A missing, invalid,
deleted or wrong-type reference cannot confirm a spec. Resolve conflicting
or multiple specs before retrying. Refusal leaves the server and files unchanged.

- **Existing epic.** On `spec_required`, link the spec to the epic with
  `clarifies` and retry with `--epic <id>`. One linked spec is enough.
  If an interrupted import linked only the plan, pass `--epic <id> --spec doc-N`
  to finish that import.
- **New epic.** On `spec_required`, run
  `npx -y conport@^0.21.0 plan import <file> -p <project> [--team-id <team>] --spec doc-N --milestone <id>`.
  Keep the original project, team and any supplied milestone. Omit the
  brackets and any absent team option. The CLI prints its exact version
  in the retry. If both spec and milestone are missing, `spec_required`
  comes first.
- On `milestone_required` ask the person which milestone to use and pass
  `--milestone <id>`. On `spec_has_epic` pass the named `--epic <id>`.

Alongside the two links to the epic the CLI writes `plan -derived_from-> spec`
and links the plan to each task with `clarifies` and description `Task N`.
Retries preserve numbers and complete missing links. Older plans without
specs can still be read and migrated.

With the overlay on, the `superpowers-conport` bridge only prints the CLI
command with the original project and team. Without it the bridge checks the
file pair, verifies the spec first, imports the epic and tasks using anchors,
links the spec to the epic and removes `awaiting-plan`. Here
the anchored plan stays in git. It has no document number, `derived_from`
link or “Plan:” row on the spec.

The session that leads an epic sets it `IN_PROGRESS` first and renews that lease with an
edit of the epic after every closed task; closing the epic, or returning it to `TODO` when the
work stops, clears the mark. In a shared team that move is a take (see *The assignee*
below): the epic's assignee is its lead, and a second person does not
become the lead of someone else's epic without a take over.

For the lead and the take, see [The assignee](task-review.md#the-assignee).
For the two import modes, see [Planning](planning.md#planning).

## Changing kind

`update_task(kind=...)` converts `task` to `bug` and back in any status.
Both leaf kinds share the review cycle below, journal, estimates, time
accounting, dependencies, snooze and routine eligibility. A leaf is any row
whose kind is not `epic`; only epics can carry a milestone or have children.
Promoting either leaf kind to `epic` requires a root (detach its parent in the
same update). Demoting an epic to either leaf kind requires no children and
no milestone. Review gates still apply: an epic cannot be in REVIEW.
Converting Bug to ordinary work under an epic can be refused with
`epic_growth_ceiling`; follow the server's suggestions to move and convert it
in the tails epic. Existing tasks are not automatically reclassified.

`conport task list` lists open `task` and `bug` leaves outside epics in server
order and marks Bugs. Importing plan sections labelled `kind: bug` creates
Bugs. Unmarked sections remain ordinary tasks.
The CLI and Orca panel preserve server ordering, with a Bug label in the panel.

For both leaf kinds, follow [The review cycle](task-review.md#the-review-cycle)
and [Execution](task-review.md#execution).

## Closing an epic

An epic is DONE only once its children are. Closing one while any child is still
open is refused with a structured payload instead of an exception:

```json
{
  "error": "epic_not_ready",
  "message": "Close task-<id>, task-<id> first, or defer them explicitly (CANCELLED with a resolution / re-parent to another epic)",
  "context": {
    "open_children": [
      {"id": 41, "title": "...", "status": "IN_PROGRESS"},
      {"id": 47, "title": "...", "status": "TODO"}
    ]
  }
}
```

In the message, replace each `<id>` with the corresponding number from `context.open_children`, in order.

Open means `status NOT IN ('DONE', 'CANCELLED')`, so a BLOCKED or REVIEW child blocks the
close too — and so does a **snoozed** one: a snooze hides a task from listings,
it does not close it, which is why snoozing is not among the deferral moves the
message offers. `CANCELLED` on the epic is never gated; dropping the work is an
explicit act, and its resolution says why.

The payload above is what MCP returns as the tool result; REST answers `409`
with the same `error` and `context` in `detail` (its `message` states how many
children are still open rather than prescribing the call).

For the branch and the checks before closing, read
[Epic in its own branch](epic.md#epic-in-its-own-branch).
