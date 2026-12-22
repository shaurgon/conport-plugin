# Planning tasks and milestones

## WORKFLOW — When to call which tool

The at-a-glance trigger → tool map. Each table is navigational; for the deep
semantics of a surface, fetch the live-docs page named in the table.

### Planning

| Trigger | Tool |
|---------|------|
| "We need to do X" | `add_task` with priority **and `estimated_seconds`** (priority 1-5 where 1=critical and 5=idle, default 3; epic rows leave effort NULL, sum-from-children at read time) |
| "X depends on Y" | `add_task_dep` |
| "Create an epic" / multi-step body of work | `add_task` with `kind='epic'` |
| "Break it into subtasks" | `add_task` with `parent_task_id` (parent must be `kind='epic'`); in an epic that has a plan a new task is the exception of BACKLOG DISCIPLINE — `Why not a fix round:` and the person's yes |
| Work that needs a design, before the design | `add_task` (`kind='task'`) — one task and no epic yet; never an epic of design tasks before the spec |
| The spec is approved | Upload the spec with `awaiting-plan`. With the overlay run `npx -y conport@^0.21.0 documents upload <draft> --doc-type spec --tags awaiting-plan`. Without it use the `superpowers-conport` spec import and keep the verified document number in the design file's anchor. If there was an idea, use `link_items` from the spec (`source_type='doc'`) to the idea task (`target_type='task'`) with `relationship='clarifies'`, then close the idea task with a resolution naming the spec (`update_task` with `status='DONE'`). There is no epic yet. |
| The plan is approved | With a verified spec, the import of the plan creates the epic in the chosen milestone and its tasks including *Final review*. With the overlay run `npx -y conport@^0.21.0 plan import <draft> --spec doc-N --milestone <id>`. Use `--epic <id>` for the epic the spec already clarifies. Without the overlay follow `superpowers-conport`. Confirm the file pair and verify the spec document first, then reuse the epic or call `add_task` with `kind='epic'` and `milestone_id`. Import tasks with `parent_task_id`, keep the anchors, link the spec to the epic with `clarifies` and remove `awaiting-plan` if present. The plan stays in git with no plan document or `derived_from` link. |
| "Move task X under epic Y" / re-parent | `update_task` with `parent_task_id` (target must be `kind='epic'`; `0` detaches to root) |
| Taking a task into work, filing or moving an epic or a task, calling a task waiting, closing an epic or a milestone, talking about a release, a bump or a deploy, reporting open work to the user | the **conport-roadmap** skill first — its rules decide the milestone, the epic and what may be said about the release |
| "Roadmap" / "milestones" / "what ships in the release" | `list_milestones` (roadmap view, `include_closed=true` for history) |
| "Plan a milestone / a release" | `add_milestone` with `title` (+ `sequence` to insert at a position, `is_release=true` for a release point) |
| "Rename / move / close a milestone" | `update_milestone` (`sequence` moves it, `status`+`resolution` closes it) |
| "This epic belongs to milestone M" | `update_task` with `milestone_id` (epics only; `0` detaches from its milestone) |
| "Promote this task to an epic" | `update_task` with `kind='epic'` (task must be root — combine with `parent_task_id=0` to detach + promote atomically) |
| "Demote this epic to a task" | `update_task` with `kind='task'` (epic must have no children) |
| Need a task in another project I own (no context switch) | `add_linked_task` with `target_project` name |

Before choosing a milestone, read **conport-roadmap** and
[Roadmap discipline](roadmap.md#roadmap-discipline).
For the import sequence and retries, see [From an idea to an epic](task-hierarchy.md#from-an-idea-to-an-epic).
Before adding work to an epic with a plan, read
[Backlog discipline](backlog-discipline.md#backlog-discipline).
