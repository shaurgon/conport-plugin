# Execution contract for a plan in git

Use this step only during [file import](./import.md), after step 4.
Use its task split and the [anchor handling cheat sheet](./anchor-format.md)
before editing the plan.

### 4.5 Write the execution contract back into the plan

Two blocks go into `<plan_path>`. Both are idempotent: on re-import each is replaced
whole, never duplicated. Neither is ever sent to ConPort.

**Mask fenced code blocks before locating either block.** Every search in this step — the
terminal heading, the terminal anchor, the paired contract anchors, the `## Global
Constraints` heading — runs over the masked view already used for the split in step 4
(nested-fence rule included, see the anchor cheat sheet). A plan that documents this
bridge quotes all of these verbatim inside its own examples; an unmasked search locks onto
the quotation and the rewrite swallows the prose around it.

**Precondition — the contract anchors are validated before anything is written.** In the
masked view, count the opening `<!-- conport-contract -->` lines and the closing
`<!-- /conport-contract -->` lines. Exactly one of each, opening before closing, is a
replacement. None of either is a first write. **Any other configuration — an unpaired
anchor, a closing anchor standing before the opening one, or a second pair left behind when
the user copied the section — is not a range: write nothing at all in this step, neither
block, and report the offending anchor lines with their line numbers so the user can remove
the copy.** Counting alone does not settle it: one anchor of each kind in the wrong order
counts as a pair and delimits nothing. Replacing the first pair and leaving the second
one alive is worse than refusing: the plan then carries two contracts, one of them stale,
and nothing says which one binds. The check runs before either write precisely so the
promise covers the whole file — a terminal block already appended by the time the anchors
are counted would make "the file is left unchanged" false.

**Terminal task — the primary carrier.** `<N>` is the highest task number already present
in the file (masked split, terminal block excluded) — the highest number, not the count of
blocks: a plan whose numbering has a gap (Task 3 deleted, 1, 2 and 4 left) would otherwise
reuse a number that is still in use. `<N+1>` therefore continues the plan's numbering. A
plan carrying no task block at all — none was ever written, or every one was removed — has
no highest number: `<N>` is 0 and the block is written as `### Task 1: ConPort finish`.
Written at EOF:

```markdown
### Task <N+1>: ConPort finish
<!-- conport-finish -->

The controller runs this itself and does not delegate it to a subagent.

**Do this last.** Its precondition is that the final whole-branch review has come back
clean and its fixes are merged. If you reach this task while another plan task is still
open, leave this one open and go back to that task — the final review is not due yet. If
every other task is closed but that review has not run, leave this one open, take the "no
tasks remain" branch to the final whole-branch review, finish that review's fix wave, and
then come back here. Nothing in the plan runs after this task.

Call superpowers-conport in finish mode for this plan. Carry out the prescription it
prints. This task is done only on a READY verdict.

Until READY: no workspace deletion, no finishing-a-development-branch, no release. The
SDD workspace and its ledger are the audit's own inputs, so they outlive this task and are
deleted after it, not before.

On READY this task is done and the plan is complete: go straight to SDD's own Finish step —
delete the workspace, hand over to finishing-a-development-branch. Do not dispatch the final
whole-branch review a second time.
```

Replacement rule: in the masked view, find the block whose heading matches
`### Task \d+: ConPort finish` and whose next line is the terminal anchor, running to the
next heading of **any** level or EOF — stopping only at `### ` would carry a following
`## ...` section into the block and destroy it on the move. That is stricter than the range
used to read a per-task anchor, deliberately so; `references/anchor-format.md` states both
and why they differ. Found → delete it in place and
re-append at EOF with the recomputed number; a plan edited after the first import may have
gained tasks below it, and a terminal block in the middle is terminal in name only. Not
found → append at EOF. Deletion takes the blank line directly above the heading along with
the block, and stops at the block's last line that is neither blank nor a **trailing**
horizontal rule — trailing meaning nothing but blank lines stands between that rule and the
end of the range. The blank lines directly above the following heading belong to that
heading as its separator, and taking them welds the terminal block's former neighbours
together.

A trailing horizontal rule (`---` on its own line) below the block is left in place for the
same reason. Plans written by `superpowers:writing-plans` separate tasks with it, so the rule
reads as the divider closing the task above it; once the terminal block leaves the middle of
the file, the rule goes on dividing the two neighbours it now sits between. A rule with
further text below it inside the range is a different thing — it divides nothing that the
move disturbs, it is interior to the block, and it goes with the block. **Only the block
itself moves.** No rule is synthesised at EOF to stand in for the one left behind, and a
rule the user put below the block when it was already at EOF stays where it is, above the
re-appended block, on every subsequent run — which is what keeps that run a no-op.

Before appending, trailing blank lines at EOF are trimmed, then exactly one blank line is
written between the preceding content and the heading — a file that already ends in several
blank lines otherwise makes the separator unreproducible, and every re-import grows or eats
a line, so the write is no longer a no-op.

**Contract block.** Fill the shared template below, then apply the file-plan
substitution and the roots rule before writing the block to `## Global
Constraints`. Repeat both steps on every re-import.

```markdown
<!-- conport-contract -->
### ConPort execution contract
- Project <project> · Epic task-<epic_id> · Spec doc-<doc_id>.
- Definition of Done for this plan: every plan task complete AND epic task-<epic_id>
  closed. An executed plan with an open epic is NOT finished work.
- A finding is fixed, not filed. A task review's finding: a fix round of that task by
  its implementer, every finding at once (a Minor outside the task's diff is dropped).
  A final review's or end gap hunt's finding, one in the code of a closed task included:
  one fix round of the plan's Final review task, one fixer dispatch with the whole list,
  recorded in that task's journal. A gap hunt of the spec: an edit of the spec. A merge,
  a gate red after a merge, a re-submission, a manifest or skill edit: done, never
  filed. A finding outside the epic's goal: the tails epic of the release.
- The plan ends with a section `### Task N: Final review`, the last one above the
  ConPort finish task; plan import refuses a plan without it on its first import and
  files its task with a `requires` dependency on every other task of the plan, so it is
  ready only when all of them are closed. The controller leads it itself and never
  hands it to an implementer: a `brief` entry (author orchestrator) with the scope —
  the branch, its base, the spec — then the task IN_PROGRESS; one final review and one
  end gap hunt of the whole branch against the spec, both read-only, their findings in
  one `report` entry (author final-reviewer); no findings: `review` approve (author
  orchestrator) and the task DONE; findings: `review` changes_requested (author
  orchestrator) with the whole list, the ones outside the goal moved to the tails epic
  of the release, then a `fix` entry (author fixer) and a review of the fix round's
  diff only, `review` approve or changes_requested (author reviewer), repeated until
  approved. There is no second full final review. After the third failed fix round the
  task is BLOCKED, the finding stays in its journal, the epic is not ready, and the
  person is told the one action it needs; work that waits on another party goes to the
  waiting milestone, a check after the deploy to the tails epic of the release. An epic
  whose plan was first imported without that section is finished the way it was started:
  a final review's or end gap hunt's finding is a fix round of the task in whose code it
  is, reopened; one outside the goal goes to the tails epic of the release.
- A new task in an epic that has a plan is the exception: only new work the goal needs
  that no plan task and no fix round can hold. Its description starts with
  `Why not a fix round:`, and the person approves each one (in Claude Code the plugin's
  hook asks for it and the person replies `allow epic <epic_id> in <project>`; elsewhere
  ask in one line and wait for an explicit yes). A confirmed behaviour defect is filed
  with kind='bug', which the ceiling does not count. After the yes:
  add_task(parent_task_id=<epic_id>) with that description, then plan pull, a section
  with the next free number and the marker `<!-- conport-task: <task id> -->` under its
  heading, plan import, plan pull. plan import refuses a new section without a marker
  in an epic whose plan has started.
- The server still bounds what the epic takes after the plan — the epic growth ceiling,
  max(3, floor(0.3 × plan tasks)) ordinary tasks added after the plan: on its refusal
  epic_growth_ceiling execute the calls in its suggestions.
- A finding made after the version bump goes to the tails epic of the release — one per
  release, titled `Tails of release <title of the release milestone>` and looked up by
  that title before one is filed, attached to the milestone right after the release and
  taken first after the push, never closed as CANCELLED because it waits; work that waits
  on another party's service, a date or a measurement window goes to the waiting
  milestone, never into the tails epic; a defect in this release's code is closed before
  the push. It is filed with priority 1. Inspect the next open milestone after
  the release: if it is a release, find the oldest open tails epic with the exact
  title in that milestone, or create it there; otherwise find or create it
  without a milestone, file the work, and ask the user which milestone it goes to.
- An epic does not bump a version: it leaves every version as the default branch has it
  and writes its changes into the changelog of the unit under `## Unreleased`; the version
  of every changed unit is bumped once, at the release step, after every epic of the
  release milestone has merged.
- The plan's terminal step is a call to superpowers-conport in `finish` mode on this plan,
  run by the controller after the Final review task is closed — the final whole-branch
  review clean and its fixes merged. The work is not finished, the workspace is not
  deleted and nothing is released until that call returns a READY verdict.
<!-- /conport-contract -->
```

**Plans in git.** In the filled template's “A new task” item, keep the
approval rule through “After the yes:”. Replace the rest of that item with
the following lines. Fill in the epic number and the original pair's paths.
Leave the task number for the controller to fill from the `add_task` reply.

~~~markdown
  Call add_task(project=<project>, parent_task_id=<epic_id>, title=<title>,
  description=<approved description>) with the agreed kind and root. Once it
  succeeds, add a section in `<plan_path>` with the next free number
  before Final review (or before the terminal block if there is no Final
  review). Keep existing section numbers. Put `<!-- conport-task: <task id> -->`
  directly under the heading using the returned task number. On retry reuse
  that task and its section. Run `superpowers-conport` in `import` mode with
  the same `<plan_path>` and `<spec_path>` to refresh the contract and add
  the Final review dependency if applicable. Keep the plan in git.
~~~

The bridge never pulls or imports a CLI plan for this edit. The CLI uses
the shared template unchanged for plans stored as documents.

**The roots of the plan.** When the task sections name two roots or more by their `**Root:**`
lines (step 4) — sorted by name, `none` not counted — the contract carries one more item, right
under the line `- Project <project> · Epic task-<epic_id> · Spec doc-<doc_id>.`, in the words
`plan pull` writes:

~~~markdown
- Roots: (root, branch, base) — (backend, epic-<epic_id>, its base), (web, epic-<epic_id>, its base).
  Each root is a git repository of its own, with its own branch epic-<epic_id>, working copy, checks
  and merge; the base of a root is the branch the lead cuts its epic-<epic_id> from: the --base of
  conport prompt epic in the lead's root, that root's default branch in every other root.
~~~

One `(<root>, epic-<epic_id>, its base)` per root; `backend` and `web` stand for the roots of the
plan. The item goes in only with two roots or more. The item is not part of the template above.
Insert it after the file-plan substitution. With one root or none skip only the roots item.

Block boundaries for replacement: **the paired anchor, and nothing else.** In the masked
view, find `<!-- conport-contract -->` and the first `<!-- /conport-contract -->` after it,
each on its own line, and replace everything from the opening line through the closing line
inclusive. No heading, `---` rule or blank line takes part in the boundary. Anything the
user wrote above the opening anchor or below the closing one — their own constraints, added
before or after the bridge first ran — lies outside the range and survives every re-import
untouched.

Unpaired and duplicated anchors never reach this point — the precondition at the top of the
step has already refused the whole step with the file untouched. Guessing where the block
ends is exactly how user text gets eaten.

First write, `## Global Constraints` already present: insert the wrapped block at the **end**
of that section — after its last constraint, above any horizontal rule that closes the
section, and above the next heading of any level; at EOF if the section is the last one.
Never at the top of the section: the user's existing constraints keep their order and their
position.

Blank lines around that first insertion are normalised, so that what the first write leaves
behind is exactly what a later replacement reproduces. The insertion point is directly after
the section's last line that is neither blank nor a **trailing** horizontal rule — trailing
meaning that nothing but blank lines stands between that rule and the following heading (or
EOF), the same sense the terminal block uses. Plans written by `superpowers:writing-plans`
close the constraints section with a `---` divider before the first task; the rule is not a
blank line, so an insertion point that skipped only blank lines would land below it and weld
the contract block onto the first task instead of the section it belongs to. The rule stays
where it is, below the block, and goes on dividing the section from the task that follows.
Whatever blank lines already stood between the insertion point and what follows it collapse
to exactly one blank line above the opening anchor, and exactly one blank line is written
between the closing anchor and the following content — the trailing rule if there is one,
otherwise the next heading. When the section ends the file with no trailing rule, the
closing anchor is the last line and the file ends with a single newline after it. Left
unspecified, the first write and the re-import disagree by a line, and the run that is
supposed to be a no-op rewrites the file instead.

First write, no `## Global Constraints` section: create the section immediately before the
first real task heading, with the wrapped block as its only content. A plan with no task
heading other than the terminal one has no first real task heading: create the section
immediately before the terminal block's heading instead, so the constraints still stand
above every task. A plan with no task heading at all — the terminal block not yet written,
or written after this — gets the section at EOF.

Both blocks are written with the Edit tool.

## Return to import

After both edits succeed, continue at [step 5 of the import flow](./import.md).
