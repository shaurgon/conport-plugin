# Epic in its own branch

**Epic in its own branch.** An epic whose tasks are worked in parallel, or
whose tasks take more than one review round, gets an integration branch
`epic-<id>` with its own git worktree (a small epic may run its tasks straight
off main), and the agent coordinating the epic (the orchestrator) works in
that worktree, not in the main checkout.

- **On resume** run `npx -y conport@^0.23.0 epic show N -p P` for epic N
  (add `--json` for structured output). Each child shows its round,
  current verdict and one suggested `next`. A verdict counts only in
  its own round until an addendum. Compare assignments by handle. For
  `wait_assignee` coordinate with the assignee or owner. A free task,
  your own or one in a personal team follows its status. Check dependencies
  and existing assignments before acting. Each call reads current state
  independently of notifications, worker history, Git and CI.
  For an open Orca task without a new entry, run `orca orchestration worker-list --run <run> --json --full`. For each unfinished dispatch read `orca orchestration brief --dispatch <id>` and match the preamble `<P> task-<N> · <ROLE> · brief <B> · round <R>`. If no match or several, clarify with participants before dispatching again.
- **Git permissions** apply to every step for both lead and worker,
  including Merge and release. Follow the repository's rules. Pass any
  reserved action to the authorized participant with project, epic number,
  root, source and target branches, expected tip and required checks.
  Wait for confirmation that the required base tip reached the epic branch
  before cutting a task branch from it.
- **A task** merges back only after approval and passing checks. For tasks
  and Final review fixes verify the reviewed tip reached the epic branch
  and checks passed. Record the actual merge commit and results in that
  task's `resolution` on DONE. Keep the task open and worktree intact on
  conflicts, failures or missing confirmation. Remove the worktree only
  after closure if allowed.
- **Statuses against branches.** Before closing an epic and before a release run
  `npx -y conport@^0.25.0 task branches -p P`, in a project of several roots in
  each root of the epic (`--root <path>` names another one). It compares the
  local branches `epic-<N>`, `task-<N>`, `fix-<N>` and `bug-<N>` with `main`
  (else `master`) and with the branch of the epic, beside the status of each
  task. It only reads: it changes nothing, does not fetch and sends ConPort
  task numbers alone.
  Go through every row of **Needs attention** and **Unclear** and look at the
  branch with `git log --oneline main..<branch>` before you close or release.
  `Needs attention` is a reason to look, not proof that work is missing: a
  commit moved with other content or another author time is not recognized.
  `Unclear` means only the title and time match, or a merge commit is left.
  **Waiting for a merge** is the usual state of a closed task of an open epic
  and of a closed epic whose release milestone is open. Each row names the epic
  and the number of its milestone. Before a release, once the epics of its
  milestone are in `main`, compare these rows with the make-up of that
  milestone (`list_milestones`): a row with one of its epics means that epic did
  not get into the release, so merge it before you release. Rows of other
  milestones are the usual queue: leave them. **Working copies of closed tasks** counts their uncommitted files: save those before removing a
  copy. The command does not see deleted branches, other machines or what the
  local `main` lacks; its first line says how far `main` is from `origin` as
  last fetched. `--all` adds the other branches, `--json` prints one object.
  Findings leave the exit code 0.
- **Release:** Prepare work from a milestone after a release point on a separate branch. Merge it into the main branch only after the version bump of the release before it. If that release has no versioned units, closing its milestone at the release step before pushing the main branch counts as the bump.
  Check every earlier release point in milestone order in each root before handoff to the integrator and again before merging.
  This takes precedence over the small epic exception. After a move, use the
  new milestone. Consent to start work leaves the merge condition and Git
  permissions in force. Read [Roadmap discipline](roadmap.md#roadmap-discipline)
  before proceeding. Once authorized and clear to proceed,
  merge the local main into the epic branch, run the checks there,
  leave for the main checkout, merge the epic branch into main with
  `git merge --no-ff` (the facts of git of the project model date a change by
  its merge: *The anchor check*), push main.
- **Readiness and integration.** `ready` requires at least one child, all
  closed and a positive latest readiness mark at least as recent as every
  child. It proves neither merge nor push. Verify project and epic N before
  handoff or integration. The integrator records the actual merge commit,
  checks and push outcome or partial failure once via `log_progress` with
  `linked_item_type="task"` and `linked_item_id=N`, using a distinct title
  from either readiness mark. On handoff return that progress ID. On
  restart read the linked progress and verify the commit against main.
  Never write to the epic journal, reopen a child or create a task for it.
- **Database migrations** are applied before that push, on the owner's
  command.
- **No workarounds:** never push from a worktree into main, never override
  `core.hooksPath`, never script around the sandbox.
- **An epic across roots.** In a project of several roots, each a git
  repository of its own, the branch `epic-<id>` is made only in the roots that
  hold tasks of the epic, each in a worktree of its own. The orchestrator works
  in the branch of its own root (the `--worktree` and `--base` of
  `npx -y conport@^0.17.0 prompt epic`), finds the repository of every other root
  with `npx -y conport@^0.17.0 root path <root>` and adds the branch there, cut
  from that root's default branch; a refusal `root_path_unknown` is a question
  to the person. A task works in the worktree of its root (`root` of the
  task): its branch is cut from `epic-<id>` of that root, its reviewer compares
  `BASE` and `HEAD` of that repository on first review (`FIX_BASE` and
  `HEAD` on re-review), and it merges into `epic-<id>` of that
  root after the checks of that repository; the final reviewer and the gap
  hunter take the list `(root, worktree, base)` of every root of the epic.
  Release, root by root: in each root, `git merge --no-ff epic-<id>` into its
  base and its own push, in the order the plan of the epic gives; then
  `npx -y conport@^0.17.0 arch check` in each root; then, in each root, the branch
  `epic-<id>` deleted, locally and on the server, and its worktree removed.

ConPort does not track git — this is a rule of the skill, not a server check.

For *The anchor check*, see `references/model-code.md` in the conport skill.

## Epic progress and closure

**An epic closes only with its children closed** — the server refuses
`update_task(status='DONE')` on an epic that still has open children with
`epic_not_ready`, listing them. A snoozed child counts as open.

**Epic progress is counted ONLY from `epic_progress` /
`list_tasks(parent_task_id=…)` — never from a plan file's task list.** A plan
document is a snapshot of the intent; the epic's children are the state. Every
write that touches a child (`add_task` under an epic, `update_task` status or
re-parent, `delete_task`) echoes `epic_progress` — read that rollup, print it
per *OUTPUT FORMAT*, and when it says `closable`, close the epic with a
`resolution` right then instead of leaving the tail to rot.

For *OUTPUT FORMAT*, see `references/output.md` in the conport skill.
See [Closing an epic](task-hierarchy.md#closing-an-epic) for the refusal
and [Dispatch from the journal](dispatch.md#dispatch-from-the-journal)
for review boundaries. Read **conport-roadmap** before deciding on a release.
