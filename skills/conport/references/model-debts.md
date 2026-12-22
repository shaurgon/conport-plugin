# Acting on model debts

## After `init`

For `model_lead` report `debts_total` and, if present, the lead's email or
handle. A null lead means a vacancy. A count alone never assigns work, even
above five. Missing sections give no basis for action.

### Debts of the model in init

Only the model lead receives `arch` when the model owes work, when its backfill
has started, completed or been declined, when the project is offered the
backfill, or when its model is required: `total` and up to five `debts`, each with `kind`, `subject`,
`root`, `revision`, `detail` and `action`, and `backfill` (below). The count
includes busy rows after folding by role. Only free rows appear in the five,
so a positive total can come with an empty list. For diagnostics,
`arch_status` lists them all. Print after the backlog:

```
[MODEL] {total} debts of the project model
· {kind} {subject} — {action}
```

Read this page when `arch.debts` lists work. Interpret the separate `backfill` key in [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project).

**Ordinary delivery.** Submit your spec after plan import, update your own
portion after an edit and run mandatory checks after a merge as usual.
These obligations need no model role or lease even for the same source.
When a debt starts the work, use the following procedure instead.

#### Reserving a repair

1. **Before reading sources**, confirm the role with `arch_status`
   (`lead_is_caller=true` in a shared team, implicit for the verified
   private owner). Skip rows with `leased_until` set. Group all observations
   by exact `kind`, `subject` and `root`. Preserve case and an explicit
   JSON `null` for no root. Copy only those fields and `revision` into
   `ref`. Reserve once per group with `arch_debt(project, op="take", debt=ref)`.
   Start only on success. Keep `lease_token` as `token` in the leading
   session alone, outside logs, prompts, reviewer inputs and reports.
2. **Renew** with `arch_debt(project, op="renew", debt=ref, lease_token=token)`
   every five minutes of active work, before a long step and before any local
   change. Renew immediately before and immediately after each review and recheck.
   Verify success each time. Follow repository rules for local changes.
3. **Write once** for an affected source after the usual review with
   `arch_debt(project, op="submit", debt=ref, lease_token=token, portion=portion)`.
   For `check_stale` use the CLI below. Fix validation errors only within a
   live lease. Success consumes the lease. Refresh status and take any
   remaining debt anew before another submission or debt check.
   If stopping early use `arch_debt(project, op="release", debt=ref, lease_token=token)`.
   `released=false` leaves other attempts alone.

**Recovery.** Each take or renewal lasts 15 minutes from server acceptance.
On expiry, lost response (including a lost take), `model_debt_changed` or
`model_debt_lease_lost`, stop all changes. Reread `arch_status` and, after
an uncertain write, the source too. Reuse prepared work or a review only
if still lead and the group is free at the same revision, after another
successful take with a new token. For a changed revision reserve again and
study the new sources from scratch. Skip busy groups (`model_debt_busy`)
and stop on vanished debts or lost role (`model_lead_required`).
Never retry a lost attempt via `arch_submit` or an ordinary check.

**CLI.** Use a client with lease support for the same project.
Save only `ref` in `debt.json`.
Choose a new private file (0600) outside the repository for `<path>`.
Use `npx -y conport@^0.23.0 arch debt take debt.json --lease-file <path>` or save the complete
MCP take response (`project`, `debt`, `expires_at`, `lease_token`) directly
there. Pass only the path, never the token.
Use `npx -y conport@^0.23.0 arch debt renew --lease-file <path>` on the same schedule.
Finish with `npx -y conport@^0.23.0 arch submit portion.json --lease-file <path>` or, for
`check_stale` only, `npx -y conport@^0.23.0 arch check --lease-file <path>` in the named
repository on main or master. To stop use `npx -y conport@^0.23.0 arch debt release --lease-file <path>`.
If secure storage or the CLI is unavailable, defer the check.

**Reading the table.** The server's diagnostic wording below describes
the remedy. Use leased submissions for debt repairs and leased checks
only for `check_stale`. Mandatory delivery checks remain separate.
If a local fix needs no model change (e.g. deleting code or updating
`arch.ignore`), finish without a portion submission. Release the lease,
run the ordinary delivery `arch check` on main or master and reread `arch_status`.
A lease cannot undo file edits or exclude ordinary writes or
another debt on the same source.

| Kind | When | Diagnostic from the server |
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

## Mixed installations

- **New client, old server.** Without `revision` or `arch_debt` support,
  show diagnostics only. Defer backfill until model leadership and lease
  support are confirmed. Without `close_action` never close automatically.
- **Old client, new server.** A second member gets `model_lead` without `arch`.
  An older lead can submit without a lease. An old routine may still close
  on `ready_to_close` alone. Only cooperating clients exclude each other
  for the same group and revision, including two sessions of one person.

## Debts

See [the diagnostic table and lease procedure](#reserving-a-repair).
For `code_portion_stale` the server shows up to ten changed paths.
For `area_uncovered` it shows up to twelve areas, busiest first. An
anchor inside a nested unit does not cover the parent, and a unit's
own root anchor covers nothing. Noise and ignored paths are excluded.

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

**An edit of a document with a portion.** Pass the source `document_hash`
as `expected_hash` for a body replacement, a block edit or a section removal
through `answer_question`. The resulting `document_hash` covers the whole
document. The model still checks individual blocks by `content_hash`.

Check `model_portion` in MCP and REST responses to `update_document` with
a new body, `update_block`, `insert_block`, `delete_block` and section
removal. On REST, `DELETE …/blocks/{block_ulid}?expected_hash=<hash>`
returns 200 with JSON `{ulid, document_hash, model_portion?, warning?}`.
Deleting the whole document returns 204 without a body.

Follow the hint's `action` when present.

- `{stale: true, blocks, action}` names every changed, gone and new block.
  "Read the portion with `arch_source`, bring the blocks named in
  `blocks` in line and submit it again."
- `{stale: false, unclaimed_blocks, action}` identifies edited blocks that
  no claim of the portion names. "These blocks carry no claim of the model
  portion: if they now introduce or change a part of the system, bring the
  portion in line and submit it again."

Otherwise the key is absent. The dashboard shows no such hint. The agent
reads it in the response to its edit.

The model starts with its first portion or an active or completed backfill.
For `no_living_source` see [the diagnostic table](#reserving-a-repair).
Search with `include_removed=true` to include removed entities.

Read [Roots](./roots.md#roots) before acting in a repository and [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project) for `backfill.required`.
