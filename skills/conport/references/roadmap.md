# Roadmap discipline

Read the **conport-roadmap** skill before choosing a milestone or
taking work. See [Planning](planning.md#planning) for the full list of triggers.

**Roadmap discipline.** A milestone is an ordered group of epics; the **current**
milestone is the open one with the smallest `sequence`, and `init` / `get_agenda`
return it in the `roadmap` section.

- **Work the current milestone.** An open Bug (`kind='bug'`, status TODO,
  IN_PROGRESS, REVIEW or BLOCKED) goes first among the children of its epic
  and has no precedence outside it: it lifts neither its epic nor itself over
  the milestone order, and `backlog.top` ranks it like any other row.
  In an interactive session, picking up work
  that belongs to a **later** milestone needs an **explicit decision by the
  owner** — say which milestone the work sits in and ask before starting; never
  silently pull work forward because it looked convenient. Work attached to no
  milestone (`milestone_id: null`) is not off-limits, but say so when you take
  it. Every epic is attached to a milestone — its release, the waiting list or
  the backlog without a date; an epic without one is an attachment error, so
  attach it by the **conport-roadmap** rules, never leave it aside. (An
  autonomous routine run has no owner to ask: the
  **conport-routine** skill overrides this rule with its own — unattached rows
  are fair game; later-milestone rows are not.)
- After the last epic closes, refresh `get_agenda`. Only a fresh
  `roadmap.current.close_action` authorizes automatic closure of the current
  ordinary milestone with `as_model_lead=true`. Never retry a refusal manually.
  For a release only interactive `init` can prompt the question to the owner.
  Keep shared focus manual, even at release.
- **Closing a milestone always carries `resolution`** — what was delivered
  (DONE) or why it was dropped (CANCELLED). The server logs a progress entry
  from it.
- **Release milestones (`is_release=true`).** With versioned units, bump first
  and close only after the release. Name the shipped versions or artifacts in
  the resolution. Until then leave the milestone open and say so.
  Without versioned units, close at the release step before pushing main.
  Record in `resolution` what shipped and that no units were versioned.
  Closure proves neither push nor deployment. Closing every epic alone
  never permits a merge.
  Before handoff and merge in each root, read *Release* in **conport-roadmap**
  or its [published copy](https://conport.app/docs/projects/skills/conport-roadmap/start.md#release).
  Check every earlier release point in `sequence` order, using the new position
  after a move. Waiting and backlog without a date are outside that order.
- **A release milestone holds the epics that ship in it.** Create it with
  `is_release=true` and attach those epics to it; an ordinary milestone
  followed by an empty release point is used only when the user asks for that
  shape. The full rules are the **conport-roadmap** skill.
- **`milestone_not_ready` is a prescription, not an error to route around.**
  `update_milestone(status='DONE')` is refused while any epic of the milestone
  is open; `context.open_epics` lists exactly what to close first (an empty
  NON-release milestone is refused too — attach the epic that carries the
  work). A release milestone is also refused while any EARLIER milestone is
  still open — `context.open_milestones` lists them: close those first, or
  move their remaining epics to a later milestone. Do the prescribed closes,
  then retry. Never CANCEL a milestone just to get past the refusal.

→ Deep detail: live docs `projects/roadmap`.

## Tools

| Trigger | Tool |
|---|---|
| Show the roadmap | `list_milestones(project, include_closed?)` — milestones by `sequence`, each with its epics, `ready_to_close` and the current marker |
| Plan a milestone / a release | `add_milestone(project, title, description?, sequence?, is_release?)` |
| Rename, move, re-mark, close | `update_milestone(project, milestone_id, title?, description?, sequence?, is_release?, status?, resolution?, as_model_lead?)` |
| Attach / detach an epic | `add_task` / `update_task` with `milestone_id` (`0` detaches) |

There is no separate attach tool: the epic's `milestone_id` **is** the
attachment. Only `kind='epic'` rows may carry one — a leaf task is rejected with
`milestone_on_non_epic`, an unknown milestone with `milestone_not_found`, and an
epic must be detached before it can be demoted to a task
(`epic_has_milestone`).

Milestone writes return the slim echo `id`, `summary`, `sequence`,
`is_release`, `status`. `title` is deliberately absent — `sequence` and
`is_release` are the post-write verification channel for a milestone.

For a child task, see [Execution](task-review.md#execution).
For the branch and checks, see [Epic in its own branch](epic.md#epic-in-its-own-branch).
