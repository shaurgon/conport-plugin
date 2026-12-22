# Agents

## The agents

Claude Code lists the agents in `agents/` under the plugin's name. The
session leading an epic dispatches the SDD agents. The session submitting
a portion of the project model starts the model reviewer.

| Agent type | Dispatched for | Can edit files |
|---|---|---|
| `conport:sdd-implementer` | implementation and follow-up fixes | yes |
| `conport:sdd-task-reviewer` | every review, re-review and review after a rebase, and the review of the fix round of the Final review task | no |
| `conport:sdd-fixer` | the fix round if the original implementer's session was lost | yes |
| `conport:sdd-gap-hunter` | the gap hunt of an epic | no |
| `conport:sdd-final-reviewer` | the final review of a whole epic branch against its spec, started by the session that leads the epic | no |
| `conport:model-reviewer` | the review of a document's draft portion of the project model against the document's text, before it is submitted; started by the session that submits the portion | no |

All six run on your session's model and cannot start subagents. The SDD
agents read the brief first, test first, run checks before committing and
never use `git stash`. Project rules and the assignment take precedence over
the role procedure. Use the spec to resolve ambiguities and record the
decision. Use `conport task block` for an irreversible operation or a merge
conflict that would require guessing.

The lead keeps Final review and starts the final reviewer once every ordinary
task has merged. The gap hunter and final reviewer return findings directly
to the lead. The two dispatch options below apply to ordinary tasks.

## A plan kept in ConPort

With the Superpowers overlay on (see the plugin README), ConPort stores the
plan as a document of type `plan`. Before leading the epic, pull a local
copy and work from that file.

```
npx -y conport@^0.23.0 plan pull <epic id>
```

The JSON answer of `plan pull` names the file it wrote (`file`, for example
`.superpowers/plans/doc-M.md`, where `doc-M` is the plan document).
The adjacent `<file>.conport.json` records the source `document_hash`.
Each section of the pulled file carries a marker linking it to its task.
Pull again after the plan changes in ConPort.

## Prepare the task once

The lead checks the project handle P, child task N, dependencies, assignee,
status and expected round R. [Check one epic](use-cases/project-status.md#check-one-epic)
to see which tasks belong to others and leave those with their assignees.
For code changes, confirm the required base commit is in the epic branch, then
create the task branch and worktree from that branch in the task's root.
Before the first commit, run `git rev-parse HEAD` there.

Start the journal's original `brief` with `ROOT=<root name>` and
`BASE=<full SHA from that command>` on separate lines. Use `ROOT=.` for a
single unnamed repository. After a blank line include the plan section,
acceptance criteria, context, checks and role signatures. Save its entry
ID **B** and take the task into IN_PROGRESS before dispatch. Reuse B and
the same worktree throughout, even if a later brief exists.

For work with no branch and no repository changes, use only `ROOT=none` in
the brief header in either mode. Omit BASE, HEAD and branch instructions.
Keep BRIEF on reviews and specify what to check in the work entry in place
of a range.

## Ordinary dispatch

Use the Claude Code types above unless the lead chooses Orca. Other clients
can give their own subagent the procedure from `conport agent implementer`
for implementation and fixes or `conport agent reviewer` for review.
Send the role, P, N, R, constraints, one action from the table below and
`conport journal get --task N --entry B -p P` to read the original brief.
Give the reviewer the root and commit range. Continue the implementer for
fixes.

Ask for one journal entry. Start a report or fix with `HEAD=<full result SHA>`.
Start a review with `BRIEF=<B>` followed by `HEAD=<full reviewed SHA>` on the
next line. Omit DISPATCH. Return the status and entry ID to the lead.

## Dispatch through Orca

Opening a panel or terminal leaves the choice with the lead. When the lead
chooses Orca, send **one** assignment for the role and skip the ordinary
launch. Use `orca orchestration worker-start --spec-file -` with the selected
agent and existing worktree for the implementer in IN_PROGRESS and separately
for an independent reviewer in REVIEW.

For example, the lead sends this assignment for task N with original
brief 50. Replace `<N>` with the same task number in both lines before
sending it. The CLI supplies the role procedure even without the plugin.
Adapt the Git, check and language rules to the project. Keep the worker
instructions in every assignment.

```text
prk7m2qx9d task-<N> · implementer · brief 50 · round 1
npx -y conport@^0.23.0 agent implementer
npx -y conport@^0.23.0 journal get --task <N> --entry 50 -p prk7m2qx9d
Use only the supplied worktree. Do not claim or close the task or start other workers.
Commit only on the task branch. Run the unit tests offline. Reply in English.
Call init with questions=false. Even on continuation, use the current preamble's
Orca task ID for --task-id and dispatch ID for DISPATCH and --dispatch-id.
Sign as directed in the brief. If the reply is lost, check the journal for
the dispatch and content before retrying. Verify the entry ID. Report any
move_refused with that ID in the single worker_done. Without a confirmed
entry, report the blocker to the lead and claim no result.
Implement the brief. List changes, checks, branch and full HEAD.
Write one report to the task journal via MCP or stdin. Begin with
DISPATCH=<dispatch ID from this Orca assignment>
HEAD=<full result SHA>

Отдельной строкой в worker_done передай ENTRY=<ID записи>.
```

Keep P, N and B for each assignment. Update R and choose one row.

| Role | Procedure | Journal entry | Action |
|---|---|---|---|
| implementer | `conport agent implementer` | `report` | Implement the brief and report changes, checks, branch and full HEAD. |
| reviewer | `conport agent reviewer` | `review` | Read work entry W. Check only `FROM..TO` in the given root. Explain the verdict and set `approve` or `changes_requested`. |
| fixer | `conport agent implementer` | `fix` | Read review V. Address each finding, explain how you checked each fix and give the new full HEAD. |

If the branch has already moved before the first review, request a replacement
`report` in the same REVIEW round. Replace the implementer's action with
“Describe the outcome of the branch move, list the changes and give the new
full HEAD.” This assignment authorizes reporting only.

Read W or V by replacing the number after `--entry`. W is the latest
verified report or fix for the submitted commit. For first review use
`BASE..HEAD` from B and W. For re-review compare the fixes with review V
and use only `FIX_BASE..HEAD`. FIX_BASE is the HEAD reviewed in V and the
right endpoint is the HEAD in the fix.
Stop if the root, brief or boundaries are unclear or the range includes
unrelated work.

After `changes_requested`, continue the **same implementer** in the next
round in IN_PROGRESS, even after `worker_done`. Send the fixer assignment
with B and V via
`orca orchestration send --to dispatch:<id исполнителя> --type handoff --subject 'Исправления' --body-file -`.
If continuation fails, stop and agree on a replacement. A minor fix after
approval stays in REVIEW in the same round and requires fresh review.

### Return and verify the entry

Workers call `init` with `questions=false` and use the current preamble's
Orca task and dispatch IDs, including on continuation. Replace placeholders
with actual values. A fix starts like the report above. A review starts with
`DISPATCH=<current dispatch ID>`, `BRIEF=<B>` and `HEAD=<TO>` on separate
lines. Leave a blank line before the Markdown body. Write once through
`add_task_journal_entry` or stdin. For this report, set `N` to the task
number and `AUTHOR` to the brief's implementer signature. Supply the entry
on stdin.

```sh
npx -y conport@^0.23.0 journal add --task "$N" --kind report --author "$AUTHOR" --body-file - -p prk7m2qx9d
```

If the response is lost, check the journal before retrying. If the returned
ID is 51, put `ENTRY=51` on its own line in the assignment's single
`worker_done`. Report any `move_refused` with that ID.
An inline ENTRY is unconfirmed. Investigate only.

The lead reads
`conport journal get --task <N> --entry 51 -p prk7m2qx9d` and checks the
dispatch, recipient, role, round, signature and task state against the
assignment and journal.

After a restart, check for ongoing work before sending another assignment.
For an open task without a new entry, run `orca orchestration worker-list --run <run> --json --full`. For each unfinished dispatch read `orca orchestration brief --dispatch <id>` and match the preamble `<P> task-<N> · <ROLE> · brief <B> · round <R>`. If no match or several, clarify with participants before dispatching again.

With a known dispatch ID, recover the assignment with
`orca orchestration brief --dispatch <id>` and the recipient with
`orca orchestration worker-show --dispatch <id> --json --full`. Check the
handoff history to confirm reviewer independence. Ignore duplicate
notifications. A successful run alone never authorizes acceptance or
integration.
