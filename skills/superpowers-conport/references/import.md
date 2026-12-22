# Import a Superpowers design and plan

Read [Overlay mode](./overlay.md) before step 1. With the overlay on,
print the command there and stop. Otherwise check **Inputs** and
**Version numbers in the spec and the plan** in the bridge’s `SKILL.md`
([published start page](https://conport.app/docs/projects/skills/superpowers-conport/start.md#inputs)).
Import a design alone only on explicit request. If the pair is uncertain,
stop before writing. Use the [anchor rules](./anchor-format.md) for all file
checks and the bridge’s **Post-write verification** after each write.

For a read-only audit, follow [Mode: finish](./finish.md), including its
no-project report. Use step 1 below only to verify the existing context.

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
Keep that response as `source`, including its `document_hash`. If absent,
wait for the server update and read again before editing.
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
- Skip the update for unchanged content. A changed claim needs a new spec
  with `supersedes`. For a confirmed clarification use the hash from the
  raw design check, even after stripping anchors. Call
  ```
  mcp__conport__update_document({
    project, document_id: <doc_id>,
    content: <stripped body>,
    expected_hash: source.document_hash,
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

After step 4, read and complete [step 4.5](./execution-contract.md) before step 5.
Read the installed reference for the topic. Without that file, open its published copy.
If neither copy is available, ask for the missing text before any dependent write.
If the contract check fails, stop and report the offending lines.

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
without `content` or `expected_hash`. Keep the same spec, epic and task numbers.

### 6. Report

Print only applicable lines. Mark reused records as `reused`.

```
[superpowers-conport]
  spec: doc-<N>   (created|updated|reused)
  epic: task-<M>  (created|updated|reused)
  tasks: <X> created, <Y> updated
  link: doc-<N> --clarifies--> task-<M>
```

## Retry

Reconcile any uncertain write before retrying. Keep the same files,
project, team and verified identifiers.
