---
name: superpowers-conport
description: "Use when superpowers brainstorming/writing-plans produced a design.md + plan.md and the work needs to land in ConPort as a spec doc + epic + tasks. Use when such a plan has been executed and the final whole-branch review is clean, and the work is about to be declared finished — finish mode audits the plan's epic and prints a release-readiness verdict. Idempotent via inline HTML-comment anchors written back into the source files."
metadata:
  version: 28.1.0
---

# superpowers-conport — Bridge

Imports superpowers brainstorming + writing-plans output into ConPort. Manual trigger; idempotent via inline HTML-comment anchors.

## When to use

User finished `superpowers:brainstorming` and `superpowers:writing-plans`, has `docs/superpowers/specs/<date>-<topic>-design.md` and (usually) `docs/superpowers/plans/<date>-<topic>.md`, and wants the work to live in ConPort as a spec doc + epic + tasks.

Also: the user re-ran the bridge after editing the source files and expects the corresponding ConPort entities to be updated, not duplicated.

Also: every task of the plan is done, the final whole-branch review has come back clean and
its fixes are merged, and the agent is about to declare the work finished — call the bridge
in `finish` mode for the release verdict before handing over to
`superpowers:finishing-a-development-branch`.

## Modes

| Invocation | Mode | What it does |
|---|---|---|
| default mode | `import` | With the overlay, print the CLI command. Otherwise import a confirmed pair or an explicitly requested spec alone. |
| argument `finish` | `finish` | read-only audit of the plan's epic; prints a release verdict, writes nothing |

`finish` is the plan's terminal step (see step 4.5) — the last thing done on the plan, run
by the controller itself. In SDD's own order it belongs **after** the final whole-branch
review is clean and its fixes are merged, and **before**
`superpowers:finishing-a-development-branch`: that is, inside SDD's Finish step, ahead of
the workspace deletion that step performs.

SDD's task loop, however, reaches the terminal block earlier than that — the block is an
ordinary plan task, so a todo is created for it at setup and the loop offers it while
"more tasks remain" is still true; the branch to the final review is taken only once no
task is left. The block therefore carries its own ordering gate in its body: reached
early, it is left open and the controller goes on to the final whole-branch review first.
The gate has to live in the body because that body is all the controller sees — `task-brief`
hands it the block and nothing else, and this table is not read at that moment.

## Overlay mode

A project may keep its specs and plans in ConPort instead of in git — the ConPort
Superpowers overlay (see the **Superpowers overlay** block of the **conport** skill). Check
it before anything else, in either mode. The overlay is on when `plugins.superpowers` is
`true` in the project's settings, read as the conport skill says: `.conport.json` at the root
of the current worktree (`git rev-parse --show-toplevel`; outside git, the current directory),
with `.conport.local.json` over it — that one from the root of the current worktree, else from
the root of the main worktree (the parent of `git rev-parse --git-common-dir`). The old switch
in `.superpowers/config.json` is no longer read. Anything else — `false`, no
`plugins.superpowers` in either file, another value, an unreadable `.conport.json` or
`.conport.local.json` — means the overlay is off, silently — and with
the overlay off every
section of this skill applies exactly as written, untouched by this one, with one
exception: `finish` picks its route by the input file whatever the switch says (below). The
switch never picks `finish`'s route; it decides what `import` does and, for `finish`, which
command the prescriptions on the anchor route name and which file is the default input (see
`## Inputs`).

**`import` with the overlay on writes nothing** — no ConPort call, no file edit, no anchor.
The plan goes into ConPort through the CLI, which owns that step, so the bridge answers
with that single action and stops:

```
npx -y conport@^0.21.0 plan import <plan> --spec doc-N --milestone <id> -p <project> [--team-id <team>]
```

`<plan>` is the plan draft the bridge was invoked on (`<plan_path>`); `doc-N` is the
ConPort document of the approved spec, the one `documents upload … --tags awaiting-plan`
returned; `<id>` is the milestone of the epic, chosen with the person by the project's
roadmap rules — the import of the plan creates the epic. Substitute the supplied
path and numbers, leaving a placeholder for each unknown value. Look up or
create nothing here. A spec that already
clarifies an epic is refused by the import with `spec_has_epic`, which names the epic to pass
as `--epic <id>` instead of `--milestone <id>`.

In this and every CLI prescription below, preserve the original project and team.
Use the supplied project before the local settings. For a team-prefixed
address put the project part in `-p` and the team in `--team-id`, preserving
an explicit team flag. Keep unknown values as placeholders. Omit the
optional team argument when no team was specified and never print the square
brackets. Shell-quote each substituted value as one argument, including a path
with spaces or apostrophes. Repeat the same command on retry. Stop before step 1,
including `init`. Only the subsequent CLI run checks the spec, can refuse with
`spec_required` and can return a plan number and write `plan -derived_from-> spec`.

**`finish` picks its route by the input file, with the overlay on or off** — never by the
switch: a plan imported by this bridge before the overlay was turned on stays on disk while
its epic is open, and it has no sidecar to read; a plan pulled through the CLI carries no
anchors, and it keeps its sidecar after the overlay is turned off.

| Input file | Route |
|---|---|
| has a sidecar `<plan_path>.conport.json`, or lies under `.superpowers/plans/` | **pulled route** — the overlay inputs below |
| no sidecar, outside `.superpowers/plans/`, carries a `conport-epic` anchor (outside fenced code) | **anchor route** — `## Mode: finish` exactly as written, anchors and all |
| neither | anchor route — its no-epic-anchor report |

The bridge's `import` is never the answer on the pulled route, whatever the switch: the
pulled plan's epic exists, and the bridge, finding no anchors, would start a second one. It
is never the answer on the anchor route with the overlay on either, because it writes
nothing then. On the anchor route the overlay changes only the prescriptions that would name
it: the missing-tasks item (last bullet below), and the no-epic-anchor report and the
no-project case, which both prescribe `npx -y conport@^0.21.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>]`
directly, then re-run `finish` on the file `plan pull` writes (see `### Sources` and
`### Output — no epic anchor`). On the anchor route with the overlay off, the bridge's
`import` stays the answer, as written in `## Mode: finish`.

**Pulled route.** The input is the file `plan pull` wrote (by default
`.superpowers/plans/doc-<P>.md`, where `doc-<P>` is the plan document). It is the plan body
with a `<!-- conport-task: T -->` marker under each section heading, then a tail that starts
at the line `<!-- conport-pull-tail -->` and holds the execution contract and the terminal
"ConPort finish" task with `<!-- conport-finish -->`. Next to it lies the sidecar
`<plan_path>.conport.json`. The audit differs from the one in `## Mode: finish` in these
inputs only, taken in this order:

- **The sidecar is read first** — it is local, so it is read before any ConPort call. A
  sidecar that is missing, unreadable or carries no `epic_id` leaves the audit with no
  subject: RELEASE BLOCKED with the single action `npx -y conport@^0.21.0 plan pull …`, reported
  by `### Output — no sidecar`, and nothing else is checked. It is never read as "nothing left
  to close".
- **Then the project.** Use the session context as in step 1. If session startup
  reported no such project or the verified handle differs from the sidecar's
  `project`, report RELEASE BLOCKED naming both (see `### Sources`). A sidecar
  whose `project` is a string of digits was written by an earlier CLI: RELEASE BLOCKED with
  the single action `npx -y conport@^0.21.0 plan pull <epic_id> -o <plan_path>`.
- **Epic and spec come from the sidecar.** `epic_id` replaces the `conport-epic` anchor and
  `spec_doc_id` replaces the `conport-spec` anchor of the paired design file; no design file
  is read. A sidecar whose `spec_doc_id` is absent or null omits the spec header line,
  exactly as a design file without the anchor does.
- **Sections are matched by the markers in the pulled file.** The split, the fence masking
  and the terminal-block exclusion are those of step 4, run over the text above
  `<!-- conport-pull-tail -->`; nothing at or below that line is a plan section. A section's
  marker is the `<!-- conport-task: T -->` line under its heading, with only blank lines
  between them. A section with no marker, and a marker whose task is not on the listing,
  are plan tasks that never reached ConPort, as in `### Sources`.
- **Missing tasks are answered by the CLI, not by the bridge's import** — on the pulled
  route always, and on the anchor route when the overlay is on.
  Wherever the audit would prescribe the bridge's import for plan tasks absent from the epic
  `<M>`, it prescribes instead: `npx -y conport@^0.21.0 plan import <plan_path> --epic <M> -p <project> [--team-id <team>]`, then
  `npx -y conport@^0.21.0 plan pull <M> -p <project> [--team-id <team>]`, then re-run `finish` on the pulled file. `--epic` keeps
  the tasks on the epic being audited; without it a plan never imported through the CLI
  would start a new epic. This still requires a verified spec. If the epic
  has none and the sidecar cannot supply one, `spec_required` tells the person
  to link the spec to the epic with `clarifies` and retry.

Everything else — the listing, the ledger, the open-task and candidate rules, the verdicts —
is the audit of `## Mode: finish` unchanged.

## Inputs

- **Import without the overlay.** Before step 1 read both files. Two explicit
  paths `<plan_path>` and `<spec_path>` are the person's pair. With one path,
  require exactly one matching sibling pair `plans/<name>.md` and
  `specs/<name>-design.md` under the same directory. Ignore modification times.
  Check any `**Spec:**` or `**Спека:**` header outside fences against the chosen
  design by path or, for a document reference, its verified anchor in step 2.
  With neither path, a missing or ambiguous pair, a contradictory reference
  or a failed identity check, write nothing and say only
  “Спека этого плана не подтверждена. Повторите импорт с явно указанными файлами плана и его спеки”.
- **Spec alone.** If the person explicitly requests just the design, read
  `<spec_path>` and run steps 1, 2 and 6 only. Never fall back to this mode
  after a failed plan import.
- For `finish` without the overlay take the supplied plan or its unique match
  from the design, asking for the plan path if unclear. A missing design does
  not prevent the read-only audit of a historical plan.
- Overlay on (see `## Overlay mode`): `finish` takes `<plan_path>` as given, and with no path
  given the newest `.superpowers/plans/*.md` by mtime — never a plan derived from
  `docs/superpowers/specs/`; with no path given and no `.superpowers/plans/*.md` on disk, ask
  the user for the plan path. `import` with no path given prints the `<plan>` placeholder in
  its answer.
- On the pulled route (see `## Overlay mode`), with the overlay on or off, `<spec_path>` is
  not used.

## Version numbers in the spec and the plan

A spec and a plan say which units the release of this epic raises ("the release of this epic
raises the CLI and the plugin"); each names no version number of a unit. The release step
picks the number, after the merge into the main branch, by the release rules of the
**conport-roadmap** skill: specs written side by side do not know which of them ships first,
and each would claim the same next number. Before step 2 of `import`, read the input files for a
version a unit is to ship as; when one names it, tell the user in one line which lines do,
and ask for a corrected draft saying "the release of this epic raises <unit>".
Stop without editing either file.

## Flow

### 1. Resolve ConPort project

Use the **conport** skill's session-start context. Neither `import` nor `finish`
calls `init`, even with `questions=false`. It can update gap state even when
it issues no questions. Session setup is separate from the bridge.

Read the configured address and its source as in *Step 1* of **conport**.
With hooks use `ConPort project: <name> (from <source>)`. Without hooks read
`project_name` of `.conport.json` at the repository root, `.conport.local.json` over it,
then `CONPORT_PROJECT_NAME` as fallback. Keep any team prefix. Never infer a
project from the directory. Use the session's `project` handle for all calls
only when the address matches the one initialized at session start, the
returned handle or the returned `canonical_name`.

If session startup already reported `project_not_found`, use the no-project
report below for `finish` and stop an import. Project setup with `create_project`
is a separate action on the user's word. For `project_name_in_other_team`
show the session's `candidates` and ask the user to configure the chosen
address before restarting the session.

Otherwise, if the address or matching context is missing, stop before any
call or edit (`finish` reports RELEASE BLOCKED). Have the session owner
establish the configured project's context outside the bridge and retry.
Never switch projects or issue questions as part of the check.

### 2. Import spec doc

**Read before writing.** For a plan run step 4's Final review and roots checks
now. Read the design's `<!-- conport-spec: doc-N -->` and any such anchor in
the plan outside fences. Reject malformed, conflicting or ambiguous anchors.
For each referenced number call `mcp__conport__get_document({ project, document_id: N, raw: true })`.
Require `doc_type='spec'` and check the title and raw body against the design
without anchors. Allow only identifiable amendments to that same design. A
matching number alone cannot confirm the pair. Never probe with `update_document`.

For a spec-only import skip the epic and plan checks. For a plan with an
anchored spec look up its epics as in step 4 now. Verify any
`conport-epic` anchor with `get_task` (kind `epic`) and reconcile the IDs.
For each candidate epic read
`get_linked({ project, item_type: 'task', item_id: <epic_id>, relationship: 'clarifies', direction: 'incoming', after: 0 })`.
For both directions follow `next_after` as `after` until null. Read each
source document with `get_document` to identify specs. An existing spec must
be the one verified above. If it lacks a matching file anchor, do not create
a replacement. On an unreadable page or document, a different type at the
anchor, conflicting evidence or unresolved identity, stop with the message
in **Inputs** before any amendment, task or file edit. Resolve a choice of
epics before writing. When creating an epic, agree its milestone with the
person under the project's roadmap rules.

**Verified anchor** (captures `<doc_id>`):
- Strip all five anchor types from the body using:
  `<!--\s*conport-(spec|epic|task):\s*[a-z-]*\d+\s*-->\s*\n?|<!--\s*/?conport-(finish|contract)\s*-->\s*\n?`
- Skip the update for unchanged content. For a confirmed amendment call
  ```
  mcp__conport__update_document({
    project, document_id: <doc_id>,
    content: <stripped body>,
    change_kind: 'amend',
    reason: 're-import from superpowers spec'
  })
  ```

**No spec anchor.** A header naming a document without a matching anchor
fails the pair check. Otherwise make this the first write.
- Extract H1 (first line matching `^# (.+)$`) → use as `title`.
- Strip anchors (no-op on first run, but safe).
- Call:
  ```
  mcp__conport__add_document({
    project,
    title: <H1>,
    content: <stripped body>,
    doc_type: 'spec',
    tags: ['awaiting-plan']
  })
  ```
- Capture the returned `id` as `<doc_id>`. Before writing an anchor or
  working on the epic, read back `get_document({ project, document_id: <doc_id>, raw: true })`
  and check type `spec` and the design as above. Stop on failure.

Keep the verified number on its own line immediately after the design's H1
as `<!-- conport-spec: doc-<id> -->`. Reuse an existing anchor on every retry.

### 3. Ask about plan import

Ask "Import epic + tasks from `<plan_path>`?" On `no` report just the
verified spec (step 6).

### 4. Import plan as epic + tasks

Read `<plan_path>`.

**The plan ends with a Final review section.** On the first import, before the **Epic** step
writes anything, split the plan into task blocks exactly as **Tasks** below does (fenced code
masked, terminal block skipped) and check that the last task block (terminal block excluded)
has the heading `### Task <n>: Final review` — the title compared without regard to case. When
it has not, answer with the one action: add a last section `### Task N: Final review` and import
again — and write nothing: no epic, no task, no anchor. The plan is the source of truth, so the
section goes into the plan rather than being added behind it. A plan with a `conport-task`
anchor in any block was imported before: no check — an epic started without the section is
finished under the rule it started with. The section is an ordinary task of the plan: the
final whole-branch review and the end gap hunt, and the one fix round of their findings,
which the execution contract (step 4.5) describes.

**`description` length constraint.** `add_task.description` is capped at **2000 chars** by the MCP schema. Plan task blocks routinely exceed this. The skill does NOT shove the whole block into the description. Instead:

- **Epic description:** one or two sentences summarising the plan, plus a reference `See spec: doc-<doc_id>. Full plan: <plan_path>.`
- **Subtask description:** one short sentence summarising the task's goal (derived from the H3 heading or the `**Files:**` block), plus optionally `See plan §Task N`.

Keep the full plan in git. There is no plan document,
plan number, `derived_from` link or “Plan:” row for this file on the spec.

**Epic:**

Search for `<!--\s*conport-epic:\s*(\d+)\s*-->` outside fenced code blocks (see anchor cheat sheet).

- Anchor found (captures `<epic_id>`): read the epic's current description
  (`mcp__conport__get_task({ project, task_id: <epic_id> })`). Whose epic it is shows in that
  description, not in the `clarifies` link — step 5 writes that link to every epic, the
  bridge's own included.
  - The description carries `Full plan: <plan_path>`: the bridge made this epic from the plan,
    so refresh it from the plan, keeping that reference:
    ```
    mcp__conport__update_task({
      project, task_id: <epic_id>,
      title: <H1>,
      description: <short summary, ending with `See spec: doc-<doc_id>. Full plan: <plan_path>.`, ≤ 2000 chars>
    })
    ```
  - The description carries no `Full plan: <plan_path>`: an epic of the earlier chain, made
    with its spec before this flow, that holds its goal and acceptance criterion — leave its
    title and description as they are; no `update_task` on the epic. A second run gives the
    same epic as the first.
  Do not change `kind` or `status` on re-import.

- Anchor not found, and the spec already clarifies an epic — one made with its spec before
  this flow, by the earlier chain (now the import of the plan creates the epic), so look before
  creating:
  `mcp__conport__get_linked({ project, item_type: 'doc', item_id: <doc_id>, relationship: 'clarifies', direction: 'outgoing', after: 0 })`.
  Use the complete result from step 2 for an existing spec. For a newly
  created spec read all pages now, following `next_after` until null.
  A link whose target is a task of `kind='epic'` (`mcp__conport__get_task`) names the plan's
  epic: write `<!-- conport-epic: <id> -->` on a new line immediately after the H1 and take
  that id as `<epic_id>` — never a second epic; its title and description stay as they are,
  and no `Full plan: <plan_path>` is added to them.
  For several such epics use the choice confirmed in step 2.

- Anchor not found, and the spec has no epic:
  - Extract H1.
  - Call:
    ```
    mcp__conport__add_task({
      project,
      title: <H1>,
      description: <short summary, ending with `See spec: doc-<doc_id>. Full plan: <plan_path>.`>,
      kind: 'epic',
      milestone_id: <chosen milestone id>,
      priority: 3
    })
    ```
  - Write `<!-- conport-epic: <id> -->` on a new line immediately after the H1.

Capture `epic_id`.

**Tasks:**

**Mask fenced code blocks before splitting.** A plan that documents this bridge carries
literal `### Task N:` headings inside its examples; splitting on them creates phantom
tasks and shifts every real block's boundary. Mask or skip lines between paired fence
markers (` ``` ` or `~~~`) before applying the split, exactly as the anchor detection does.
A fence opens on a run of three or more identical markers and closes only on a run of the
same character that is at least as long, so a fence opened with a longer run swallows
every shorter run nested inside it — a naive open/close toggle unmasks the nested content
and is not sufficient.

Split the plan body into blocks at every `^### Task \d+:` heading.

**The roots of the sections.** Before the **Epic** step writes anything — together with the
Final review check above — read the roots of the project:
`mcp__conport__project_roots({ project })`. Its refusals are those of `plan import`, and each
one means write nothing: no epic, no task, no anchor, and answer with its one action (the
terminal block is never checked):
- the Final review section names a root other than `none` (`plan_final_review_root`): its
  task carries no root — remove the `**Root:**` line from the Final review section and import
  again;
- a section names a root the project lacks (`plan_root_unknown`): name the sections and the
  roots of the project — add each root with `conport root add <name>` and import again;
- in a project of several roots, a section other than Final review has no `**Root:**` line
  (`plan_section_needs_root`): write `**Root:** <root>` under each of those headings
  (`**Root:** none` for a task outside every repository) and import again.

The section's root goes into the write of its task — `root` below is sent only when the
project has roots and the section has the line (`none` removes the root of the task); a
project without roots is sent no `root` at all. A re-import updates the root as it updates the
title. The Final review task carries no root.

**Skip the terminal block.** A block is terminal when the terminal anchor
`<!-- conport-finish -->` sits on the line immediately after its heading, outside fenced
code blocks. Position matters: a plan about this bridge mentions the anchor throughout its
prose, and containment-based detection would skip its real tasks. The terminal block is
the bridge's own, written by step 4.5, and is never reflected in ConPort. Reflecting it
would deadlock the epic: the block closes on a READY verdict, and READY requires every
child of the epic to be closed, including that block's own task.

For each block:

- Extract `<title>` from the heading line. Strip leading `Task N: ` so the ConPort task title is just the human name (e.g. `Parser` from `### Task 1: Parser`).
- Derive a short summary (one sentence) from the heading + the `**Files:**` block, or from the first non-empty line after the heading. Trim to ≤ 2000 chars.
- Read its root: the first line `**Root:** <root>` of the block outside fenced code, as
  `plan import` reads it (the `conport-task` anchor may sit between it and the heading) — the
  label as written, the text after it trimmed: the root of the project whose repository the
  task changes, `none` for a task that changes none of them. A block without such a line, or
  with nothing after the label, names no root.

Within the block, search for `<!--\s*conport-task:\s*(\d+)\s*-->` (outside fenced code blocks).

- Anchor found (captures `<task_id>`):
  Reuse the task. Read its description with `get_task` and preserve any
  approved `Why not a fix round:` reason at the start of the short summary.
  ```
  mcp__conport__update_task({
    project, task_id: <task_id>,
    title: <title>,
    description: <short summary>,
    root: <the section's root>
  })
  ```

- Anchor not found: a section with a body line outside fenced code equal to
  `kind: bug` after removing
  `**` and ignoring case (including `**Kind:** bug`) creates the task with
  `kind: 'bug'`; otherwise use `kind: 'task'`. Re-import never changes an existing
  task's kind.
  ```
  mcp__conport__add_task({
    project,
    title: <title>,
    description: <short summary>,
    parent_task_id: <epic_id>,
    kind: <'bug' when the section has the label, otherwise 'task'>,
    priority: 3,
    root: <the section's root>
  })
  ```
  Then write `<!-- conport-task: <id> -->` on a new line immediately after the `### Task N: <title>` heading in the file.

  A block without an anchor in an epic whose plan has started is a new task in an epic that
  has a plan: the exception of the conport skill, only for new work the goal needs that no
  plan task and no fix round can hold — a finding is a fix round, never a new section. Its
  description starts with `Why not a fix round:` and the reason, and the person approves it
  first (in Claude Code the plugin's hook asks for it and the person replies
  `allow epic <N> in <project>`; elsewhere ask in one line and wait for an explicit yes).
  When the person says no, no task is filed and no anchor is written: take the section out of
  the plan; the work is a fix round of the task it came from, or goes to the tails epic of
  the release when it is outside the epic's goal.

**After both paths.** Once every block has its task, make Final review
require every other task of the plan. If the plan has that section, call
`mcp__conport__add_task_dep({ project, task_id: <Final review id>, depends_on_task_id: <id>, dependency_type: 'requires' })`
for each task this run created (every one of them on the first import)
except Final review itself. Add any missing dependencies on anchored tasks
too, including a task filed before re-import under the execution contract.
A dependency that already exists is skipped. This keeps Final review from
becoming ready while any other task is open.

Verify each response echo (id positive, kind matches).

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

### 5. Link spec → epic

With both `doc_id` and `epic_id` verified, add the link only if missing.

```
mcp__conport__link_items({
  project,
  source_type: 'doc', source_id: <doc_id>,
  target_type: 'task', target_id: <epic_id>,
  relationship: 'clarifies'
})
```

Once the tasks and anchors are in place and the link is confirmed, read
the spec again with `get_document`. If its tags include
`awaiting-plan`, call `update_document({ project, document_id: <doc_id>, tags: <all current tags except awaiting-plan> })`
without a body. On retry keep the same spec, epic and task numbers.

### 6. Report

Print only applicable lines. Mark reused records as `reused`.

```
[superpowers-conport]
  spec: doc-<N>   (created|updated|reused)
  epic: task-<M>  (created|updated|reused)
  tasks: <X> created, <Y> updated
  link: doc-<N> --clarifies--> task-<M>
```

## Mode: finish

Read-only audit. **Makes no writes at all** — not to ConPort, not to files. It reads three
sources — the plan, ConPort and the SDD ledger — and prints one prescription; every change is
made by the agent that received it. From ConPort it reads the epic's children and, to tell
whether a ledger candidate is already handled, the journal of the epic's Final review task,
the milestones and the children of the tails epic of the release.
Rationale: the ledger can disagree with reality, and a silent close by an intermediary is
the worst kind of disagreement.

### Sources

The inputs are the ones named in `## Inputs` — `<plan_path>` and the paired `*-design.md`
it derives from; with the input on the pulled route, the overlay on or off, the pulled plan
file and its sidecar instead (see `## Overlay mode`). Reuse the verified session
context from step 1. On the pulled route check the local sidecar first.
`finish` never initializes a session or creates a project.

**No such project.** When session startup reported `project_not_found` there is no
`project`, so there is no listing, no children and no subject to audit. That is RELEASE
BLOCKED on the same grounds as a missing epic anchor: the audit found nothing, which is
never read as "nothing left to close". It prints the no-epic-anchor report (see
`### Output — no epic anchor`) with the project line in place of the anchor line —

```
  проект <name> в ConPort не найден — план не импортирован
```

— and the same single prescription. Once the project exists, run the bridge
in `import` mode on this plan, then re-run `finish`. With the overlay on
and the input on the anchor route, the bridge's import writes nothing and asks nothing, so
the prescription is the CLI command itself:

```
  Сделай сейчас: npx -y conport@^0.21.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле.
```

On the pulled route the order is fixed: the sidecar is read first, and with no usable
sidecar the no-sidecar report is printed and no project is looked up. With a usable sidecar
the pulled file already came from a project — the one the sidecar names in `project` — so
the import is not the answer. When session startup reported `project_not_found`
or the session's verified handle differs from the sidecar's `project`, the audit would list the epic in the
wrong place. The sidecar's project is compared with the project of the settings — the name
step 1 took from `project_name` of `.conport.json`, `.conport.local.json` or the variable —
never with the variable alone. The report names both in place of the anchor line —

```
  проект в <plan_path>.conport.json: <sidecar project>; проект настроек: <name> (<source>) — <не найден | другой проект>
```

— where `<name>` and `<source>` come from step 1. Use `.conport.local.json`
for `<settings file>` when the name came from it, otherwise `.conport.json`.
Changing `project_name` leaves the current session's context unchanged.
Tell the user to open a new session for the sidecar's project after updating
the setting and repeat `finish` there.

```
  Сделай сейчас: укажи <sidecar project> в project_name файла <settings file>, открой новую сессию для <sidecar project> и в ней повтори finish.
```

1. `<plan_path>` anchors → `epic_id` (`conport-epic`), the per-task ids (`conport-task`),
   and the spec id from the paired `*-design.md` (`conport-spec`). Task anchors are used
   to spot plan tasks that never reached ConPort; the spec id goes into the report header
   of every verdict below, and the header line is omitted when the design file carries no
   `conport-spec` anchor — a missing spec is not on its own grounds to block.
   **No `conport-epic` anchor in the plan — the audit has no subject.** Either the plan was
   never imported or the anchor was edited out; either way there is nothing to audit and no
   grounds for a verdict about the work. That case is RELEASE BLOCKED, and the single
   prescription is to run the bridge in `import` mode on this plan and then re-run `finish`.
   An absent epic is never read as "nothing left to close".
   **Pulled route, the overlay on or off:** the sidecar `<plan_path>.conport.json` replaces the anchors here —
   `epic_id` for `conport-epic`, `spec_doc_id` for `conport-spec` — and the per-task ids are
   the `conport-task` markers of the pulled file above `<!-- conport-pull-tail -->`. No
   sidecar, or one without `epic_id`, is the no-subject case, reported by
   `### Output — no sidecar`. On the anchor route the anchors are read as written above.
2. `mcp__conport__list_tasks({project, parent_task_id: <epic_id>, status: 'ALL',
   include_description: true, include_snoozed: true, limit: 200, offset: 0})`. The MCP
   surface takes the singular parent id only; it returns no descriptions unless
   `include_description` is set, and hides children snoozed into the future unless
   `include_snoozed` is.
   **Read every page.** `limit` defaults to 50 on that surface, so an epic with more
   children than the limit returns a first page and nothing says so at a glance. An audit
   that stopped there would print READY over open tasks it never saw — the exact failure
   the mode exists to prevent. The response carries `total`: while the number of tasks
   received so far is below `total`, call again with `offset` set to that number. The
   verdict is computed over the union of the pages, never over one of them.
   When the ledger yields candidates, ConPort is read once more: the journal of the epic's
   Final review task — the child whose title is `Final review`, compared without regard to
   case, as the import compares the heading — or, without that task, of the task
   each candidate's ledger line names
   (`mcp__conport__list_task_journal({project, task_id, include_body: true})`, called again
   with `offset` set to `next_offset` while the answer has one), then `get_task` on the epic,
   `list_milestones` and the children of the tails epic of the release, listed the same way
   (see *A candidate counts as already handled* below).
3. The SDD ledger, if still on disk:
   `$(git rev-parse --show-toplevel)/.superpowers/sdd/$(basename <plan_path> .md)/progress.md`.
   Its first line reads `# SDD ledger — plan: <path>`; if that path is not `<plan_path>`,
   the ledger belongs to another plan — ignore it and report it as not found. A stray
   ledger at the older flat path `.superpowers/sdd/progress.md` is likewise not yours.
   On the pulled route `<plan_path>` is the pulled file, so the ledger is the one SDD keeps
   for that file (`.superpowers/sdd/doc-<P>/progress.md` for the default path) and its first
   line names the pulled path.

**An open task** = a child of the epic whose status is not `DONE` / `CANCELLED`. `BLOCKED` and
`PARKED` count as open. The word is used in this sense for ConPort tasks only; a ledger
`fix round` line counts *findings* still open in that round, which is a different thing and is
spelled out that way wherever it appears below.

**Plan tasks that never reached ConPort.** Two shapes count, and each blocks the release on
its own: a plan task block (terminal block excluded) carrying no `conport-task` anchor at
all, and an anchor whose id appears on none of the pages of the listing — the epic with no
children at all, next to a plan that still carries task anchors, being the extreme case of
the second. Both mean the import is unfinished, not that the plan is finished: an epic that
is empty because its tasks never arrived is indistinguishable, from ConPort alone, from an
epic that is empty because there was nothing to do. They are listed on the report's
missing-tasks line and the verdict is RELEASE BLOCKED. An epic with zero children prints
READY only when the plan has no task block other than the terminal one. On the pulled route,
"anchor" here reads as the section marker of the pulled file, and the tail below
`<!-- conport-pull-tail -->` holds no plan task.

### Ledger line formats

| Line | Meaning |
|---|---|
| `Task <N>: complete (commits <a>..<b>, review clean)` | plan task done |
| `Task <N>: complete (commits <a>..<b>, <K> parked)` | done, has deferred findings |
| `Task <N>: minor (deferred): <text>` | follow-up candidate |
| `Task <N>: parked — <finding> — ruling: <verdict>` | follow-up candidate |
| `Task <N>: BLOCKED — <reason>` | follow-up candidate |
| `Task <N>: fix round <R>/5 (<X> addressed, <Y> open — <finding one-liners>; commits …)` | if this is the LAST line about that task, its loop never closed: each of the `<Y>` findings still open in that round is a candidate, and the verdict is RELEASE BLOCKED regardless of ConPort state |

A candidate counts as already handled when the journal of the epic's Final review task — or,
for an epic started without a Final review section, of the task the ledger line names —
carries a distinctive fragment of the ledger line (the finding went into a fix round), or
when some child of the tails epic of the release carries it in its title or description (a
finding outside the epic's goal). The tails epic is the epic titled `Tails of release <title
of the release milestone>`, the milestone being the epic's own (`get_task` on the epic gives
`milestone_id`, `list_milestones` its title and every milestone's epics); when there is one,
its children are listed exactly as in step 2, every page read. Without these reads a routed
candidate would read as unhandled on every re-run, and the audit would block for ever.
Matching is approximate and deliberately biased toward a false "not handled": an extra line
in the report is cheaper than a silently lost finding.

**Where a finding goes: a fix round or the tails epic of the release.** A finding is fixed,
not filed. A candidate — every task of the plan is closed by
now — goes into the fix round of the epic's Final review task, reopened when it is closed:
its list is entered in that task's journal and one `conport:sdd-fixer` dispatch takes the
whole list. An epic started without a Final review section has no such task: the finding
goes into a fix round of the task the ledger line names, reopened, and a finding of the final
review or the end gap hunt into a fix round of the task in whose code it is, reopened. A
finding outside the
epic's goal goes to the tails epic of the release instead. The tails epic of the release is
one per release, titled `Tails of release <title of the release milestone>` and looked up by
that title before one is filed; a new one is attached to the milestone right after the
release — not to the release milestone itself, not to a later release milestone with work of
its own, not to the backlog without a date. It is filed with priority 1. Inspect the next
open milestone after the release: if it is a release, find the oldest open tails epic with
the exact title in that milestone, or create it there; otherwise find or create it without a
milestone, file the work, and ask the user which milestone it goes to. A task in the tails
epic is not a child of this epic, so readiness does not wait for it; a reopened task is, so
readiness waits for its round. The audit only reads ConPort and decides neither the round
nor the destination — the agent that routes the finding does.

**What the ledger does not cover.** Findings of the final whole-branch review and of the gap
hunt (Blocker, Should-fix, Note) have no line format in SDD — at that stage the ledger is only
read. They are the list of the Final review task's own round, entered in its journal. An
epic started without a Final review section has no such round: each of them goes into a fix
round of the task in whose code it is, reopened, and one outside the epic's goal goes to the
tails epic of the release. The output therefore always carries a reminder of where they go,
if there were any, routed by the rule above.

### Output — blocked

```
[superpowers-conport finish]
  spec: doc-<N>
  epic: task-<M> — RELEASE BLOCKED
  открыто задач: 3
    task-<a> <title> (TODO)
    task-<b> <title> (BLOCKED)
    task-<c> <title> (IN_PROGRESS) — ведёт <name>
  в плане есть, в ConPort нет: 1
    Task 6: <заголовок блока плана>
  в журнале есть, в раунд правок не взято: 1
    Task 4: parked — <находка> — ruling: <вердикт>
  незакрытый цикл правок: 1
    Task 5: fix round 3/5 — открыто находок: 2 — <находки одной строкой>
  журнал: разобран (12 строк)
  находки финального ревью и поиска пробелов (Blocker, Should-fix, Note) журналом не покрыты — если были, они идут в раунд правок задачи Final review; у эпика без неё — в раунд правок задачи, в коде которой находка (открой её снова); вне цели эпика — в эпик хвостов выпуска

  Сделай сейчас:
    1. прогони superpowers-conport в режиме import на этом плане — он заведёт
       недостающие задачи плана, затем повтори finish
    2. находку выше — в раунд правок задачи Final review эпика task-<M> (закрыта —
       открой её снова): список — в её журнал, один вызов conport:sdd-fixer со всем
       списком; у эпика без задачи Final review — в раунд правок задачи, в коде которой
       находка (открой её снова); находка вне цели эпика — в эпик хвостов выпуска
       `Tails of release <title of the release milestone>`, новый — к вехе сразу после
       выпуска, с priority=1 и только если эта веха сама выпускная: если это постоянный
       список (веха ожидания, бэклог без даты) или её нет, спроси пользователя, в какую
       веху идут хвосты
    3. update_task(task-<a>, IN_PROGRESS) и доделай
    4. task-<c> ведёт <name> — её доделывает он; не бери её и не перехватывай,
       перехват — только по слову пользователя
    5. доделай цикл правок по Task 5
  Релиз запрещён, пока эпик task-<M> не закрыт.
```

**Open children name their assignee.** In a shared team each row of `list_tasks` carries
`assignee`, and the session context gives the caller as `me`. An open child another person leads is
printed with `— ведёт <name>` (the email, else the handle) and answered by its own item:
that person finishes it, and the prescription never tells the agent to take it or pass
`take_over` — only the user's word does. Your own and free children are printed without a
name and answered by `update_task(task-<a>, IN_PROGRESS) и доделай`. In a Private Team no row
carries `assignee` and every open child is answered that way.

The counted lines carry only what was found: a category with a count of zero is omitted
rather than printed as `0`, and the missing-tasks line is the one that reports plan tasks
absent from the epic.

**Every printed reason has its own prescription item, and every item answers one reason.**
Dropping a category drops its item too, and the numbering closes up. Plan tasks absent from
ConPort are answered by the import — that is the same run of the bridge that files the plan's
missing tasks, so the audit names it rather than leaving the agent to invent a way to create
them by hand. Ledger candidates are answered by a fix round — of the Final review task
(or, in an epic started without the section, of the task the finding is in), or the tails
epic of the release for a finding outside the epic's goal (see *Where a finding goes*
above) — open children by finishing them (a child another person leads, by naming who
finishes it), an unclosed fix round by finishing that round.
On the pulled route whatever the switch, and on the anchor route with the overlay on,
the missing-tasks item names the CLI instead of the bridge's import (see
`## Overlay mode`):

```
    1. npx -y conport@^0.21.0 plan import <plan_path> --epic <M> -p <project> [--team-id <team>], затем
       npx -y conport@^0.21.0 plan pull <M> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле
```

**The fix-round item prescribes finishing the round and nothing else.** An item that also
offered "or write a completion line" would let the agent argue the block away instead of
clearing it, which is the deliberation the single-action rule below exists to prevent. There
is one state in which the round really is over and only the ledger lagged behind — the fixes
landed and were reviewed, but the closing line was never written. It is settled by recording
that round's completion in the ledger and re-running `finish`; from the ledger alone the audit
cannot tell that state from an unfinished round, so it prescribes the safe one and this
paragraph, not the report, carries the exception.

**A blocked report is never printed empty.** The zero-omission rule has one state in which it
could strip everything: the last ledger line about some task is a `fix round`, which blocks
regardless of ConPort state, while every candidate has already been filed and closed, the plan
carries no task absent from the epic, and the epic has no open children — all three of the
other categories zero. The block comes from the ledger, so the ledger is the reason: the
unclosed round gets its own counted line and its own item, exactly as shown above. The
invariant is that a RELEASE BLOCKED report always carries at least one reason line and at
least one prescription item; if the audit can name neither, the verdict was not blocked.

### Output — no epic anchor

The plan carries no `conport-epic` anchor, so there is no epic to name and no listing to
count. The report says exactly that and prescribes the import:

```
[superpowers-conport finish]
  spec: doc-<N>
  план: <plan_path> — RELEASE BLOCKED
  анкор conport-epic в плане не найден — план не импортирован
  Сделай сейчас: прогони superpowers-conport в режиме import на этом плане, затем повтори finish.
```

With the overlay on, the prescription line is the CLI command instead of the bridge's import,
which writes nothing then:

```
  Сделай сейчас: npx -y conport@^0.21.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле.
```

`doc-N` is the spec's document — the plan's paired design file's `conport-spec` anchor when it
has one, otherwise the placeholder — and `<id>` the milestone of the epic the import creates,
as in the `import` answer of `## Overlay mode`.

### Output — no sidecar

Pulled route only, the overlay on or off — a plan on the anchor route never gets this report. The
pulled plan has no usable sidecar, so there is no epic to name and no listing to count, the
pulled-route counterpart of the missing epic anchor. No spec id is known either, so the spec
header line is omitted. The reason line names the case actually found, one of three:

```
[superpowers-conport finish]
  план: <plan_path> — RELEASE BLOCKED
  файл <plan_path>.conport.json <не найден | не читается | без epic_id> — план не выгружен из ConPort
  Сделай сейчас: npx -y conport@^0.21.0 plan pull <target>, затем повтори finish на выгруженном файле.
```

`<target>` is filled from the first source that has it:

1. the file name — a file named `doc-<P>.md` gives `doc-<P>`, which `plan pull` accepts in
   place of an epic;
2. the execution contract in the tail below `<!-- conport-pull-tail -->` — its line
   `Project … · Epic task-<M> · …` gives `<M>`;
3. neither — the placeholder `<epic>`, the epic whose plan is being executed, left for the
   agent to fill.

### Output — ready

```
[superpowers-conport finish]
  spec: doc-<N>
  epic: task-<M> — READY
  все задачи закрыты, в журнале отложенных находок нет
  находки финального ревью и поиска пробелов (Blocker, Should-fix, Note) журналом не покрыты — если были, они идут в раунд правок задачи Final review; у эпика без неё — в раунд правок задачи, в коде которой находка (открой её снова); вне цели эпика — в эпик хвостов выпуска
  Сделай сейчас: update_task(task-<M>, DONE, resolution=...).
```

The reminder about the final review and the gap hunt sits in this template too, and it
matters more here than in the blocked one: READY is the verdict the agent acts on by
releasing, so the last thing it reads before closing the epic has to be that the ledger never
saw those findings. A finding entered then is routed by *Where a finding goes* above: it goes
into a fix round of the Final review task (or, in an epic started without the section, of
the task the finding is in), reopened: that task stays open, so READY no longer holds
until its round is approved and the task is closed; a finding outside the epic's goal goes
to the tails epic of the release and does not hold it.

**The prescription stops at closing the epic; it does not order the workspace deleted.**
Deleting it is SDD's own Finish step, gated on the final whole-branch review being clean —
a condition this audit reads nothing about and cannot certify. Worse, the ledger the audit
parses lives in that workspace: an audit that ordered its removal would be destroying the
evidence the next run needs, and would do it at the one moment the final review's findings
have not yet been entered anywhere. Closing the epic is safe on its own; the deletion waits
for the step that owns it.

The verdict prescribes the single next action. A menu of options gets the agent
deliberating instead of working.

### Degraded mode

No ledger on disk (deleted, executed by another skill, done by hand) → report from ConPort
alone. The verdict is still produced; the ledger only adds findings that never reached
ConPort, so its absence can never turn a blocked verdict into a ready one.

In the blocked report the ledger-status line becomes this one, in place of the line that
would have said how many ledger lines were parsed:

```
  журнал: не найден
```

The ready report has no ledger-status line to replace. Its summary line is what mentions
deferred findings, and with no ledger on disk that half of the sentence is an assurance
about a file nobody read. Replace the whole summary line with one that claims only what was
actually checked:

```
  все задачи закрыты; журнал: не найден — отложенные находки не проверены
```

## Anchor handling cheat sheet

- Detection regexes and stripping rules: see `references/anchor-format.md`.
- Anchors live in the file only. Never include an anchor in the markdown payload sent to ConPort.
- One anchor is paired: `<!-- conport-contract -->` … `<!-- /conport-contract -->` delimits the
  execution-contract block written by step 4.5. It addresses no ConPort entity; it exists so
  the rewrite has an explicit lower bound and cannot swallow the user's own text in
  `## Global Constraints`.
- When writing an anchor back, use Edit tool with the exact heading line as `old_string` and `<heading>\n<anchor>` as `new_string`. Heading-anchored Edit is safe even if other text in the file shifts.
- **Ignore anchors inside fenced code blocks.** A spec or plan can contain anchor *examples* inside ` ``` ` fences (e.g. the anchor-format reference itself, or a plan section that documents the bridge). Those must not be treated as real anchors — otherwise on re-import the skill would try to update unrelated ConPort ids. Before applying detection regexes, mask or skip lines that fall between paired fence markers (` ``` ` or `~~~`).
  A fence opens on a run of three or more identical markers and closes only on a run of the
  same character that is at least as long, so a fence opened with a longer run swallows
  every shorter run nested inside it; a naive open/close toggle leaves the nested content
  unmasked.
  The same masking applies to the `### Task N:` split itself, not only to anchor
  detection — otherwise a plan that quotes task headings inside examples produces phantom
  ConPort tasks.

## What this skill does NOT do

- Does not pull `[x]` checkbox state from `plan.md` back into `status=DONE` on ConPort tasks. That's a separate sync direction.
- Does not delete ConPort tasks that disappear from `plan.md`. Tasks orphaned in the file remain in ConPort; the user closes them manually if needed.
- Does not rewrite or normalize markdown content. Pass-through except for anchor strip,
  the execution-contract block and the terminal-task block (step 4.5).
- Does not handle more than one spec/plan pair per invocation. Run it once per pair.
- `finish` does not write anything — it never closes tasks, files follow-ups, or edits
  files. It reports; the agent acts.

## Post-write verification (Claude.ai quirk)

After every `add_document` / `update_document` / `add_task` / `update_task` call, confirm:
- Response `id` is a positive integer.
- `kind` echo on tasks matches what was requested (`'epic'`, `'bug'` or `'task'`).
- `summary` is present.

On mismatch stop and surface the discrepancy. Reconcile any uncertain write
before retrying, so a missing echo never creates a duplicate.
