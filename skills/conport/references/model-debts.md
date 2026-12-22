# Acting on model debts

## After `init`

This is step 9 of *After init — MANDATORY* in the conport skill.

9. **If the response carries `arch`** — the project model owes work. Print it
   and take the action of each debt; see *PROJECT MODEL → Debts of the model
   in init* below.

### Debts of the model in init

`init` returns the section `arch` when the model owes work, when its backfill
has started, completed or been declined, when the project is offered the
backfill, or when its model is required: `total` and up to five `debts`, each with `kind`, `subject`,
`detail` and `action`, and `backfill` (below). When the model owes work,
`instructions` gains a line that opens with `Model debts: N`. Print the
section after the backlog:

```
[MODEL] {total} debts of the project model
· {kind} {subject} — {action}
```

Read this page when `arch.debts` lists work. Interpret the separate `backfill` key in [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project).

The debts are your work, not questions for the user: take the action of each
one. When `total` is above five, `arch_status` lists them all.

| Kind | When | Do exactly this |
|---|---|---|
| `no_portion` | A `spec` whose plan was imported after the model was on has no portion; while the backfill runs or after it is completed, also a document with the role `structure` or `history` and no portion, whatever its type | Extract the portion of the document and submit it with `arch_submit`. |
| `portion_stale` | A block the portion claims — the block of an entity, a relation, a constraint or a scenario — changed or is gone, or the document has a new block that was not there when the portion was submitted; `detail` names the changed, gone and new blocks by ULID. An edit of a block the portion does not claim owes nothing: the answer of the edit names it in `model_portion` (*An edit of a document with a portion*) | Read the portion with `arch_source`, bring it in line with the document and submit it again. |
| `code_portion_stale` | The latest check with git facts saw a file added, deleted or renamed under an anchor of an entity of the `code:` portion after it was submitted; `detail` names the paths | Read the changed paths, bring the portion code:<label> in line with the code and submit it again; if the model does not change, submit it as it is. |
| `unchecked_portion` | The document's portion was submitted without the reviewer's report (`review`) | Run the reviewer on the portion and submit it again with `review`. |
| `anchor_missing` | The latest anchor check did not find an anchor | Correct the anchor in the portion that claims it and submit that portion again. |
| `check_stale` | The model has anchors and the latest anchor check is older than the latest portion with anchors, or there was none; or the model has `code` portions and no check from main or master has sent its git facts; or the latest check with git facts is older than 7 days and a portion was submitted or a task closed after it. A check that sent no facts by choice (`--no-git`, `arch.git: false`) or for want of a main branch (`no_main_branch`) counts as a check with facts and clears it too. When the latest check with git facts came from a shallow clone — it sent none and the earlier facts are dropped — the debt comes whatever its age, with the action: Run `git fetch --unshallow`, then `npx -y conport@^0.17.0 arch check` in the repository root on main or master. | Run `npx -y conport@^0.17.0 arch check` in the repository root on main or master. |
| `area_uncovered` | A hot directory of a unit that no active entity is anchored at or above, or inside within the same unit; `area` gives its unit, path, commits, share, index nodes and `unit_entity_id`. No pattern of `arch.ignore` reaches the root, so the debt of the root `.` has the action: Describe it in the portion of the root unit with an anchor path on a directory or file of that unit, outside every nested unit. | Describe it in the portion of its unit with an anchor path, or add the path to arch.ignore in .conport.json. |
| `removed_but_present` | A removed entity whose anchor the latest anchor check found. The check sees only that a file exists, so a found `path` anchor counts only when no active entity holds the same anchor (in the same root); a `symbol` and the other kinds count as found | Delete the code of the removed entity at the anchors found; replace an anchor that names a file kept for other reasons, such as an applied migration, with an anchor that names the entity itself (table:<name> for a table) in every portion that claims it, and submit those portions again; then run `npx -y conport@^0.17.0 arch check`. |
| `part_without_owner` | An active component, interface, data or setting that no active entity contains by an active relation. `detail` says where the composition draws it: nowhere when nothing contains it (its neighbours then count its relations), at the top level marked owner removed when its owner is removed, still inside its owner when only the `contains` was taken back; and how many relations it has. At most 12 are listed, the part with the most relations first; the last one counts the rest | Claim the relation `contains` to it from the entity that holds it, or claim it `removed` if it is gone, in the portion of a living source that names it, then submit that portion. |
| `step_without_relation` | A step of a sequence scenario joins two entities the model does not relate; `detail` gives the step numbers | Add the missing relation to the portion or correct the step. |
| `scenario_participant_gone` | An entity a scenario names is removed or replaced at the document source position (current state for code), or the scenario an action runs was deleted | Correct the invalid participant at the document source position (current state for code), or the deleted scenario link, and resubmit; preserve valid earlier history. |

**Debts of a root.** In a project with roots a debt carries `root` — the root
it is of, or `null`. `check_stale`, `anchor_missing`, `code_portion_stale`,
`area_uncovered` and `removed_but_present` are counted in each root, by the
latest check and facts of git of that root, and their action ends with the
check in that root; `check_stale` of a root reads: Run `npx -y conport@^0.17.0 arch check` in the root <root> (`npx -y conport@^0.17.0 root path <root>`) on main or master.
The subject of `check_stale` of a root is `<handle>:<root>`. A root never
checked owes `check_stale`, even with no code yet. `init` with `root` lists
the debts of that root first.

**Entities without a living source.** An active entity with no anchor, no
active relation and no scenario that no living source holds — only documents
with the role `history`, archived or replaced documents, or mentions — is
folded `removed` by the server itself, and no debt asks for it. Its card in
`arch_entity` carries `state_reason: "no_living_source"` (null for any other
entity), and `arch_status` counts such entities in `no_living_source`: a
count, not a debt. A living source that introduces the entity again makes it
active.

**Replace a block, not a whole document.** A callout `[!supersedes] [[doc-N]]` without a block, or a `supersedes` link to the whole document
`doc-N` (`link_items`), makes `doc-N` a replaced document: the server
takes out of the model every entity only that document holds that has no
anchor, no active relation and no scenario (*Entities without a living
source*), and the count `no_living_source` grows; entities that relate to
each other hold each other and stay. When a newer document replaces only a part of
`doc-N`, name the block it replaces — `[!supersedes] [[doc-N#<block>]]` — and
keep the link to the whole document for a document replaced as a whole.

For an edit hint read [When to submit a portion](./project-model.md#when-to-submit-a-portion). For a missing report read [The review of a document portion](./model-review.md#the-review-of-a-document-portion). For a step debt read [Scenarios](./scenarios.md#scenarios). For a check read [The anchor check](./model-code.md#the-anchor-check).

## Debts

What the model owes is work for the agent, not a knowledge-base gap. Each debt
carries its one action:

| Debt | When |
|---|---|
| `no_portion` | A `spec` whose plan was imported after the model was on has no portion; while the backfill runs or after it is completed, also a document whose role is `structure` or `history` and has no portion, whatever its type |
| `portion_stale` | A block the portion claims — the block of an entity, a relation, a constraint or a scenario — changed or is gone, or the document has a new block that was not there when the portion was submitted; `detail` names the changed, gone and new blocks by ULID. An edit of a block the portion does not claim owes nothing: the answer of the edit names it in `model_portion` (below) |
| `code_portion_stale` | The latest check with git facts saw a file added, deleted or renamed under an anchor of an entity of a `code:` portion after the portion was submitted; `detail` names up to ten paths with their change. It is cleared by bringing the portion in line with the code and submitting it again — as it is when the model does not change |
| `unchecked_portion` | The document's portion was submitted without a review; it is cleared by reviewing the portion and submitting it again with `review` |
| `anchor_missing` | The latest anchor check did not find an anchor |
| `check_stale` | The model has anchors and the latest anchor check is older than the latest portion with anchors, or there was none; or the model has `code` portions and no check from `main` or `master` has sent its git facts; or the latest check with git facts is older than 7 days and a portion was submitted or a task closed after it. A check that sent no facts by choice (`--no-git`, `arch.git: false`) or for want of a main branch counts as a check with facts. A check from a shallow clone sent none and dropped the earlier facts: it owes the debt whatever its age, with the action to run `git fetch --unshallow`, then the check on `main` or `master` |
| `area_uncovered` | A hot directory of a unit that no active entity is anchored at or above, or inside within the same unit — an anchor in a unit nested in the directory does not count, and the `path` anchor of a `unit` entity on the root of its unit covers nothing; noise and `arch.ignore` owe nothing. At most 12, the busiest first. It is cleared by describing the directory in the portion of its unit with an anchor `path`, or by adding it to `arch.ignore`; no pattern of `arch.ignore` reaches the root `.`, so its debt is cleared only by an anchor `path` on a directory or file of the root unit, outside every nested unit |
| `removed_but_present` | A removed entity whose anchor the latest anchor check found. The check sees only that a file exists, so a found `path` anchor counts only when no active entity holds the same anchor (in the same root); a `symbol` and the other kinds count as found. It is cleared by deleting the code of the removed entity at the anchors found; an anchor that names a file kept for other reasons, such as an applied migration, is replaced with an anchor that names the entity itself (`table:<name>` for a table) in every portion that claims it, and those portions are submitted again; then the check runs again |
| `part_without_owner` | An active component, interface, data or setting that no active entity contains by an active relation. The composition draws it nowhere when nothing contains it — the boxes of its neighbours then count its relations — at the top level marked owner removed when its owner is removed, and still inside its owner when only the `contains` was taken back. At most 12, the part with the most relations first; the last one counts the rest. It is cleared by claiming the relation `contains` to it from the entity that holds it, or by claiming it `removed` if it is gone, in the portion of a living source that names it |
| `step_without_relation` | A step of a sequence joins two entities the model does not relate; `detail` names the steps |
| `scenario_participant_gone` | An entity a scenario names was removed or replaced, or the scenario an action runs was deleted |

The debts from the facts of git come from the latest check that sent them,
from `main` or `master`; `anchor_missing` and `removed_but_present` read the
latest check of any branch. A check that sends its git block without facts —
by choice, for want of a main branch or from a shallow clone — replaces the
earlier facts and clears their debts; a check off the main branch sends no
block and changes nothing. A changed path under an anchor that check found
missing owes `anchor_missing`, not `code_portion_stale`. A debt
`area_uncovered` has the path of its directory as its subject (`.` for the
root), its commits, its share of the unit's commits and, with `codegraph`, its
index nodes in `detail`, and the field `area`: `unit` (`""` for the root),
`path`, `commits`, `share`, `nodes` (null without `codegraph`) and
`unit_entity_id` — the active `unit` entity whose `path` anchor is the root of
the unit, the lowest number of several, or null. In a project with roots each
debt carries `root` and reads the latest check of its root (see *Roots*).

A debt of a scenario carries its `scenario_id`. A step is matched when an
active relation other than `contains`, `replaces` and `derived_from` joins its
sender or any owner of the sender by `contains` with its receiver or any owner
of the receiver, in either direction; or when its `via` belongs to the
receiver or an owner of the receiver and such a relation joins the sender or
an owner of the sender with `via`. A step from an entity to itself is matched.
One `step_without_relation`
debt is raised per scenario. It can be dismissed with a reason: a record in
`dismissed` with the subject `scenario`, the kind `step_without_relation` and
the name of the scenario. The dismissal holds while no other step is
unmatched — a new one brings the debt back — and the record is one-off: the
agent removes it from its file once the submission is accepted, and the same
record sent again never widens it to new steps.

**An edit of a document with a portion.** The answer of `update_document`
with a new body, `update_block`, `insert_block` and `delete_block` — on REST
the `PUT` of a document and the writes of a block; the `DELETE` of a block
answers 204 without it — carries `model_portion` when the document has a
portion and the portion is stale after the edit, or the edit changed blocks
the portion does not claim: `{stale: true, blocks, action}` when the
portion is stale now, `blocks` naming every changed, gone and new block, with
the action "Read the portion with `arch_source`, bring the blocks named in
`blocks` in line and submit it again."; `{stale: false, unclaimed_blocks,
action}` when the edit changed blocks no claim of the portion names, with the
action "These blocks carry no claim of the model portion: if they now
introduce or change a part of the system, bring the portion in line and
submit it again." Otherwise the key is absent. The dashboard shows no such
hint: the agent reads it in the answer of its edit.

**Entities without a living source.** An active entity with no anchor, no
active relation and no scenario that no living source holds — only documents
with the role `history`, archived or replaced documents, or mentions — is
folded `removed` by the server whenever the model is recomputed: no debt asks
for it. Its card carries `state_reason: "no_living_source"`, and `arch_status`
counts such entities in `no_living_source`, a count beside the debts. A living
source that introduces the entity again makes it active, and search with
`include_removed=true` still finds it. A callout `[!supersedes] [[doc-N]]`
without a block, or a `supersedes` link to the whole document, makes `doc-N` a
replaced document and so takes out of the model every entity only that
document holds that has no anchor, no active relation and no scenario;
entities that relate to each other hold each other and stay. A document
replaced in part is replaced by its block,
`[!supersedes] [[doc-N#<block>]]`.

`init` returns up to five debts in its section `arch`; `arch_status` lists
them all. The section
comes only when there are debts, when the backfill has started, completed or
been declined, when the project is offered the backfill, or when its model is
required (`backfill.required`, below). The model is on in
a project once it has one portion, or while its backfill runs or after it is
completed: before that it owes nothing.

Read [Roots](./roots.md#roots) before acting in a repository and [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project) for `backfill.required`.
