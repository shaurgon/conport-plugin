# ConPort Superpowers overlay

This project has the ConPort Superpowers overlay switched on:
`plugins.superpowers` is `true` in `.conport.json` (or in `.conport.local.json`,
which can also turn it off). The old switch `conport.superpowers` in
`.superpowers/config.json` is no longer read. Where the plugin's session-start
hook runs, it names the switch it found.

**The user's preference for this project:** specs and plans live in ConPort,
not in git. A spec is a ConPort document of type `spec`, a plan is a ConPort
document of type `plan`, the epic's tasks are tied to the plan's sections, and
local files are only drafts and caches. Specs and plans are never committed.
Superpowers puts the human partner's preferences above its own skills: wherever
a Superpowers skill says to write a spec or plan under `docs/superpowers/` or
to commit it, follow the steps below instead. Nowhere in this flow is a file
created in `docs/superpowers/specs/` or `docs/superpowers/plans/`; where the
plugin's hooks run, the commit guard refuses to commit a new one.

**Visibility.** At the start of the session print one line:

```
[CONPORT] Superpowers overlay: on
```

**Paths** below are relative to the worktree root. Whenever you create a
directory inside `.superpowers/`, put a `.gitignore` containing the single
line `*` into it if it has none (the CLI does the same for the directories it
creates).

## The flow

1. **Brainstorming.** Work that comes before the design is tracked as one task
   (`kind='task'`): there is no epic yet. When no such task exists, the design
   needs none — do not create one. Write the spec draft to
   `.superpowers/drafts/<date>-<topic>-design.md`.

   The spec names no version number of a unit: it says which units the
   release of this epic raises ("the release of this epic raises the CLI and
   the plugin"). The release step picks the number, after the merge into the
   main branch, by the release rules of the roadmap skill; several specs that
   wait at once would otherwise each claim the same next number.
2. **Spec review and gap hunt on the draft.** Both work on the draft file —
   nothing is uploaded yet — and they run one after the other, never at the
   same time. The spec reviewer goes first and looks for problems in what the
   draft says: its claims about the code, the schema and today's behaviour
   checked against the repository, contradictions between sections, ambiguous
   or unworkable requirements. Its findings go into the draft. Only then does
   the gap hunter (`conport:sdd-gap-hunter`) run, on the corrected draft, and
   look for the unknown unknowns — the gaps of the design itself: what the goal
   needs that the draft does not cover, seams nobody owns, failure modes, the
   operational tail. A gap hunt over a draft that still holds factual errors
   spends its pass on what the review changes anyway, and the review's edits
   can open new gaps. Give each of them the path
   `.superpowers/drafts/<date>-<topic>-design.md` as its scope and the goal
   as the user stated it — never a goal taken from the draft they check — and
   put their findings into the draft.

   The gap hunt of the draft checks the draft against the problem as the user
   set it, not against the draft's own account of its goal. Its inputs are the
   user's request in the user's words, the points agreed while brainstorming,
   and the path of every artifact the user approved for this design — a
   prototype, a mockup, an example, a screenshot. Each element of an approved
   artifact (a screen, a panel, a label, a motion, the data it shows) is
   either covered by a line of the draft or dropped with the user's word,
   which the draft records; an element neither covered nor dropped is a
   Blocker. A design with an approved prototype says in the draft that the
   prototype is the reference the build is accepted against, so the reviews
   and the end gap hunt of the epic read it beside the spec.
3. **Approval.** The user reads and approves the draft with the findings in it.
4. **Upload the spec, once.**
   `npx -y conport@^0.17.0 documents upload <draft> --doc-type spec --tags awaiting-plan`
   → `doc-N`. Delete the draft. The tag `awaiting-plan` says the spec waits
   for its plan; no epic is created now — the import of the plan creates the
   epic (step 5). When the design started from an idea task, link the spec to
   it:
   `link_items(project=<project>, source_type='doc', source_id=N, target_type='task', target_id=<the idea task>, relationship='clarifies')`
   — and close the idea task with a resolution naming the spec, since the work
   of the design is done:
   `update_task(project=<project>, task_id=<the idea task>, status='DONE', resolution='Spec doc-N')`.
   Until the plan, the spec is not edited; if it must be, edit it with
   ConPort's block tools (`update_block`, `insert_block`, an `amend` change).
   For a local copy run `npx -y conport@^0.17.0 documents get doc-N` →
   `.superpowers/docs/doc-N.md`. Then ask the person one question:

   ```
   Writing the plan means building right after it. Plan and build now?
   ```

   No — the session ends here, and the spec waits with its tag for its plan.
   Yes — step 5 in this session, and on from the import into the execution of
   the epic it creates.
5. **Plan.** Write the plan draft to `.superpowers/drafts/<date>-<topic>.md` in
   the writing-plans format (`### Task N: <title>`). After the user approves it,
   ask the person which milestone the epic goes into, naming the open
   milestones by the project's roadmap rules, then:
   `npx -y conport@^0.17.0 plan import <draft> --spec doc-N --milestone <id>`
   — `<id>` is that milestone, and the import of the plan creates the epic: it
   writes the `plan` document, the epic in that milestone with the spec and
   the plan linked to it by `clarifies`, the epic's tasks, and takes the tag
   `awaiting-plan` off the spec. A spec that already clarifies an epic — one
   made with its spec before this flow — is refused with `spec_has_epic`,
   which names that epic: import into it with
   `npx -y conport@^0.17.0 plan import <draft> --spec doc-N --epic <id>`, which
   takes the tag off too. A plan with no design behind it has no spec:
   `npx -y conport@^0.17.0 plan import <draft> [--milestone <id>]` creates the
   `plan` document, the epic and its tasks — attach that epic to a milestone
   by the project's roadmap rules. Delete the draft and the
   `<draft>.conport.json` that `plan import` wrote beside it.

   Every `### Task N:` section carries two lines: `**Goal:** <one sentence>`
   and `**Acceptance:** <criterion>`; the criterion may continue as a list
   directly below that line. `plan import` builds a new task's description
   from these two lines and refuses, before writing anything, a section that
   would create a task without them. The terminal finish section needs neither.
   In a project of several roots every task section also carries, right under
   its heading, `**Root:** <root>`: the root whose repository the task
   changes, `**Root:** none` for a task that changes none of them; the Final
   review section carries none. `plan import` refuses, before writing
   anything, a section without the line, a root the project lacks and a root
   on the Final review.

   The plan, like the spec, names no version number: a task that changes a
   versioned unit says that the release of this epic raises it and writes its
   changes under `## Unreleased` of the unit's changelog, and the release step
   picks the number. A text the epic ships that runs a unit through a version
   range writes the range of the next release counted from the version the
   main branch has now; the release step brings it to the number it picks.

   The plan's last section is `### Task N: Final review`: the final whole-branch
   review and the last pass of `conport:sdd-gap-hunter` over the branch, and the
   one fix round of their findings, with its
   own `**Goal:**` and `**Acceptance:**` lines like any other section. The first
   `plan import` of a plan without it writes nothing and answers with one
   action: add a last section `### Task N: Final review` and import again. It
   files that task with a `requires` dependency on every other task of the plan,
   so it becomes ready only when the rest is closed, and the lead session runs
   it, never an implementer — the execution contract in the tail of the pulled
   plan names its journal entries. An epic whose plan was imported without the
   section is finished under the rule it started with.

   **Submit the portion of the spec.** Right after the import, before any task
   starts, submit what the spec says about the system as its portion of the
   project model — the section "PROJECT MODEL" of the conport skill holds the
   rules. The behaviour the spec describes — exchanges between participants,
   the life of one thing, a process with branches — goes in the same portion,
   as its `scenarios` (the part "Scenarios" of that section). Read the names
   of the model (`arch_names`, every page), the scenarios (`arch_scenarios`)
   and the blocks of the spec (`list_blocks` of `doc-N`), and write the portion
   with `"source": "doc-N"` to `.superpowers/drafts/<date>-<topic>-portion.json`.
   Before submitting it, review it in the order the part *The review of a
   document portion* of that section gives: build the
   reviewer's input with
   `npx -y conport@^0.17.0 arch review-input doc-N --portion .superpowers/drafts/<date>-<topic>-portion.json -o <dir outside the worktree>`,
   run the reviewer (`conport:model-reviewer` in Claude Code), resolve every
   finding, recheck once when something was fixed, and put the report into
   `review` of the portion. Then submit it:
   `arch_submit(project=<project>, portion=<the portion>)` or
   `npx -y conport@^0.17.0 arch submit .superpowers/drafts/<date>-<topic>-portion.json`.
   A refusal lists every error with its action: take them all and submit
   again — a part the spec introduces (a component, an interface, data or a
   setting) without an owner in the model is refused `part_without_owner`:
   claim `contains` to it from the entity that holds it. Delete the file and
   the input directory once the portion is accepted. If the spec is amended later, read the portion back with
   `arch_source`, bring it in line, review it again and submit it again.
6. **Execution.** `npx -y conport@^0.17.0 plan pull <epic>` →
   `.superpowers/plans/doc-M.md`. Superpowers SDD works with this file (its
   `task-brief`, `review-package` and `sdd-workspace` scripts take the plan
   file path). Briefs, reports, reviews and fixes are entries in the task's
   journal; stages are the `REVIEW` status. Keep the `<file>.conport.json`
   written next to the pulled plan: import and finish read it.

   **The lead session of the epic** — any session that leads it, whether it
   started from a panel, after the plan or in another client — takes the epic
   as its first thing:
   `update_task(project=<project>, task_id=<epic>, status='IN_PROGRESS')`, so
   every other session and panel sees the epic taken. It renews its lease
   after every closed task with an edit of the epic — the same call again;
   the server returns an epic left `IN_PROGRESS` without an edit for a day to
   `TODO`. Closing the epic, or returning it to `TODO` when the work stops,
   clears the mark.

   In a shared team that call is a take, and the epic's assignee is the person
   who leads it. When another person leads the epic, the server answers
   `task_assigned_to_other`: tell your person `the epic is led by <name>` (the
   email, else the handle) and take nothing over — `take_over=true` only on
   their word, which a launch with `npx -y conport@^0.17.0 prompt … --take-over`
   carries. A child of the epic assigned to another person is neither taken
   nor dispatched by the lead session: its assignee leads it in their own
   session from the epic branch and merges it into the epic branch.

   **An epic across roots.** In a project of several roots, each a git
   repository of its own, the branch `epic-<id>` is made only in the roots
   that hold tasks of the epic, each in a worktree of its own. The lead session
   works in the branch of its own root (the `--worktree` and `--base` of
   `npx -y conport@^0.17.0 prompt epic`), finds the repository of every other
   root with `npx -y conport@^0.17.0 root path <root>` and adds the branch
   there, cut from that root's default branch; a refusal `root_path_unknown`
   is a question to the person. A task works in the worktree of its root
   (`root` of the task): its branch is cut from `epic-<id>` of that root, its
   implementer and its fixer work there, its reviewer compares `BASE` and
   `HEAD` of that repository, and it merges into `epic-<id>` of that root
   after the checks of that repository; the final reviewer and the gap hunter
   take the list `(root, worktree, base)` of every root of the epic, the base
   of every other root being its default branch.

   A task that changes behaviour the spec describes changes the spec in the
   same task, with the block tools (`update_block`, `insert_block`), before
   the task is closed; its report names the blocks it changed. When the spec
   has a portion, the answer of the block tool carries `model_portion`: take
   its action in the same task; a stale portion is read with `arch_source`,
   brought in line with the blocks it names, reviewed and submitted again.

   **Dispatching a subagent.** A brief, a report, a review and a fix live in
   the task's journal, never in files: nothing is written under
   `.superpowers/sdd/`, and a dispatch names no file there. Wherever SDD says to
   write a brief file, a report file or a review package, do this instead:
   - **Brief.** Put the task's full text (`task-brief` prints it) and the
     context the subagent needs into one entry:
     `add_task_journal_entry(project=<project>, task_id=<N>, kind="brief", body=<the brief>)`.
   - **Dispatch.** The prompt is the task number and how to read its journal,
     and nothing else from the brief:

     ```
     Your task is task-<N> in the ConPort project <project>; the brief is in its journal.
     Read it: get_task_journal_entry(project=<project>, task_id=<N>, kind="brief").
     Earlier reports, reviews and fixes: list_task_journal(project=<project>, task_id=<N>, include_body=true)
     (when the answer has next_offset, call again with offset=next_offset).
     ```

     A reviewer gets, in addition, the two commits to diff: `BASE` and `HEAD`
     of the repository of the task's root, with its worktree (in a project of
     one root or none, the repository of the epic).
   - **The agent type.** In Claude Code dispatch the plugin's agents:
     `conport:sdd-implementer` for the implementation,
     `conport:sdd-task-reviewer` for a review, `conport:sdd-fixer` for a fix
     round, `conport:sdd-gap-hunter` for a gap hunt and
     `conport:sdd-final-reviewer` for the final review of the whole branch.
     The first three read the brief from the journal when the prompt points
     there and write their answer as the entry below; the last two hand their
     findings back in their answer.
   - **The subagent's answer** is an entry, written in full in `body`: the
     implementer's report `kind="report"`, the reviewer's verdict
     `kind="review"` with `verdict="approve"` or `verdict="changes_requested"`,
     the fixer's report `kind="fix"`. The entry moves the task: a report or a
     fix puts it in REVIEW (a report starts a TODO task first), a review that
     requests changes returns it to IN_PROGRESS for the next round. A report
     or a fix on a task already in REVIEW — the Minor findings of an approve
     fixed, a branch moved before the review — keeps it there, waiting for a
     new review. Without
     `author` the entry is signed by its role — `implementer` for a report or a
     fix, `reviewer` for a review — so a review never signs as the report's
     author. The subagent's final message is only the status and the entry's
     id.
   - **A closed task** refuses every entry with `journal_task_closed`: reopen
     the task, then write the entry.
7. **Editing the plan during the work.** `npx -y conport@^0.17.0 plan pull <epic>`
   → edit the pulled file above the line `<!-- conport-pull-tail -->` →
   `npx -y conport@^0.17.0 plan import <pulled file>` →
   `npx -y conport@^0.17.0 plan pull <epic>` again (it rewrites the tail with the terminal task under its new
   number) → continue SDD. Once execution has started, section numbers never
   change: a new section takes the next free number, and a section no longer
   needed is not removed from the plan — its task is set to `CANCELLED` in
   ConPort with a resolution. The SDD ledger and `task-brief` key on the
   section number. When `plan import` refuses because `<file>` and ConPort's
   plan have both changed since pull: move `<file>` aside to
   `<file>.mine.md`, run `npx -y conport@^0.17.0 plan pull <epic> -o <file>`,
   carry your edits over from `<file>.mine.md`, run `plan import` again.

   A finding is never a new section: it is a fix round (the section BACKLOG
   DISCIPLINE of the conport skill). A new section in an epic whose plan has
   started is a new task. A new task in an epic that has a plan is the
   exception: only new work the goal needs that no plan task and no fix round
   can hold, approved by the person. It goes through the hook, in this order:
   ask the person in one line why this is not a fix round and, in Claude Code,
   to reply `allow epic <N> in <project>` — the plugin's hook takes that reply
   and no other; after it,
   `add_task(project=<project>, parent_task_id=<epic>, title=<title>, description='Why not a fix round: …')`
   — the plugin's hook lets it through after the person's yes (elsewhere wait
   for an explicit yes in the chat); then `npx -y conport@^0.17.0 plan pull <epic>`,
   a section with the next free number and the marker
   `<!-- conport-task: <id> -->` of that task under its heading,
   `npx -y conport@^0.17.0 plan import <pulled file>`,
   `npx -y conport@^0.17.0 plan pull <epic>` again. `plan import` refuses a new
   section without a marker in an epic whose plan has started with
   `plan_section_needs_task` and one action: file the task with add_task first
   (the person approves it), then put its marker under the heading.
8. **Finish.** The final whole-branch review (`conport:sdd-final-reviewer`
   in Claude Code) is clean and its fixes are merged → the terminal task of
   the pulled plan → `superpowers-conport` in `finish` mode on the pulled plan
   file → on a `READY` verdict the epic is closed, then the release follows
   the conport skill's section "Epic in its own branch".

   The branch of the epic goes into the main branch with `git merge --no-ff`,
   never by a fast-forward: the facts of git date a change by the commit that
   brought it onto the first-parent line of the main branch, and a
   fast-forward lays the epic's own commits there with their earlier dates.

   In a project whose model has `code` sources (`arch_sources` lists them):
   once an epic that changed the code is merged, run
   `npx -y conport@^0.17.0 arch check` in the repository root on the main
   branch — there it also sends the facts of git. Then, for each debt
   `code_portion_stale` it brings, read the paths its `detail` names, bring
   the portion in line with the code with `arch_source` and submit it again —
   as it is when the model does not change. The debt sees files added,
   deleted and renamed, not what changed inside a file: when the epic changed
   what a unit is made of in its existing files, submit that portion again
   too. Each `code:` portion but a part portion introduces exactly one unit; a part portion
   `code:<unit>.<part>` introduces none and takes the unit of `code:<unit>`,
   and the server infers the owners of the parts a code portion introduces
   (`inferred_owners` of the answer). After the last submission run the check
   once more: a `code` portion newer than the check owes `check_stale`.

   In a project of several roots the release goes root by root: in each root,
   `git merge --no-ff epic-<id>` into its base and its own push, in the order
   the plan of the epic gives; then `npx -y conport@^0.17.0 arch check` in each
   root, as above, from the repository of that root; then, in each root, the
   branch `epic-<id>` deleted, locally and on the server, and its worktree
   removed.

## When the CLI fails

The CLI reads its API key from `CONPORT_API_KEY` in the environment, else
from `~/.config/conport/conport.key` — the key alone, one line — never from
the plugin's settings. When a `npx -y conport@^0.17.0 …` command fails with
`CONPORT_API_KEY is not set`, the one action is: put the key, and only it, in
`~/.config/conport/conport.key` and retry. A line about `~/.config/conport/.env`
or `conport.key` names its own action: do it and retry. When it fails with `No project specified`, or with
`CONPORT_PROJECT_ID is no longer read — set project_name in .conport.json to the project's handle or name`,
the one action is: pass `--project <handle>` — the `project` that `init`
returned — to the command and retry. When it says `<file>.conport.json names the project by a retired number`,
run the `plan pull` command that line gives. None of these is a reason to turn
the overlay off.

If the CLI does not run at all (no Node.js, no network, an old version), tell
the user in one line which command failed and why, and ask whether to turn the
overlay off for this work. With the user's consent,
set `plugins.superpowers` to `false` in `.conport.local.json` at the root of
the project (the personal file, so the team keeps the overlay): the
plugin then behaves as before — the `superpowers-conport` bridge with its
anchors, spec and plan files in git. Until the user agrees, keep the drafts in
`.superpowers/drafts/` and do not commit them under `docs/superpowers/`.
