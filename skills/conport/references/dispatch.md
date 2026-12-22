# Dispatch from the journal

Before dispatch, read [Work of a team](backlog-discipline.md#work-of-a-team)
and [Epic in its own branch](epic.md#epic-in-its-own-branch).
For journal transitions, see [Execution](task-review.md#execution).
For Orca, read the full [overlay](superpowers-overlay.md#the-flow)
and use *Dispatching a subagent* in step 6.

**Dispatch from the journal.** For an ordinary epic task check project P,
task N, dependencies, assignment, status and expected round R. Choose one
launch per role. Use Orca only if the lead chose Orca dispatch. A panel
or an open terminal alone leaves ordinary dispatch in effect. Project
constraints and the assignment take precedence over the role procedure.
Keep Final review with the lead under its existing rules.

- **Original brief B.** Create the branch and worktree as in *Epic in its
  own branch*. In the new task worktree before the first commit,
  read `git rev-parse HEAD`. Begin the brief with `ROOT=<task root name>`
  and then `BASE=<full SHA at branch point>`. Use `ROOT=.` for one unnamed
  repository. Include the plan section, acceptance criteria, context,
  checks and role signatures. Keep the returned entry ID B and take the
  task into IN_PROGRESS before dispatch. Reuse this worktree and B for
  every role. Resolve any ambiguity before proceeding. A later reviewer
  brief cannot replace B.
- **Ordinary dispatch.** Give the role P, N, R, the constraints, its action
  and `npx -y conport@^0.22.0 journal get --task N --entry B -p P`.
  Leave the brief in the journal. Require `HEAD=<full result SHA>` first
  on report and fix. On review require `BRIEF=<B>` then `HEAD=<checked SHA>`.
  Omit DISPATCH. Use the selected subagent types below or give the client's
  own subagent the procedure from `conport agent implementer` (work and
  fixes) or `conport agent reviewer`. Continue the implementer for fixes.
- **Orca dispatch.** Use the exact form in *Dispatching a subagent* in
  `references/superpowers-overlay.md` for the chosen role in place of
  ordinary dispatch. Fill in the same B, expected round, Git, checks and
  language rules. Use `orca orchestration worker-start --spec-file -`
  with the chosen agent and prepared copy for the implementer and separately
  for an independent reviewer in REVIEW. Continue the original implementer
  after worker_done with the fixer assignment and V via
  `orca orchestration send --to dispatch:<id исполнителя> --type handoff --subject 'Исправления' --body-file -`.
  Use the implementer procedure for fixes. No new launch or `--keep-open`.
  If unavailable, stop and agree on a replacement. Workers call
  `init(questions=false)`, start no workers and neither retake the task
  nor create a second worktree, integrate or close it.
- **Headers.** In Orca prepend `DISPATCH=<current dispatch.id>` to the
  ordinary result lines, using each assignment's own preamble even on
  continuation. The brief has no DISPATCH. Write each key on its own
  unindented line, no spaces around `=`, then a blank line and Markdown.
  Substitute full commit IDs and positive decimal entry IDs. For work
  without repository changes and without a branch write only `ROOT=none`
  in the brief header. Skip branch creation, SHA reads, BASE and HEAD in
  every role, retain BRIEF on review and specify what to check in W in
  place of the range. Missing boundaries on code work require clarification.
- **One result.** Sign as B directs and write one report, review or fix
  via MCP or `npx -y conport@^0.22.0 journal add --task N --kind <kind> --author <signature> --body-file - -p P`.
  Add `--verdict approve` or `--verdict changes_requested` only on review,
  with reasons in the body. If the response is lost, check assignment and
  content in the journal before retrying. In Orca verify the ID E, then
  include `ENTRY=<E>` on a separate line in the single worker_done of
  that assignment. Report `move_refused` with the saved ID. Without a
  confirmed entry report the blocker and never claim completion.

For the subagent types in ordinary dispatch, see *SDD’s subagents* in
[Superpowers overlay](overlay-settings.md#superpowers-overlay).

## Review only the submitted work

**Review only the submitted work.** Give the reviewer B and W, the latest
verified work entry matching the assigned task and actual tip. Read each
by `--entry`. Resolve any unverified addendum before dispatch.

- First review covers `BASE..HEAD` from B to report W. After a branch
  move before first review, continue the implementer in REVIEW for a
  report of the move, changes and new tip. Verify both reports against
  their assignments and use the second as W. Keep the original BASE.
- For a fix give both fix W and the immediately preceding review V that
  prompted it. Check only `FIX_BASE..HEAD` including regressions. Read
  FIX_BASE from the checked HEAD in V even when the summary is cleared,
  and HEAD from W. A `changes_requested` in R needs IN_PROGRESS R+1 for
  the fix. A Minor fix after `approve` stays in REVIEW R. Both need
  another independent review.
- Run the following checks before dispatch. Include them in full in
  ordinary reviewer instructions or in RULES for Orca. Require the
  reviewer to repeat them immediately before recording a verdict and
  stop without a verdict for clarification on any mismatch. For
  `ROOT=none` send only the instruction to check the assigned subject
  in W against B and any V, checking for later addenda without Git.
- Verify the task root and entries. FROM must match BASE in B or the
  checked HEAD in V for a fix. TO must match HEAD in W. Check for later
  addenda. In the task worktree require `git rev-parse HEAD` to equal TO,
  `git merge-base --is-ancestor <FROM> <TO>` to succeed and a positive
  `git rev-list --count <FROM>..<TO>`. Compare commits and changed files
  against the reports and confirmation from whoever moved the branch.
  Foreign commits, even with a valid ancestor, missing bounds, wrong
  root, tip mismatch or uncertainty stop dispatch and acceptance.
  Reconcile with the implementer and branch mover. Never substitute
  `main`, `--base`, the current epic tip or a previous report.

## Handle Orca notifications in order

**Handle Orca notifications in order.** Stop at the first outcome.

1. Check message and action history. Silently skip an already handled
   assignment with the same ENTRY and outcome even on an unchanged card.
   A continuation with a new assignment and ENTRY is separate. Resolve
   contradictions or uncertain prior handling first.
2. For `failed`, unknown outcome, unconfirmed ENTRY or `move_refused`,
   investigate only, even if an approval exists. Preserve any saved entry.
   An inline ENTRY is unconfirmed. Investigate only.
3. For a fresh `succeeded` recover the dispatch from worker_done or DISPATCH.
   Read `orca orchestration brief --dispatch <id>` and
   `orca orchestration worker-show --dispatch <id> --json --full`.
   Match text, receipt, recipient and any continuation message back to
   the original implementer. Read E, B and relevant W and V by ID in P
   and N. Check dispatch, role, kind, signature, R, bounds, BRIEF and
   HEAD as applicable. Trace both assignments and session reuse. Stop
   if the author reviews or the reviewer fixes, even under another name.
   Agent type, author, terminal, runId or dispatch alone cannot establish
   independence. Clarify missing history or mismatches with participants.
   Require independent review if identity remains uncertain.
4. Read the fresh card and full journal including addenda. Silently skip
   a result superseded or overtaken by verified later work. Otherwise
   require REVIEW R without current verdict after report or fix,
   IN_PROGRESS R+1 after `changes_requested` in R, or REVIEW R with
   current approval after `approve`. Investigate unexplained mismatches
   even after a lost response.
5. Only for a newly confirmed result suggest one step. Give `wait_assignee`
   first for another, former or unconfirmed assignee. Otherwise give
   `review` for report or fix, `fix` for requested changes or `accept` for
   current approval. Never write, change status, dispatch or merge
   automatically on notification.

For a missing or ambiguous assignment, follow *On resume* in
[Epic in its own branch](epic.md#epic-in-its-own-branch).
