# Project model tools

See [Call format](command_list.md#call-format) for the tool prefix and the difference between **Refusals** and **Errors**.

## Project model

The model of the system the project builds: entities (person, external_system,
unit, component, interface, store, data, setting) and the relations between
them (contains, calls, starts, reads, writes, derived_from, replaces,
references). It is made of portions: what one source says about the system.
A source is a `spec` or `architecture` document (`doc-N`), a document of any
type whose `model_role` is `structure` or `history`, or a part of the code
(`code:<label>`, any number of labels); a document whose `model_role` is
`none` is never a source. A new submission of a source
replaces its earlier portion as a whole and leaves the other sources alone.
A portion also carries the behaviour scenarios of its source (`scenarios`:
`sequence`, `states`, `activity`), whose participants are entities of the
model; `arch_scenarios` and `arch_scenario` read them.

Before extracting a portion, read the names of the model (`arch_names`) to
name existing entities by their names, and take the block ULIDs of the
document from `list_blocks`. To change a portion, read it (`arch_source`),
edit it and submit it again.

A document portion is reviewed before every submission: the reviewer
(`conport:model-reviewer`, or the prompt `npx -y conport@^0.17.0 agent model-reviewer`
in a separate process) compares the draft with the document, the author
resolves each finding as `fixed` or `dismissed`, and the report goes with the
portion in `review`. The server stores the report, trusts it and runs no check
of its own; a document portion submitted without `review` owes the debt
`unchecked_portion`. A `code:` portion takes no `review`.

A decision is linked to an entity with `link_items` (`decision` → `entity`,
`clarifies`), or by its number in the `decisions` of the entity in a portion.

The `conport` CLI does the same from the shell —
`npx -y conport@^0.17.0 arch submit <file.json>`,
`npx -y conport@^0.17.0 arch withdraw <source>`,
`npx -y conport@^0.17.0 arch source <source> [-o <file>]` (printed, the portion
comes with `review` as from `arch_source`; the file of `-o` holds it without
`review`) — and three things no tool
does: `npx -y conport@^0.17.0 arch check` in the repository root checks the
anchors of the model against the code there and sends the outcome, and on
`main` or `master` the facts of git as well (`--no-git` sends none of them);
`npx -y conport@^0.17.0 arch suggest --json` proposes the units and their
parts from git history and, with a `codegraph` index, the imports between the
parts, and submits nothing; and
`npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir> [--findings <file>]`
writes the reviewer's input directory — the document, its blocks, the draft,
the names and scenarios of the model, the previous report — outside the
working tree. No code, no commit message and no author leaves the machine;
the facts of git are the name of the branch, the dates of commits, the paths
under the anchors of the model, the paths of the hot directories and of the
units, the patterns of `arch.ignore` and the numbers of commits and of index
nodes. When to submit a portion, how to review it, which type a thing
takes and what each refusal asks for: the section *PROJECT MODEL* of the
conport skill.

**Filling the model of an existing project** — the backfill — is the
procedure `references/model-backfill.md` of the conport skill; no tool of its
own builds the skeleton of the code, the agent writes it as `code:<label>`
portions. Filling the model is required: a project with documents or
decisions and no model is searched without it. The procedure gives every
document its role with `update_document` (`model_role`), moves the state of
the backfill with `arch_backfill` (`in_progress`, `completed`; `declined` is
refused with `backfill_required`), and reads the active decisions
without an entity from `arch_status` while the backfill runs
(`unlinked_decisions`, page by page with `unlinked_after`).
`npx -y conport@^0.17.0 arch withdraw --all` reports every source of the project
and removes nothing; with `--apply` it withdraws them all, documents and code,
and returns the backfill to its start. It runs only on the user's word.

See the [project model](https://conport.app/docs/projects/architecture-model.md) for document review and backfill.

A project that lived without ConPort at all — code and a git history, few
documents or none — is connected by the onboarding procedure of the conport
skill, which runs the backfill as one of its steps; `project_onboarding` keeps
its state (see the project-onboarding page).

Every `arch_status` row carries `revision` and `leased_until` (UTC ISO 8601
or null). Actions describe possible remedies. Reading assigns no work.
Shared teams also see `lead` (card or null) and `lead_is_caller` in status
and successful backfill changes.

The model lead controls backfill. Set `arch_backfill.assume_lead=true`
only with explicit human consent to fill a vacancy and start `in_progress`.
Never set it in background runs. It cannot replace another lead.
`backfill_lead_required`, `backfill_led_by_other` and `model_debt_invalid`
each return one `action` and empty `blockers`. For inventory submissions
without an existing debt, set `arch_submit.as_backfill=true` beside
`portion`. Other contributors get `backfill_led_by_other`. Ordinary work
on one's own source remains available. Both flags default to false.

See [project onboarding](./project-onboarding.md) for the steps that include backfill.

See [Model backfill](./model-backfill.md) for the procedure.

### arch_submit

Submit the portion of a source. Ordinary submissions remain available to
contributors. For inventory work without an existing debt, only the model
lead submits with `as_backfill=true` beside `portion`. A different caller
gets `backfill_led_by_other`. If a debt already exists, including a folded
`no_portion`, use `arch_debt` instead (`model_debt_invalid`).

```
mcp__conport__arch_submit({
  project: <project>,
  portion: {
    source: "doc-N",
    entities: [
      {name: "Gateway", type: "unit", action: "introduced", block: "<block ULID>",
       note: "Takes every request", technologies: ["nginx"]},
      {name: "Search", type: "component", action: "introduced", block: "<block ULID>",
       anchors: [{kind: "path", value: "src/search/service.py"}]}
    ],
    relations: [
      {type: "contains", source: "Gateway", target: "Search", action: "introduced", block: "<block ULID>"}
    ],
    review: {
      reviewer: "model-reviewer@<version>", model: "<model>", recheck: false,
      findings: [
        {subject: "entity", kind: "missing", name: "Cache", where: "", evidence: "<block ULID>",
         resolution: "dismissed", reason: "A library, not a part of the system"}
      ]
    }
  }
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| portion | object | yes | `source` (`doc-N`, `code:<label>`, or `code:<root>:<label>` in a project with roots), `entities`, `relations`, `dismissed`, `scenarios`, `review`, `fingerprint` (a code portion: the smallest root commit of its repository; the first one binds the root, another one is refused `root_repo_mismatch`) |
| as_backfill | boolean | no | Inventory submission by the lead. Defaults to false. |

An entity: `name`, `type` (required for a new one), `action` (introduced \|
changed \| removed \| replaced \| mentioned), `block` (a block ULID of the
document) or `anchors` (`kind` path \| symbol \| command \| route \| table and
`value`; a path from the repository root, without a line number; a table is
`table` and its name, never the path of the migration that created it), `note`, and
optionally `description`, `aliases`, `technologies`, `properties` (`name`,
`value`), `constraints` (`text`, `block`), `renamed_from`, `replaced_by` (with
`replaced` only) and `decisions` (decision numbers). A relation: `type`,
`source`, `target` (names or aliases), `action`, `block`, and optionally
`label` and `constraints`; a relation the server inferred carries
`inferred` and `by`, and one sent with `inferred: true` is dropped and
inferred anew. A code portion takes only `introduced`. `dismissed`
lists only the dismissals of the debt `step_without_relation` of a scenario:
`subject` `scenario`, `kind` `step_without_relation`, `name` (the scenario),
`where` (the text of the step), `reason`.

`review` is the reviewer's report of a document portion, and a code portion
takes none: `reviewer` (`model-reviewer@<version>`, from the reviewer's answer;
at most 200 characters), `model` (at most 200), `findings` (at most 500; empty when left out) and
`recheck` (true only when the reviewer checked the fixes again, and then at
least one finding is `fixed`; false when left out). A finding: `subject` (entity \| scenario, entity
by default), `kind` (missing \| invented), `name` (at most 500; a relation is
named `Source type Target`, a scenario by its name), `where` (empty for an
entity; for a scenario the text of the step or `whole_scenario`; at most 500;
empty by default),
`evidence` (a block ULID or a quote; at most 500), `resolution` (fixed \|
dismissed) and `reason` (required with `dismissed`; at most 1000; empty by
default). A text of
blank space is empty. A portion without `review` is accepted and owes a review.
The report belongs to one submission: a portion read with `arch_source` and
submitted again goes through the reviewer again. The report read back carries
`id` and `at`, and sent again it is `review_reused`: run the reviewer again, or
submit the portion without `review`. The file of `arch source -o` holds the
portion without `review`: submitted back without a new review, it is accepted
and the portion owes `unchecked_portion`. A required field left out —
`reviewer` and `model` of the report, `kind`, `name`, `evidence` and
`resolution` of a finding — is `review_malformed`; any other field left out
takes its default.

`scenarios` lists the behaviour scenarios of the source: without the field
the scenarios of the source stay, an empty list deletes them, a list replaces
them as a whole (at most 30). A scenario: `name`, `kind` (sequence \| states \|
activity), `description`, `block` in a document portion or `anchor` (`kind`
path \| symbol, `value`) in a code portion, optionally `renamed_from` and
`takes_over` (a scenario of another source it takes over). A `sequence`:
`participants` (`key`, `entity`, `role`) and `steps` (`from`, `to` — keys,
`kind` call \| reply \| async, `text`, `via` — an interface, `branch` —
`label` and `type` alt \| opt \| loop); at most 40 steps, 10 participants,
300 characters of a step's text. A `states` scenario: `subject`, `states`
(`name`, `description`, `initial`, `final`) and `transitions` (`from`, `to`,
`text`, `performer`); at most 30 states, 60 transitions. An `activity`:
`nodes` (`key`, `kind` start \| end \| action \| decision \| fork \| join \|
wait, `text`, `performer`, `scenario` — on an action, the scenario it runs) and
`transitions` (`from`, `to`, `condition`); at most 60 nodes, 90 transitions.
Entities are named by a name or an alias of the portion or of `arch_names`.

A `code:<label>` portion, `code:root` too, introduces exactly one entity of
the type `unit`; a part portion `code:<unit>.<part>` of an existing
`code:<unit>` introduces none and takes the unit of `code:<unit>`. For each
component, interface, data or setting a code portion introduces, the server
infers its owner — the deepest entity of the portion whose `path` anchor
strictly contains the part's (`by` `path`), else the unit (`by` `unit`) —
and writes it as a `contains` claim of the portion. An owner a source claims
ranks above the inferred one; an inferred owner the check would refuse is left
out, never refused. A document portion whose role is not `history` and that
introduces a part without an active owner is refused `part_without_owner`.

**Returns:** `source`, `entities` and `relations` (`created`, `updated`,
`deleted`), `scenarios` (`created`, `updated`, `deleted`; null when the
portion has no field `scenarios`), `review_id` — the number of the stored
report (null for a portion without `review` and for code), `inferred_owners` (`[{part, owner, by}]` — the owners the server inferred, by the
names the portion gives; empty for a document portion).

**Refusals:** a portion the write-time check refuses answers
`{"error": "portion_rejected", "errors": [{code, subject, message, action}]}`
with every error at once, and nothing is written. The codes:
`unknown_entity_type`, `unknown_relation_type`, `relation_endpoint_missing`,
`relation_endpoint_removed`, `relation_pair_not_allowed`, `second_owner`,
`block_not_found`, `entity_without_ground`, `name_collision`,
`anchor_malformed`, `source_not_found`, `decision_not_found`,
`portion_too_large`, `entity_reference_missing`, `code_portion_unit`,
`unknown_scenario_kind`, `unknown_node_kind`, `scenario_participant_missing`,
`scenario_participant_removed`, `scenario_ref_unknown`, `scenario_malformed`,
`scenario_name_taken`, `scenario_too_large`, `review_not_for_code`,
`dismissal_moved`, `review_reused`, `review_malformed`,
`part_without_owner`, `anchor_root_missing`, `anchor_root_foreign`,
`root_not_found`.
A portion off the schema is `portion_invalid`. In a project of several roots a
code source without its root is refused before the check:
`code_address_needs_root` for `code:<label>` (the message names the full
addresses `code:<root>:<label>`), `root_repo_mismatch` for a `fingerprint`
of another repository.

| Tool | Required params | Notes |
|---|---|---|
| `arch_submit` | `portion` | `source`, `entities`, `relations`, `dismissed` (only the dismissal of the debt `step_without_relation`), `scenarios` (without it the source's scenarios stay, an empty list deletes them), `review` (the reviewer's report on a document portion, made before the submission: `reviewer`, `model`, `findings` — each with `subject`, `kind`, `name`, `where`, `evidence`, `resolution` and, for `dismissed`, `reason` — and `recheck`; never on a `code:` portion). A new submission of a source replaces its earlier portion as a whole, and its report belongs to that submission only. The answer carries `review_id`: the number of the kept report, or `null` for a portion submitted without one, which owes the debt `unchecked_portion`. A refused portion answers `portion_rejected` with every error at once (`code`, `subject`, `message`, `action`) — among them `review_not_for_code`, `dismissal_moved`, `review_reused`, `review_malformed`, `code_portion_unit` (a `code:` portion introduces exactly one unit; a part portion `code:<unit>.<part>` none, taking the unit of `code:<unit>`) and `part_without_owner` (a document portion introduces a part with no active owner); nothing is written. For each part a `code:` portion introduces the server infers its owner and writes the `contains` as a claim of the portion with `inferred: true` and `by` (`path` or `unit`); the answer lists them in `inferred_owners` (`[{part, owner, by}]`), and a relation sent with `inferred: true` is dropped and inferred anew |

### arch_withdraw

Withdraw the portion of a source: its claims leave the model, and an entity
no other source claims is deleted with its links.

```
mcp__conport__arch_withdraw({
  project: <project>,
  source: "code:backend"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source | string | yes | `doc-N` or `code:<label>` |

**Returns:** `source`, `entities` and `relations` (`created`, `updated`,
`deleted`).

**Refusals:** `source_malformed` (not `doc-N` nor `code:<label>`),
`portion_not_found` (the source has no portion).

| Tool | Required params | Notes |
|---|---|---|
| `arch_withdraw` | `source` | Takes the portion out; an entity no other source claims is deleted with its links. `portion_not_found` when the source has none |

### arch_source

Read the portion of a source in the form it was submitted in, with only the
fields it set: submitting it again changes nothing another source said.

```
mcp__conport__arch_source({
  project: <project>,
  source: "doc-N"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source | string | yes | `doc-N` or `code:<label>` |

**Returns:** the portion — `source`, `entities`, `relations`, `dismissed`,
`scenarios` (in the form of a submission; empty for a source without
scenarios) — and beside it `review`: the reviewer's report of the current
submission (`id`, `reviewer`, `model`, `recheck`, `findings` — each with its
`resolution` and `reason` —, `at`), null for a portion submitted without one.
`review` is not part of the portion: submit the portion without it, with the
report of a new review. A `contains` the server inferred comes among the
relations with `"inferred": true` and `by`; submitted back, it is dropped
and inferred anew. `dismissed` carries only the dismissals of the debt
`step_without_relation` its scenarios keep; submitted again with the same
reason they change nothing.

**Refusals:** `source_malformed`, `portion_not_found`.

| Tool | Required params | Notes |
|---|---|---|
| `arch_source` | `source` | The portion as submitted, with only the fields it set and its `scenarios`: edit it, review it and submit it again. Beside it, under its own key, `review`: the report of the current submission (`id`, `reviewer`, `model`, `recheck`, `findings` with their `resolution` and `reason`, `at`), or `null`. The report is not part of the portion and never travels with it into a new submission. A `contains` the server inferred comes among the relations with `"inferred": true` and `by` |

### arch_sources

List the portions of the project: documents by number, then the code by label.

```
mcp__conport__arch_sources({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `sources` (`source`, `kind`, `root`, `document_id`, `title`, `author`, `submitted_by`, `submitted_by_state`,
`submitted_at`, `stale` — a block the portion claims changed or is gone, or
the document has a new block,
`review` — the summary of the reviewer's report of the current submission:
`reviewer`, `model`, `found` (the findings of both passes), `fixed`,
`dismissed`, `recheck`, `at`; null for the code and for a portion submitted
without one).

| Tool | Required params | Notes |
|---|---|---|
| `arch_sources` | — | Every portion. The last person to submit or resubmit it may differ from its creator. `submitted_by` is their current card (`handle`, `email`, `former_member`) when `submitted_by_state` is `user`, otherwise null (`deleted`, `system` or `unknown`). The compatibility label `author` is `user` (including deleted), `system` or `unknown`. `stale` flags a changed or missing claimed block or a new document block. `review` summarizes the report (`reviewer`, `model`, `found`, `fixed`, `dismissed`, `recheck`, `at`) or is `null` without one |

`submitted_by` is the current card (`handle`, `email`, `former_member`) of the
last person to submit or resubmit the portion, who may differ from its creator.
Only `submitted_by_state=user` has a card. For `deleted`, `system` and `unknown`
the card is null. The compatibility label `author` is `user` (including deleted),
`system` or `unknown`.

### arch_names

List the names of the model a page at a time: every entity, whatever its
state.

```
mcp__conport__arch_names({
  project: <project>,
  limit: 200,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Entities per page, 1 to 500 (default 200) |
| offset | integer | no | Entities to skip (default 0) |

**Returns:** `names` (`id`, `name`, `type`, `aliases`, `state`), `total`,
`next_offset` (null on the last page).

Over REST, `GET /api/v1/projects/<project>/arch/names?root=<root>` keeps to
the entities with a path or a symbol anchor of that root, each with those
anchors only (`anchors=true` gives them); a root the project lacks is 422
`root_not_found`.

**Refusals:** `invalid_page` (a `limit` or an `offset` out of bounds).

| Tool | Required params | Notes |
|---|---|---|
| `arch_names` | — | Every entity's number, name, type, aliases and state; `limit` (1–500, default 200), `offset`, `next_offset`. Over REST `GET …/arch/names?root=<root>` keeps to the entities with a path or a symbol anchor of that root, with those anchors only |

### arch_get

Read a slice of the model in one of five views. Each entity carries its
`stage` (planned — no anchor, declared — anchors none of which the last
anchor check found, built — a `path` or `symbol` anchor found) and `maturity`
(the number of linked decisions); each relation its `weight` (the share of
done tasks of the epics of the document that introduced it).

`composition` shows the units, external systems, persons and stores without
an owner, and the parts of the units in `expand`; the relations of the parts
of a collapsed unit are raised onto it (`lifted`, `count`). With `full` it
shows every entity of the model of any state with its `parent_id` and every
relation of any state, none raised. Each entity of `composition` carries
`introduced_by` — the source of its earliest `introduced` claim (`source`
`doc-N` or `code:<label>`, `document_id`, `title`), documents by age first,
then the code by label — or null. Each relation carries `count_active`: of
the relations it stands for, those active between two active entities (1 or
0 on a relation not raised). `neighbourhood` shows
`entity` and what is related to it `depth` steps away; `contribution` shows
what one to three `documents` claim; `data` shows the data entities and their
references, under `unit` when it is given. `graph` takes no other parameter:
every active entity, the active relations between them and the current
decisions bound to them, each decision a node beside its entities, without a
node limit. No entities or decisions are dropped because of model size.
The compatibility fields `truncated` and `decisions_omitted` are false;
`hint` is null.

```
mcp__conport__arch_get({
  project: <project>,
  view: "neighbourhood",
  entity: 12,
  depth: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| view | string | yes | composition \| neighbourhood \| contribution \| data \| graph |
| expand | integer[] | no | composition: the units shown with their parts |
| entity | integer | no | neighbourhood: the entity in the middle |
| depth | integer | no | neighbourhood: 1 or 2 (default 1) |
| documents | integer[] | no | contribution: one to three document numbers |
| unit | integer | no | data: the unit to keep to |
| full | boolean | no | composition: every entity and relation of the model, of any state, none raised (default false) |

**Returns:** `view`, `entities` (`id`, `type`, `name`, `technologies`,
`state`, `stage`, `maturity`, `parent_id`, `expandable`, `expanded`,
`documents`; `composition` also `introduced_by`), `relations` (`id`,
`type`, `source_id`, `target_id`, `label`, `state`, `weight`, `lifted`,
`count`, `count_active`, `documents`); `graph` also
`decisions` (`id`, `summary`, `entity_ids`), `truncated`,
`decisions_omitted`, `hint` and `activity_as_of` (the `head_at` of the latest
anchor check with facts of git, or null), each of its entities `activity`
(`last_commit_at`, `commits_90d`, `recent_files` — up to 10 paths with the
date of their last commit, newest first) from that check, or null for an
entity it has no row for, and each unit `progress`: `epics` — the open epics
the documents of the unit clarify (a document whose portion claims the unit,
one of its parts or a `contains` inside it), `done`, `in_progress` (with
REVIEW), `blocked`, `waiting` (TODO and PARKED) and `live` (done, in
progress, blocked and TODO) over their tasks and bugs; null without an open
epic. The other views carry neither `activity` nor `progress`.

**Refusals:** `entity_not_found`, `unit_not_found`, `invalid_depth`,
`too_many_documents`, `document_has_no_portion`, `full_with_expand` (`full`
with `expand`), `full_only_composition` (`full` with another view).

| Tool | Required params | Notes |
|---|---|---|
| `arch_get` | `view` | One of five views: composition (`expand`; or `full` — every entity and relation of any state, none raised; each entity `introduced_by` — `source`, `document_id`, `title` of its earliest `introduced` claim, or null), neighbourhood (`entity`, `depth` 1 or 2), contribution (one to three `documents`), data (`unit`), graph (no other parameter: every active entity and relation, and the current decisions bound to the entities as nodes `decisions` with `entity_ids`; without a node limit — `truncated` and `decisions_omitted` false, `hint` null; each entity `activity` — `last_commit_at`, `commits_90d`, `recent_files` from the latest check with git facts, or null — and the slice `activity_as_of`; each unit `progress` — `epics`, `done`, `in_progress`, `blocked`, `waiting`, `live` over the open epics of its documents, or null). Entities carry `stage` and `maturity`, relations `weight` and `count_active` — of the relations a row stands for, those active between two active entities |

### arch_entity

Read the card of an entity.

```
mcp__conport__arch_entity({
  project: <project>,
  entity_id: 12
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| entity_id | integer | yes | The number of the entity |

**Returns:** `id`, `type`, `name`, `description`, `aliases`, `technologies`,
`anchors`, `properties`, `constraints`, `history` (the claims by document),
`decisions` (`id`, `summary`, `currency`, `superseded_by` — the decisions
that supersede it, `superseded_by_patterns` — the patterns it was absorbed
into; each null when there is none), `maturity`, `tasks` (the epics of its
documents and their children), `incoming`, `outgoing`, `stage`, `state`, `scenarios` (`id`,
`name`, `kind`, `role` — participant \| subject \| performer \| via: one row
per scenario and role the entity plays in it), `activity` (`last_commit_at`,
`commits_90d`, `recent_files`) from the latest anchor check with facts of git,
or null, `state_reason` — `no_living_source` for an entity the server folded
`removed` because no living source holds it (only history, archived or
replaced documents, or mentions), else null.

Each row of `decisions[]` also carries `age_days`, `deprecated_at`,
`deprecation_reason` and the brief `citation_check` described under
`get_decision`. These checks leave maturity unchanged.

**Refusals:** `entity_not_found`.

| Tool | Required params | Notes |
|---|---|---|
| `arch_entity` | `entity_id` | The card: description, aliases, anchors, properties, constraints, history by document, decisions, tasks, relations, `scenarios` (the scenarios it plays a role in), `activity` (from the latest check with git facts, or null), `state_reason` (`no_living_source` for an entity the server folded `removed` because no living source holds it, else null) |

### arch_lookup

Find the entities anchored at a path, a symbol, a command, a route or a
table, and those anchored at a directory above a path.

```
mcp__conport__arch_lookup({
  project: <project>,
  anchor: "src/search/service.py",
  root: "backend"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| anchor | string | yes | The value of an anchor |
| root | string | no | The root of the project a path or a symbol lies in: a path or a symbol matches in that root only, a command, a route or a table in any |

**Returns:** `entities` (`id`, `name`, `type`, `state`, `stage`, `anchors` —
the ones that matched, nearest first; a path or a symbol names its `root`).

**Refusals:** `root_not_found` (a `root` the project does not have).

| Tool | Required params | Notes |
|---|---|---|
| `arch_lookup` | `anchor`, `root` | The entities at a path, a symbol, a command, a route or a table, and those at a directory above a path; in a project with roots each path and symbol anchor names its `root`. With `root` a path or a symbol matches in that root only (a command, a route or a table in any); a root the project lacks is `root_not_found` |

The `root` filter is optional, as shown in the parameter table.

### arch_status

Inspect all debts and the backfill. Each `action` describes a remedy and
assigns no work. Each row includes `revision` and `leased_until` (UTC ISO
8601 or null). Shared teams also see `lead` (card or null) and `lead_is_caller`.
`npx -y conport@^0.23.0 arch status` shows the same diagnostics, including busy groups
and individual rows folded into backfill progress in `init`.

```
mcp__conport__arch_status({
  project: <project>,
  unlinked_after: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| unlinked_after | integer | no | While the backfill runs: the page of `unlinked_decisions` starts after this decision number, 0 to 2147483647 |

**Returns:** `total`, `debts` (`kind` — no_portion \| portion_stale \|
code_portion_stale \| unchecked_portion \| anchor_missing \| check_stale \|
area_uncovered \| removed_but_present \| part_without_owner \|
step_without_relation \| scenario_participant_gone, `subject`, `detail`, `action`, a `no_portion` debt
its `role`, an `area_uncovered` debt its `area` (`unit` — `""` for the root,
`path`, `commits`, `share`, `nodes` — null without codegraph,
`unit_entity_id` — the smallest number of an active `unit` entity anchored on
the root of the unit, or null), and for a debt of a scenario its
`scenario_id`; `root` — the root the debt is of, null for none), `git_pass` (`checked_at`, `commit`, `branch`, `head_at`,
`history_truncated`, `shallow`, `codegraph`, `disabled` of the latest anchor
check that sent a block of git facts — the facts from the main branch, a
shallow clone, or a refusal (`disabled`: `--no-git` or `arch.git: false`
from any branch, or no main branch) — or null when there is none),
`git_passes` (`root` and the fields of `git_pass`: the latest such check of
each root, `root` null in a project without roots; `git_pass` is the latest of
them), `backfill` (`state`, `completed_at`,
`documents` — the documents with the role structure or history, `submitted`
— those of them with a portion, `code_sources`, `filled`, `offer`,
`required` — the project has documents or decisions but no model, and filling
it is required, except a project whose backfill is `completed` with no portion;
one portion makes the model required again). While the backfill is `in_progress`, `unlinked_decisions` (`total`, `ids`,
`next_after` — the `unlinked_after` of the next page, null on the last one)
lists the current decisions no entity is bound to (by a `clarifies` link from
the decision to the entity); in any other state the key is absent. `vectors`
(`entities_missing`, `scenarios_missing`) counts the entities and the
scenarios of the model still without a search vector: the service fills them
on its own, within minutes, and until then `search` finds them by their names
only. `no_living_source` — the number of the entities the server folded
`removed` because no living source holds them, those whose card carries
`state_reason` `no_living_source`: a count, not a debt. A `supersedes` on a
whole document by mistake makes it grow.

**Refusals:** `invalid_page` (an `unlinked_after` outside 0 to 2147483647).

| Tool | Required params | Notes |
|---|---|---|
| `arch_status` | — | The debts of the model, each with its action (a debt of a scenario with its `scenario_id`; a document portion submitted without a review owes `unchecked_portion`; the facts of git bring `code_portion_stale` and `area_uncovered`, the latter with its field `area` — `unit`, `path`, `commits`, `share`, `nodes`, `unit_entity_id`), `git_pass` (`checked_at`, `commit`, `branch`, `head_at`, `history_truncated`, `shallow`, `codegraph`, `disabled` of the latest check that sent a block of git facts, or null), `git_passes` (the same for each root, with its `root`, in a project with roots), each debt with its `root` (the name, or null), `backfill` (its state and how many role documents have a portion), `vectors` (`entities_missing`, `scenarios_missing` — the entities and scenarios still without a search vector; the service fills them within minutes), and `no_living_source` (the number of the entities folded `removed` because no living source holds them: a count, not a debt). While the backfill runs, `unlinked_decisions`: the current decisions no entity is bound to by `clarifies`, a page at a time (`unlinked_after` (0–2147483647), `next_after`) |

### arch_scenarios

List the behaviour scenarios of the project a page at a time, by name.

```
mcp__conport__arch_scenarios({
  project: <project>,
  limit: 200,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Scenarios per page, 1 to 500 (default 200) |
| offset | integer | no | Scenarios to skip (default 0) |

**Returns:** `scenarios` (`id`, `name`, `kind` — sequence \| states \|
activity, `source`, `steps` — the number of steps or transitions, `block`,
`anchor` — of a scenario of the code with the `root` of its source,
`submitted_at`), `total`, `next_offset` (null on the last page).

Over REST, `GET /api/v1/projects/<project>/arch/scenarios?root=<root>` keeps
to the scenarios of the code of that root; a root the project lacks is 422
`root_not_found`.

**Refusals:** `invalid_page` (a `limit` or an `offset` out of bounds).

| Tool | Required params | Notes |
|---|---|---|
| `arch_scenarios` | — | The behaviour scenarios: number, name, kind, source, number of steps; `limit` (1–500, default 200), `offset`, `next_offset`. Over REST `GET …/arch/scenarios?root=<root>` keeps to the scenarios of the code of that root |

### arch_scenario

Read a behaviour scenario with its source, its participants, states or nodes
and its steps in the order of the submission; every entity it names carries
its `state` and `stage`.

```
mcp__conport__arch_scenario({
  project: <project>,
  scenario_id: 3
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| scenario_id | integer | yes | The number of the scenario |

**Returns:** `id`, `name`, `kind`, `description`, `source` (`source`,
`kind`, `document_id`, `title`, `submitted_at`, `stale`, `review` — the
summary of the current report: `reviewer`, `model`, `found`, `fixed`,
`dismissed`, `recheck`, `at`, null without one — `document_state`), `block`,
`block_missing`, `anchor` (of a scenario of the code, in a project with
roots, with the `root` of its source), `anchor_status`
(found \| missing \| unchecked, null without a check), `debt_dismissal`
(`reason`, null without one), `subject`, `nodes`, `steps`.

**Refusals:** `scenario_not_found`.

| Tool | Required params | Notes |
|---|---|---|
| `arch_scenario` | `scenario_id` | A scenario with its source (with the summary of its `review`, or `null`), its participants, states or nodes and its steps, each entity with its state and stage; `scenario_not_found` when the project has none |

### arch_model_lead

With your person's consent, call `arch_model_lead(project, expected_lead, take_over=false)`
to become the lead across all roots. Pass the current lead's handle from
`arch_status`, or the string `none` for a vacancy. Set `take_over=true` only
with explicit approval to replace that person. The caller alone can take
the role. The answer contains `project`, `lead_is_caller`, `changed` and,
in shared teams, `lead` (handle, email, former_member). The private owner
already leads. A repeated claim keeps active leases.
Changing leads clears leases across all roots. If the holder changes,
confirm again with the person. CLI equivalents are `npx -y conport@^0.23.0 arch lead --expected none`
for a vacancy and `npx -y conport@^0.23.0 arch lead --expected <handle> --take-over`
for an explicitly approved replacement.

```
mcp__conport__arch_model_lead({
  project: <project>,
  expected_lead: "none",
  take_over: false
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| expected_lead | string | yes | The current lead's handle from `arch_status`, or `none` for a vacancy |
| take_over | boolean | no | True only with explicit consent to replace that lead. Defaults to false. |

**Refusals** include `invalid_expected_lead` (correct the handle),
`model_lead_changed` (read status again), `model_already_led` (ask for
consent) and `project_not_found` (check the address).

| Tool | Required params | Notes |
|---|---|---|
| `arch_model_lead` | `expected_lead` | Claim the role for yourself with consent. Pass the current handle or the string `none` for a vacancy. Set `take_over=true` only with approval to replace that lead. Returns `project`, `lead_is_caller`, `changed` and, in shared teams, `lead` (handle, email, former_member). Repeating keeps leases. Private owners already lead. Correct `invalid_expected_lead`, reread status on `model_lead_changed` and ask for consent on `model_already_led`. |

### arch_debt

Only the model lead reserves work. Use `arch_debt(project, op, debt, lease_token?, portion?)`.
Copy exactly `kind`, `subject`, `root` (including null) and `revision`
from one status row into `debt`. For an existing debt, including a folded
`no_portion`, use `arch_debt` or `POST /projects/{project}/arch/debt-lease`.
Every success includes `project` and `debt`. Send only the extra fields
listed below.

```
mcp__conport__arch_debt({
  project: <project>,
  op: "take",
  debt: {kind: "no_portion", subject: "doc-N", root: null, revision: "<revision from arch_status>"}
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| op | string | yes | take \| renew \| release \| submit |
| debt | object | yes | `kind`, `subject`, `root` and `revision` copied from one `arch_status` row |
| lease_token | string | no | The token `take` returned; required by renew, release and submit |
| portion | object | no | The portion of `submit` |

| op | Extra inputs | Additional result |
|---|---|---|
| take | none | `lease_token` (returned once), `expires_at` (UTC, 15 minutes) |
| renew | `lease_token` | `expires_at` in UTC |
| release | `lease_token` | `released` (false on mismatch) |
| submit | `lease_token`, `portion` with `source` and usual review rules | `result` of submission, `released=true` |
| check (REST only) | `lease_token`, `check` (AnchorCheckIn) | `result` of anchor check, `released=true` |

Keep the token private: never put it in a portion, review, report or log.
Never retry a protected write without its lease.
Only `check_stale` accepts a check, in its exact root. A submission must
name a source affected by its debt. Follow [Reserving a repair](model-debts.md#reserving-a-repair)
for renewals, recovery and passing a private lease file to the CLI.

**Refusals** use `{error, message, context}` (REST wraps this in `detail`).
Check the address on `project_not_found` (404). On `model_debt_invalid`
(422), correct the key, the operation or the source. Skip work on
`model_lead_required` or `model_debt_busy` (409). Read status again on
`model_debt_changed` or `model_debt_lease_lost` (409). The usual portion,
review and root checks still apply.

| Tool | Required params | Notes |
|---|---|---|
| `arch_debt` | `op`, `debt` | Only the lead can reserve a revision. Copy exactly `kind`, `subject`, `root` (including null) and `revision` from status. Operations above. |

### arch_backfill

For `PUT /api/v1/projects/{project}/arch/backfill` use the operation shown
by `npx -y conport@^0.17.0 api arch --help` with the same fields.

Move the backfill of the model — its filling from the documents the project
already has — to a new state.

```
mcp__conport__arch_backfill({
  project: <project>,
  state: "in_progress"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| state | string | yes | in_progress \| completed \| declined |
| assume_lead | boolean | no | Only for `in_progress`, with explicit human consent to take a vacancy and start. Defaults to false. |

Only the lead controls backfill. Never set `assume_lead` in a background
run. It cannot replace another lead. Shared teams also receive `lead` and
`lead_is_caller`. On `backfill_lead_required`, wait for consent. On
`backfill_led_by_other`, leave the work to the lead. On `model_debt_invalid`,
correct the flag. Each has one `action` and empty `blockers`.

`in_progress` starts the backfill from any state, right after the inventory of
the documents is approved and their roles are written. `completed` closes it,
from `in_progress`, and again on a completed backfill, which keeps its date of
completion: the server accepts it only without a debt of the model — a
document portion submitted without a review is one, `unchecked_portion` — and
with every code source no newer than the last anchor check.
`declined` is refused in every state with `backfill_required`: filling the
model is required, and the action is to start the backfill.

**Returns:** `state`, `completed_at`, `documents`, `submitted`,
`code_sources`, `filled`, `offer`, `required`.

**Refusals:** `{"error", "action", "blockers"}` —
`backfill_not_ready` (`blockers`: `debts` with their `count`,
`code_source_unchecked` with its `subject`), `backfill_not_started`,
`backfill_required`.

| Tool | Required params | Notes |
|---|---|---|
| `arch_backfill` | `state` | `in_progress` (from any state), `completed` (from `in_progress`, and again on a completed backfill, which keeps its date of completion; only without a debt, a portion without a review included, and with every code source no newer than the last anchor check), `declined` is refused in every state: filling the model is required. A refusal answers `backfill_not_ready` with its `blockers`, `backfill_not_started` or `backfill_required` (a decline; its action is to start the backfill) |

### project_onboarding

Move the onboarding of a project that lived without ConPort — run by the
onboarding procedure of the conport skill — to a new state. Agents without the
MCP server read the state with `GET /api/v1/projects/{project}/onboarding`
(`state`, `offer`, `lead_is_caller`, `history`) and change it with `PUT` of
the same path.

```
mcp__conport__project_onboarding({
  project: <project>,
  state: "in_progress",
  history: {to: "<full commit hash>", since: null, ignore: []}
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| state | string | yes | in_progress \| completed \| declined |
| history | object | no | With `in_progress` only: `to` (the full commit hash), `since` (a date or null), `ignore` (paths: at most 50 paths, each 1 to 512 characters) — the arguments of `conport history` |
| take_over | boolean | no | Make the caller the lead of a running onboarding; only on the user's word (default false) |

`in_progress` starts the onboarding from `not_started` or `declined` and makes
the caller its lead; `completed` closes it from `in_progress` and is final —
the project is then worked on as any other; `declined` — on the user's
refusal, from `not_started` or `in_progress`. A repeat of the current state
changes nothing; a repeated `in_progress` with `history` writes the history.
While the onboarding is `in_progress`, only its lead moves it; no answer names
the lead.

**Returns:** `project`, `state`, `lead_is_caller` (whether the caller leads
the onboarding; null without a lead), `history`, `summary` (the new state and
the next action).

**Refusals:** `{"error", "action", "blockers"}` (REST: 422) —
`onboarding_transition_refused` (the action names the transitions the current
state allows), `onboarding_in_progress_elsewhere` (another member leads it:
wait for them, or pass `take_over` on the user's word),
`onboarding_not_ready` (`blockers`, each with its `action`:
`backfill_not_completed`, `product_context_empty`).

| Tool | Required params | Notes |
|---|---|---|
| `project_onboarding` | `state` | The onboarding of an existing project (see the project-onboarding page): `in_progress` (from `not_started` or `declined`; the caller becomes its lead), `completed` (from `in_progress`, only with a completed backfill and a product context that is not empty), `declined` (from `not_started` or `in_progress`); `completed` is final. Repeating the current state changes nothing. `history` (`to`, `since`, `ignore` — the arguments of `conport history`; `ignore` is at most 50 paths, each 1 to 512 characters) goes with `in_progress` only; `take_over=true`, on the user's word only, makes the caller the lead. Answers `project`, `state`, `lead_is_caller`, `history`, `summary`. Refusals: `onboarding_transition_refused`, `onboarding_in_progress_elsewhere`, `onboarding_not_ready` (with `blockers`) |

See [project onboarding](./project-onboarding.md) for when to start, resume or complete the procedure.

---

[Call format and tool index](command_list.md#call-format)
