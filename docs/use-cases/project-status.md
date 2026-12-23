# Project status

## Prompt

> What's the status of the project?

## What happens

The `conport` skill produces a compact dashboard by chaining three MCP calls:

1. `mcp__conport__init` — returns `product_context`, `active_context`,
   `recent_decisions`, stats, and active tasks. In `active_context`,
   `current_focus` is your own task in progress, absent when you have none,
   and `project_focus` is the focus of the whole project, which people set by
   hand. In a shared team `init` also
   returns `me` (who you are), `backlog.mine` (your open tasks) and
   `in_progress_by_others` (what other people lead right now).
2. `mcp__conport__list_tasks` with `status: "IN_PROGRESS,REVIEW"` to surface
   what's actually in flight and what waits for a reviewer. In a shared team
   each row carries its `assignee`.
3. `mcp__conport__recent_activity` for the last 24–48 h — commits,
   progress entries, new decisions.

A task another person leads is named with its assignee — the email, else the
handle. Your own and free tasks carry no name. A Private Team shows no
assignees: every task there is yours.

## Sample output shape

```
[CONPORT] <project> (<handle>) · <n> decisions · <n> patterns

Your focus
  task-<id> — Payment form validation

Project focus
  Checkout redesign: cart and payment form in review …

Mine
  #<id> Payment form validation (in progress)

In progress
  #<id> Payment form validation
  #<id> Shipping rates cache — ann@example.com

In review
  #<id> Cart summary component (round 2)
  #<id> Address autocomplete — bob@example.com

Last 48h
  progress  "Cart summary component merged"
  decision  "#<id> Validate card numbers on the client first"
  commit    "feat(checkout): inline validation errors"
```

## Variants

- "Give me the status of epic #N" → `conport epic show N [--json]` (see below).
- "Is anything closed but not in main?" → `npx -y conport@^0.25.0 task branches` in the repository: it compares statuses with local git branches and changes nothing.
- "What is on my plate?" → `list_tasks` with `assignee: "me"`.
- "What is free to take?" → `list_tasks` with `assignee: "none"`.
- "What changed since Monday?" → `recent_activity` with a wider window.
- "Just the numbers" → use the `stats` from `init` and stop there.

## Check one epic

Use the epic's number or `task-N`, even for a closed epic.
`conport epic show N` shows every direct child, including snoozed tasks,
bugs and closed work. This shared team has three open children out of four.
In the sample output, `<N>` stands for the epic number and `<A>` through
`<D>` stand for the children's numbers in ascending order.

```text
prk7m2qx9d task-<N> Импорт | IN_PROGRESS | open 3/4 | ready no
task-<A> Чтение | DONE | round 1 | verdict approve | assignee - | next none
task-<B> Проверка | IN_PROGRESS | round 2 | verdict - | assignee - | next fix
task-<C> Запись | REVIEW | round 1 | verdict - | assignee - | next review
task-<D> Сводка | TODO | round 1 | verdict - | assignee ann@example.org | next wait_assignee
```

Read `next` as one suggested step per child. Task B needs fixes requested
in round 1. Its new round has no verdict yet. Task C needs an independent
review of the latest work. Check the journal and existing assignments
before sending anyone more work.

Task D belongs to Ann. `wait_assignee` means coordinate with her or the
owner. Leave the task and its acceptance to the assignee. This also applies
when the assignee has left or you cannot confirm the assignment is yours.
In a shared team, `assignee` shows email when available, otherwise the
handle. A dash means unassigned. A Private Team omits `assignee` entirely.

For the same result as one object, run `conport epic show N --json`.
This JSON example uses 7 for N and 8 through 11 for A through D.

```json
{
  "project": "prk7m2qx9d",
  "epic": {
    "id": 7,
    "title": "Импорт",
    "status": "IN_PROGRESS",
    "progress": {"open": 3, "total": 4},
    "ready": false
  },
  "tasks": [
    {"id": 8, "title": "Чтение", "status": "DONE", "review_round": 1, "verdict": "approve", "assignee": null, "next": "none"},
    {"id": 9, "title": "Проверка", "status": "IN_PROGRESS", "review_round": 2, "verdict": null, "assignee": null, "next": "fix"},
    {"id": 10, "title": "Запись", "status": "REVIEW", "review_round": 1, "verdict": null, "assignee": null, "next": "review"},
    {"id": 11, "title": "Сводка", "status": "TODO", "review_round": 1, "verdict": null, "assignee": {"handle": "usann2345a", "email": "ann@example.org", "former_member": false}, "next": "wait_assignee"}
  ]
}
```

**Readiness and integration are separate.** `ready yes` requires at least
one child, all children DONE or CANCELLED, and a positive readiness marker
linked to this epic in progress. The latest marker must be at least as
recent as the last child update. A newer negative marker clears readiness.
Here three children remain open, so the header says `ready no`.

To confirm integration, find the separate progress entry linked to the
epic, verify its merge commit on the target branch and read the check
and push results there. That entry leaves the readiness marker unchanged.
For a child's merge into the epic, read the child's `resolution`.
