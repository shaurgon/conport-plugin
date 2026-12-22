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
   `npx -y conport@^0.23.0 documents upload <draft> --doc-type spec --tags awaiting-plan`
   → `doc-N`. Delete the draft. The tag `awaiting-plan` says the spec waits
   for its plan; no epic is created now — the import of the plan creates the
   epic (step 5). When the design started from an idea task, link the spec to
   it:
   `link_items(project=<project>, source_type='doc', source_id=N, target_type='task', target_id=<the idea task>, relationship='clarifies')`
   — and close the idea task with a resolution naming the spec, since the work
   of the design is done:
   `update_task(project=<project>, task_id=<the idea task>, status='DONE', resolution='Spec doc-N')`.
   Until the plan, the spec is not edited; if it must be, edit it with
   ConPort's block tools (`update_block`, `insert_block`). Read the target
   or neighbour with `get_block` after `list_blocks`. If the hashes differ,
   select and read it again. Pass that read's `document_hash` as
   `expected_hash` to either write. A full clarification needs the raw
   copy's hash, `change_kind='amend'` and a reason. A changed claim needs
   a new spec linked with `supersedes`.
   For a local copy run `npx -y conport@^0.23.0 documents get doc-N` →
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
   `npx -y conport@^0.23.0 plan import <draft> --spec doc-N --milestone <id>`
   — `<id>` is that milestone, and the import of the plan creates the epic: it
   writes the `plan` document, the epic in that milestone with the spec and
   the plan linked to it by `clarifies`, the epic's tasks, and takes the tag
   `awaiting-plan` off the spec. A spec that already clarifies an epic — one
   made with its spec before this flow — is refused with `spec_has_epic`,
   which names that epic: import into it with
   `npx -y conport@^0.23.0 plan import <draft> --spec doc-N --epic <id>`, which
   takes the tag off too. Every import, including a retry or an edit after
   `plan pull`, first verifies a `spec` in the same project. It checks
   `--spec`, the epic's single linked spec, then the sidecar's `spec_doc_id`
   in that order. On `spec_required` nothing changes. For an existing epic
   link the spec to it with `clarifies` and retry. For a new one use the
   retry command with the original project and team, spec and milestone.
   Success also links `plan -derived_from-> spec` and the plan to each task
   with `clarifies` and description `Task N`. After an interrupted import
   follow step 7 before resuming. Only after success delete the draft and the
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

   **Submit the portion of the spec.** This is ordinary delivery after import.
   It requires neither model leadership nor a lease.
   When reusing a spec, read its model_role
   first. If it is none or history, restore structure with a metadata-only
   update_document and verify the returned role. Rebuild the portion from the
   current blocks, including its scenarios, review it and submit it before
   starting any tasks. Restoring the role alone does not restore withdrawn work.

   Right after the import, before any task starts, submit what the spec says
   about the system as its portion of the project model. Follow the rules in
   "PROJECT MODEL" of the conport skill.
   The behaviour the spec describes — exchanges between participants,
   the life of one thing, a process with branches — goes in the same portion,
   as its `scenarios` (the part "Scenarios" of that section). Read the names
   of the model (`arch_names`, every page), the scenarios (`arch_scenarios`)
   and the blocks of the spec (`list_blocks` of `doc-N`), and write the portion
   with `"source": "doc-N"` to `.superpowers/drafts/<date>-<topic>-portion.json`.
   Before submitting it, review it in the order the part *The review of a
   document portion* of that section gives: build the
   reviewer's input with
   `npx -y conport@^0.23.0 arch review-input doc-N --portion .superpowers/drafts/<date>-<topic>-portion.json -o <dir outside the worktree>`,
   run the reviewer (`conport:model-reviewer` in Claude Code), resolve every
   finding, recheck once when something was fixed, and put the report into
   `review` of the portion. Then submit it:
   `arch_submit(project=<project>, portion=<the portion>)` or
   `npx -y conport@^0.23.0 arch submit .superpowers/drafts/<date>-<topic>-portion.json`.
   A refusal lists every error with its action: take them all and submit
   again — a part the spec introduces (a component, an interface, data or a
   setting) without an owner in the model is refused `part_without_owner`:
   claim `contains` to it from the entity that holds it. Delete the file and
   the input directory once the portion is accepted. If the spec is amended later, read the portion back with
   `arch_source`, bring it in line, review it again and submit it again.
6. **Execution.** `npx -y conport@^0.23.0 plan pull <epic>` →
   `.superpowers/plans/doc-M.md`. Use the pulled plan with `task-brief`.
   Keep the adjacent `<file>.conport.json` for import and finish. The task
   journal holds briefs, reports, reviews and fixes. Check the task's status
   and round in ConPort.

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
   their word, which a launch with `npx -y conport@^0.23.0 prompt … --take-over`
   carries. A child of the epic assigned to another person is neither taken
   nor dispatched by the lead session: its assignee leads it in their own
   session from the epic branch and merges it into the epic branch.

   **An epic across roots.** In a project of several roots, each a git
   repository of its own, the branch `epic-<id>` is made only in the roots
   that hold tasks of the epic, each in a worktree of its own. The lead session
   works in the branch of its own root (the `--worktree` and `--base` of
   `npx -y conport@^0.23.0 prompt epic`), finds the repository of every other
   root with `npx -y conport@^0.23.0 root path <root>` and adds the branch
   there, cut from that root's default branch; a refusal `root_path_unknown`
   is a question to the person. A task works in the worktree of its root
   (`root` of the task): its branch is cut from `epic-<id>` of that root, its
   implementer and its fixer work there, its reviewer compares `BASE` and
   `HEAD` of that repository on first review (`FIX_BASE` and `HEAD` on
   re-review), and it merges into `epic-<id>` of that root
   after the checks of that repository; the final reviewer and the gap hunter
   take the list `(root, worktree, base)` of every root of the epic, the base
   of every other root being its default branch.

   A task that changes behaviour the spec describes changes the spec in the
   same task, with the block tools (`update_block`, `insert_block`), before
   the task is closed; its report names the blocks it changed. Include
   step 4's source read and `expected_hash` rule in each implementation
   and fix brief. For known consecutive edits use the previous result's
   `document_hash`. Rebuild on a fresh read after `document_changed`.
   Check uncertain writes against raw text before continuing. On
   `expected_hash_missing` report the unprotected write and stop until
   forwarding is fixed. Updating your portion after your edit is ordinary
   delivery without a lease. If the block tool returns `model_portion`, take
   its action in the same task. Read a stale portion with `arch_source`,
   bring it in line with the blocks it names, review and submit it again.

   **Dispatching a subagent.** For an ordinary task use Orca only when the
   lead has chosen to dispatch through Orca. Opening a panel or terminal
   makes no such choice. Otherwise use ordinary dispatch. Give one role to
   one worker at a time per task. Project rules and the assignment take precedence
   over standing role procedures. Workers use `init(questions=false)`,
   start no workers and leave task closure and integration to the lead and
   authorized participants. Keep all work records in the journal. Pass no
   brief text, report path, answer schema or `.superpowers/sdd/` package.

   **Prepare once.** Check the project handle P, child task N, dependencies,
   assignee, status and expected round R before dispatch. For repository
   work wait for confirmation that the required base tip is in the epic
   branch. Cut the task branch from it in the task's root and give it a
   separate worktree. There, before the first task commit, read
   `git rev-parse HEAD`. Begin the original brief with these lines.

   ```text
   ROOT=<task root name>
   BASE=<full SHA at the branch point>
   ```

   Check the root against the task. Use `ROOT=.` for one unnamed repository.
   For work with no repository changes and no branch use only `ROOT=none`.
   Skip branch creation, SHA reads, BASE, HEAD and branch instructions
   throughout. Give the reviewer the subject to check in W in place of a
   range. Keep BRIEF on reviews. Missing boundaries on code work are a stop.

   Leave a blank line after every header, then write Markdown. Use one
   unindented line per key, no spaces around `=`, full commit IDs and
   positive decimal journal IDs. Replace angle brackets. Include the whole
   plan section, acceptance criteria, context, required checks and role
   signatures in the brief. Save B from
   `add_task_journal_entry(project=<project>, task_id=<N>, kind="brief", body=<the brief>)`.
   Take the task into IN_PROGRESS before sending it. On continuation reuse
   that worktree and B, even if a later brief exists for the reviewer.
   Resolve an ambiguous B before proceeding.

   **The agent type.** In ordinary Claude Code dispatch use the selected
   `conport:sdd-implementer` and an independent `conport:sdd-task-reviewer`.
   Continue the implementer for fixes, using `conport:sdd-fixer` only if
   that session was lost. Other clients give their subagent the procedure
   from `conport agent implementer` (also for fixes) or `conport agent reviewer`.
   The lead retains Final review under its existing procedure, including
   fixes. Never assign that task to an ordinary implementer. In Claude Code
   use `conport:sdd-gap-hunter` for a gap hunt and
   `conport:sdd-final-reviewer` for the final review of the whole branch.
   Both return findings in their answers.

   **Ordinary dispatch.** Send P, N, R, the role, constraints, one action
   below and `npx -y conport@^0.23.0 journal get --task N --entry B -p P`.
   Include the reviewer instructions under *Review boundaries* below in
   every review assignment. Both modes use the same status and round checks.
   Require `HEAD=<full result SHA>` first on report and fix. Require
   `BRIEF=<B>` then `HEAD=<TO>` on separate lines on review. Omit DISPATCH.
   For `ROOT=none` omit HEAD and keep BRIEF. Return status and entry ID.

   **Orca dispatch.** Replace the ordinary launch for that role. Send the
   filled form through `orca orchestration worker-start --spec-file -`
   with the selected agent and existing worktree for the implementer in
   IN_PROGRESS and separately for an independent reviewer in REVIEW.
   Continue the same implementer even after worker_done. For a fix send
   the form with the same B and the review ID V through
   `orca orchestration send --to dispatch:<id исполнителя> --type handoff --subject 'Исправления' --body-file -`.
   No second worker-start for a fix or `--keep-open`. If continuation fails,
   stop and agree on a replacement. After `changes_requested` in round R
   wait for IN_PROGRESS in R+1 and put that new round in the assignment.
   A Minor fix after approval or a fresh report after a branch move before
   first review continues the implementer in REVIEW in the same round.
   Neither requires another take. Both require fresh review.

   ```text
   <P> task-<N> · <ROLE> · brief <B> · round <R>
   <CLI> agent <PROCEDURE>
   <CLI> journal get --task <N> --entry <B> -p <P>
   Работай в выданной копии. Не бери задачу повторно, не создавай вторую копию, не закрывай задачу.
   <RULES>
   <ACTION>
   Запиши один <KIND> в журнал этой задачи через MCP или stdin. Начни запись так.
   DISPATCH=<ID из поручения Orca>
   <RESULT>
   Отдельной строкой в worker_done передай ENTRY=<ID записи>.
   ```

   Use the lead's CLI invocation (keep the exact version from a generated
   prompt, otherwise `npx -y conport@^0.23.0`). Always fill RULES with the
   project's Git, check and response language constraints. For a reviewer
   also put the applicable reviewer instructions from *Review boundaries*
   below in RULES.

   Include these worker instructions in RULES for every role. Call `init`
   with `questions=false`. Do not delegate. Even on continuation, use the
   current preamble's Orca task ID for `--task-id` and dispatch ID for
   DISPATCH and `--dispatch-id`. Never substitute N or the handoff address.
   Sign as directed in B and pass the verdict separately for review.
   Leave a blank line after the headers. After a lost reply check the
   journal for the dispatch and content before retrying. Verify the saved
   ID and send `ENTRY=<E>` on its own line in one worker_done. Report any
   `move_refused` with that ID. Without a confirmed entry report the
   blocker to the lead and claim no result.

   Select one row.

   | ROLE | PROCEDURE | KIND | ACTION |
   |---|---|---|---|
   | implementer | implementer | report | “Выполни бриф, перечисли изменения и проверки, укажи ветку и полный HEAD.” |
   | reviewer | reviewer | review | “Прочитай запись №`<W>`. Проверь в корне `<ROOT>` только `<FROM>..<TO>`. Запиши проверенный HEAD, номер брифа и вердикт approve или changes_requested с обоснованием.” |
   | fixer | implementer | fix | “Прочитай ревью №`<V>`. Исправь каждую находку, опиши проверку каждой правки и укажи новый полный HEAD.” |

   For the second report before first review replace ACTION with
   `Опиши результат переноса ветки, состав изменений и новый полный HEAD.`
   This only requests a report. On re-review append
   `Сверь исправления с ревью №<V>.` Read W and V by replacing B in `--entry`.
   Apply the `ROOT=none` omissions to ACTION and RESULT too.

   **The subagent's answer** is one journal entry. For Orca start with
   DISPATCH from the current preamble, including on continuation. Use that
   preamble's Orca task ID for `--task-id` and its dispatch ID for
   `--dispatch-id`. Never substitute N or the handoff address. Use these
   headers for repository work. The server treats them as text.

   For report and fix the implementer reads the actual SHA after committing.

   ```text
   DISPATCH=<current dispatch.id>
   HEAD=<full result SHA>
   ```

   For review supply B and TO. The reviewer verifies TO and uses their own
   dispatch, even when the report already names a dispatch.

   ```text
   DISPATCH=<current reviewer dispatch.id>
   BRIEF=<B>
   HEAD=<TO>
   ```

   In the form, RESULT is everything after the DISPATCH line of the
   corresponding header. Only work assigned to the implementer or fixer
   may change the tree. The reviewer writes only the verdict entry.

   Sign as directed in B. Write the full body once through
   `add_task_journal_entry(project=<project>, task_id=<N>, kind=<kind>, author=<signature>, body=<body>)`
   or stdin, for example
   `npx -y conport@^0.23.0 journal add --task N --kind review --verdict changes_requested --author "reviewer:$AGENT" --body-file - -p P`.
   Only a review takes the separate `verdict` argument (`approve` or
   `changes_requested`). Explain the verdict and findings in the body.
   On a lost response check the journal for this assignment and content
   before retrying. Another call can duplicate a delivered entry.
   In Orca verify the returned ID E and include `ENTRY=<E>` on its own
   line in the single worker_done for this assignment, alongside the
   required outcome details. A continuation has its own ENTRY. Report
   `move_refused` with the saved ID. Without a confirmed entry report the
   blocker to the lead and never claim delivery or invent an ID.

   **Review boundaries.** W is the latest verified report or fix matching
   the assignment and submitted tip. Stop for any unverified addendum.
   On first review use the original brief B. A reviewer gets, in addition,
   the two commits to diff: `BASE` and `HEAD` of the repository of the task's root,
   with its worktree. Give W and `BASE..HEAD`. After a branch move verify
   both reports against their assignments and use the second as W. The
   first report's tip is never FIX_BASE.

   For fixes give B, W, the immediately preceding review V that prompted
   W, and only `FIX_BASE..HEAD`. Read FIX_BASE from the checked HEAD in V,
   including after an addendum clears the verdict summary. Use the HEAD
   of fix W on the right. Check every finding and regressions in that diff.
   This applies to both the next round after requested changes and the
   same round after Minor fixes.

   FROM is BASE or FIX_BASE as above. TO is the HEAD recorded in W.
   The lead must run the checks below before dispatch and send the
   applicable instructions in full, with entry IDs and, for repository
   work, both bounds and any confirmation from the branch mover. The
   reviewer may have no copy of this overlay.

   - **Reviewer instructions for repository work.** Immediately before
     recording a verdict, recheck the task root and original brief B.
     Verify FROM against BASE in B or the reviewed HEAD in V for a fix.
     Verify TO against HEAD in W and stop for any later addendum.
     In the task worktree require `git rev-parse HEAD` to equal TO,
     `git merge-base --is-ancestor <FROM> <TO>` to succeed and
     `git rev-list --count <FROM>..<TO>` to be positive. Compare the
     commits and changed files with the reports and any branch move
     confirmation. Even with a valid ancestor, another wave's commits
     invalidate the range. If the tip moved, evidence is missing or any
     check fails, stop without a verdict and ask the lead to clarify.
   - **Reviewer instructions for `ROOT=none`.** Check the assigned subject
     in W against B and, for fixes, V. Check for superseding entries before
     the verdict. Skip all Git checks. Stop and ask the lead about any
     uncertainty over which work to review.

   Keep dispatch and acceptance on hold for any discrepancy. Clarify with
   the implementer and whoever moved the branch. Never guess from `--base`,
   main, the current epic tip, an unchecked report or the latest brief.

   **Recover an Orca result.** On restart use
   `npx -y conport@^0.23.0 epic show <epic> -p P` for the current cards.
   It neither consumes messages nor verifies workers, Git or CI.
   For an open task without a new entry, run `orca orchestration worker-list --run <run> --json --full`. For each unfinished dispatch read `orca orchestration brief --dispatch <id>` and match the preamble `<P> task-<N> · <ROLE> · brief <B> · round <R>`. If no match or several, clarify with participants before dispatching again.
   For each notification apply these checks in order. Stop at the first outcome.

   1. Check message and action history. Skip an already handled assignment
      with the same ENTRY and outcome silently even on an unchanged card.
      Treat a continuation with a new assignment and ENTRY separately.
      Resolve contradictory messages or unknown prior handling first.
   2. For `failed`, unknown outcome, unconfirmed ENTRY or `move_refused`,
      investigate only, even with an approval. Preserve any saved entry.
      An inline ENTRY is unconfirmed. Investigate only.
   3. For a new `succeeded` take the dispatch from worker_done or DISPATCH.
      Read `orca orchestration brief --dispatch <id>` and
      `orca orchestration worker-show --dispatch <id> --json --full`.
      Match the full assignment, receipt, dispatch ID and recipient. For a
      continuation also match its message back to the original implementer.
      Recover P, N, B, role, R, W, V and bounds as applicable. Read E by
      `npx -y conport@^0.23.0 journal get --task N --entry E -p P` and
      B and referenced entries by ID, or use
      `get_task_journal_entry(project=<project>, task_id=<N>, entry_id=<E>)`.
      Match DISPATCH, kind, signature, round, work tip and review BRIEF and
      HEAD. Check both recipients and session reuse through the assignment
      history. Never continue the author as reviewer or the reviewer as
      fixer, even under a different signature. Agent type, author, terminal,
      runId or dispatch alone cannot establish independence. Orca cannot
      guarantee session identity. For missing history or any mismatch stop
      acceptance and clarify with participants. If independence remains
      unconfirmed require independent review.
   4. Read a fresh task card and all entries including addenda with
      `list_task_journal(project=<project>, task_id=<N>, include_body=true)`,
      following `offset=next_offset` until exhausted, or
      `npx -y conport@^0.23.0 journal get --task N -p P`. Silently skip a late
      result if verified history supersedes E or explains a later state.
      Otherwise require REVIEW in entry round R after report or fix with
      no current verdict, REVIEW R with current `approve` after approval,
      or IN_PROGRESS R+1 after `changes_requested` in R. A current verdict
      must match the card's round and survive all addenda. Investigate any
      unexplained discrepancy first, including after a lost response.
   5. Only now suggest one step. For another or former assignee or an
      unconfirmed match on an assigned task give only `wait_assignee`.
      Otherwise suggest `review` after report or fix, `fix` after requested
      changes or `accept` after current approval. Nothing in worker_done
      triggers a write, transition, dispatch or merge.

   **Integration.** Repository Git rules bind lead and worker in both
   modes, including Final review fixes and release. For a reserved step
   give the authorized participant project, epic number, root, source and
   target branches, expected tip and required checks. Wait for confirmation
   even when Merge instructs the lead to act. Before closing a merged task
   verify that the reviewed tip reached the epic branch and all required
   checks passed. Record the actual merge commit and results in that task's
   `resolution`. On conflict, failure or missing confirmation keep it open
   and retain the worktree. Remove it only after closure if permitted.
   Recover the integration result of the epic itself as described in
   *Epic in its own branch*. Never reopen a closed child to log it.
7. **Editing the plan during the work.** `npx -y conport@^0.23.0 plan pull <epic>`
   → edit the pulled file above the line `<!-- conport-pull-tail -->` →
   `npx -y conport@^0.23.0 plan import <pulled file>` →
   `npx -y conport@^0.23.0 plan pull <epic>` again (it rewrites the tail with the terminal task under its new
   number) → continue SDD. Once execution has started, section numbers never
   change: a new section takes the next free number, and a section no longer
   needed is not removed from the plan — its task is set to `CANCELLED` in
   ConPort with a resolution. The SDD ledger and `task-brief` key on the
   section number.

   **Recovery.** Keep `<file>.conport.json` with its `document_hash`.
   After an interruption or late conflict preserve any `partial` record
   and check raw text, task markers, tasks and links against it. Stop if
   the goal is met. Reuse existing numbers and fill only the gaps. Never
   replay an uncertain write. If the plan diverged or the base cannot be
   verified, save the sidecar and move `<file>` aside to `<file>.mine.md`,
   run `npx -y conport@^0.23.0 plan pull <epic> -o <file>`,
   carry only outstanding edits over from `<file>.mine.md`, then run
   `npx -y conport@^0.23.0 plan import <file>` again in the same project and team.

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
   for an explicit yes in the chat); then `npx -y conport@^0.23.0 plan pull <epic>`,
   a section with the next free number and the marker
   `<!-- conport-task: <id> -->` of that task under its heading,
   `npx -y conport@^0.23.0 plan import <pulled file>`,
   `npx -y conport@^0.23.0 plan pull <epic>` again. `plan import` refuses a new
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
   `npx -y conport@^0.23.0 arch check` in the repository root on the main
   branch — there it also sends the facts of git. This mandatory delivery
   check requires no lease. For `code_portion_stale`, only the model lead
   uses `arch_debt` to take the revision before reading
   paths for repair. Follow [Reserving a repair](model-debts.md#reserving-a-repair)
   through renewals, local edits, review and recovery. Renew immediately
   before and after each review and recheck. Keep the token with the lead.
   Under that lease
   read the paths in `detail`, update the portion from `arch_source` and submit it again —
   as it is when the model does not change. The debt sees files added,
   deleted and renamed, not what changed inside a file: when the epic changed
   what a unit is made of in its existing files, submit that portion again
   too. Each `code:` portion but a part portion introduces exactly one unit; a part portion
   `code:<unit>.<part>` introduces none and takes the unit of `code:<unit>`,
   and the server infers the owners of the parts a code portion introduces
   (`inferred_owners` of the answer). After the last submission run the check
   once more as part of delivery. For work prompted by `check_stale`,
   take a fresh lease and use `npx -y conport@^0.23.0 arch check --lease-file <path>`.

   In a project of several roots the release goes root by root: in each root,
   `git merge --no-ff epic-<id>` into its base and its own push, in the order
   the plan of the epic gives; then `npx -y conport@^0.23.0 arch check` in each
   root, as above, from the repository of that root; then, in each root, the
   branch `epic-<id>` deleted, locally and on the server, and its worktree
   removed.

## When the CLI fails

The CLI reads its API key from `CONPORT_API_KEY` in the environment, else
from `~/.config/conport/conport.key` — the key alone, one line — never from
the plugin's settings. When a `npx -y conport@^0.23.0 …` command fails with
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
