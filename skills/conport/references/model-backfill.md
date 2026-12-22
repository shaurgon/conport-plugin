# Filling the model of an existing project

A project that lived before its model has documents and code, but no model of
them. This procedure builds that model: today's structure taken from the code,
history and reasons taken from the documents, decisions attached to entities,
the planned told apart from the built, and nothing outdated looking current.
It is a procedure of this skill: no command of the plugin and no tool of its
own runs it. The rules of a portion — types, fields, scenarios, refusals — are
the section *PROJECT MODEL* of the skill; this file says only what the backfill
adds.

**It is required.** A project with documents or decisions and no model is
searched without the model, and `init` tells the model lead it is required
(`backfill.required`). There is no decline: `arch_backfill` with `declined`
is refused with `backfill_required`.

For the rules of a portion read [PROJECT MODEL](./project-model.md#project-model). If `arch.backfill.required` or `projects_without_model` brought you here, check the session and onboarding state before starting.

### When to fill the model

Only the model lead prepares, starts, resumes and completes the backfill.
Confirm support for leadership and leases first. Check `arch_status`
(CLI `npx -y conport@^0.23.0 arch status`) for `lead_is_caller=true` in shared teams.
The verified private user leads implicitly. A count, search warning or
onboarding role alone gives no authority. Without a person never claim
the role or start an inventory. If another member leads, wait for their
accepted result. For a vacancy or handover see [step 8](./project-onboarding.md#step-8-model-from-the-documents).

A project that lived before its model is filled by the procedure
`references/model-backfill.md` of this skill: six steps — skeleton,
inventory, pass, what is gone, decisions, debts. Read it before the first
step and follow it; one session runs the backfill of a project, and the user
of the project approves what it asks to approve.

**The onboarding of a project runs the backfill itself**, at its step 8
(`references/project-onboarding.md`): while the key `onboarding` of `init` is
`in_progress`, `instructions` carries no line saying the model is required,
and the key `required` of `backfill` stays as it is.

The following signals apply only to the lead with the relevant tools.
The key `backfill` of the section `arch` of `init` carries `state`
(`not_started`, `in_progress`, `completed`, `declined`), `completed_at`,
`documents` and `submitted` (the documents with the role `structure` or
`history`, and those of them with a portion), `offer` and `required`.

- **While the backfill runs**, the debts `no_portion` by the role of a document
  are not listed one by one: `instructions` carries the line
  `Backfill: K of M documents submitted` instead. In a session that does not
  run the backfill the line is a notice, not a task: print it and go on with
  the session's own work. The other debts stay listed, each with its action.
- **Filling the model is required.** When the project has documents or
  decisions but no model, search runs without it and `required` is true,
  whatever the state of the backfill — a decline made before is no
  exception — except a project whose backfill is `completed` with no
  portion; one portion makes the model required again. Only a session with a person — `init` called with
  `questions=true` — gets the line in `instructions` that says so
  (`Model required: …`); a routine or a subagent (`questions=false`) gets the
  key `required` alone and leaves it: it has nobody to approve the inventory.
  While the backfill runs, no session gets the line: one session runs the
  backfill of a project, and another gets the progress line alone and starts
  no second one.
  When the line is given, tell the user once that the model is required, then
  confirm the start separately and follow the procedure.
  There is no decline: `arch_backfill(project, state='declined')` is refused
  with `backfill_required`, whose action is to start the backfill. `offer`
  (documents older than the model, the backfill not started) is kept for
  older clients; go by `required`.
- **A rollback** of the backfill is never your own step: it runs only on the
  user's word, as the procedure's part *Rollback* says.

During onboarding follow [Step 8. Model from the documents](./project-onboarding.md#step-8-model-from-the-documents). Resume at [Step 2. Inventory](./model-backfill.md#step-2-inventory) because onboarding already built the skeleton.

→ Deep detail: live docs `projects/architecture-model`; parameters in
`references/command_list.md` → *Project model*.

---

## The frame

Six steps, in this order:

| Step | What is done | Done when |
|---|---|---|
| 1. Skeleton | The entities of the code, unit by unit, submitted as `code:<unit-name>` sources (`code:<root>:<unit-name>` in a project of several roots); the anchor check run | Every unit of the list has its source in every root; the anchor check ran in every root |
| 2. Inventory | Every document of the project gets a role; types, `supersedes` links, links to epics and disputed dates are corrected | The user's approval is recorded; every document of the inventory has a role |
| 3. Pass | The documents with a role submit their portions, oldest first | No debt `no_portion` is left |
| 4. What is gone | Things of the documents not found in the code are marked by the portion of the result document | The result is submitted and the user has read it |
| 5. Decisions | Every active decision is attached to an entity | Every active decision is attached, or named in the result as not about the structure |
| 6. Debts | The debts of the model are cleared | `arch_backfill(project, state='completed')` is accepted |

- **One backfill session per project.** To resume, read the state of the
  backfill (`arch_status`), the inventory document, the list of portions
  (`arch_sources`) and the debts: they show which step runs and which
  documents are submitted.
- **The session of the project fills it**, in the project's repository. In a
  project of several roots the skeleton is built per root: step 1 runs in the
  repository of each root, and the other steps run once, from the repository
  of any root, after step 1 has run in every root. "The code" of those steps is
  the skeleton and the code of all the roots, not the tree of the current
  repository: step 4 marks nothing removed that lives in another root.
- **Approval.** At every step below where something is approved, the user of
  the project approves it, by their word in the session. The backfill of a
  project of another team is approved by a user of that team.
- **Documents are not rewritten.** A document created after the inventory is
  approved is not part of the backfill: it lives by the ordinary rules of the
  model.
- **The cost.** Every document portion is reviewed before it is submitted,
  on the user's side: up to two reviewer runs per document on the user's
  model, not counted in the usage of the team; step 3 starts with an
  estimate for the user.

## Step 1. Skeleton

Apply the [inventory write rules](#step-3-pass) to each source throughout
all six steps, including the skeleton and result. Mandatory anchor checks
on your own submissions remain ordinary delivery checks.

**A unit** is found by its version file: `pyproject.toml`, `package.json`,
`plugin.json`, `orca-plugin.json`, `Cargo.toml`, `go.mod`.

- A directory with a version file is a unit.
- A version file in a directory whose name starts with a dot (`.claude-plugin/`,
  `.cursor-plugin/`) makes its parent directory the unit.
- A `package.json` with `workspaces` whose directory holds no files of its own
  besides nested units and service files (`package.json`, lock files,
  `.gitignore`, `.npmrc`, `README*`, `LICENSE*`, `CHANGELOG*`) is the root of a
  workspace, not a unit.
- A version file under a path of the noise does not count (dependencies,
  builds, tests: `node_modules/`, `dist/`, `test/`, `tests/` and the like).
- A file belongs to the deepest unit.
- The files outside every unit make up the root (`code:root`).

`npx -y conport@^0.17.0 arch suggest --json` applies this rule to the tree of
`HEAD` and proposes the units with their labels, the parts of each unit — its
hot directories over the whole history of commits, and with a `codegraph`
index also the large ones — and, with that index, the imports between the
parts of one unit; with a project and its server it marks the candidates the
model already covers. It reads the history of git, the `codegraph` index when
there is one and, for the marks, the server; it submits nothing: the list is a
proposal, checked against the code like any other. The list of units with their labels is the first
table of the inventory (step 2) and is approved with it; until then the
skeleton is submitted by the proposed list.

**The label** of a unit's source is `code:<unit-name>`: lower case, no `/` —
the unit `cli/conport` → `code:cli-conport`. Every `code:` portion but a part portion, `code:root` too, introduces exactly one entity of the type `unit`, the unit of
its label, or it is refused `code_portion_unit`; `code:root` introduces a unit for the repository with the anchor `path` `.`. A unit with
more than 400 entities is split into `code:<unit-name>.<part>` sources; the
portion with the unit itself goes first. A part portion `code:<unit-name>.<part>` introduces no unit and takes the unit of `code:<unit-name>`.

**A project of several roots** — two roots or more, each a repository of the
product — builds the skeleton per root: step 1 runs in the repository of each
root, and every address carries its root: `code:<root>:<unit-name>`,
`code:<root>:root` for the files outside every unit, and
`code:<root>:<unit-name>.<part>` for a part. The address `code:<unit-name>`
is refused there with `code_address_needs_root`. A project of one root keeps
`code:<unit-name>`.

**What holds each part.** Write the unit and its parts with their `path`
anchors: the server infers the entity that holds each part a `code:` portion
introduces — the deepest entity of the portion whose `path` anchor contains
the part's, else the unit — writes its `contains` and names them in
`inferred_owners` of the answer. Claim `contains` yourself only where the
part belongs to another entity than that: a claimed `contains` ranks above
the inferred one.

**What is written out** — read the code through `codegraph` or the files:

- units and their parts — top-level packages and modules, no deeper than two
  levels; the parts `arch suggest` proposes are where the history of the unit
  goes;
- interfaces — only external ones, and by groups: the routes of one REST
  section are one entity anchored at their routes file, the tools of one MCP
  module are one entity, the commands of one CLI group are one entity. An
  interface is an entity of its own only when a document or a scenario names
  it;
- stores and data — databases and their tables;
- settings — the environment variables and flags the code reads;
- external systems — what the code reaches over the network or by starting a
  process;
- scenarios the code itself records (the part *Scenarios* of the skill), with
  an anchor.

**Anchors.** Every entity of the skeleton carries an anchor. The anchor check
checks only `path` and `symbol` anchors: an entity is built once it finds
one, and stays declared without one. A table is anchored as `table:<name>`,
never by the `path` of the migration that created it (migrations stay for
ever, so a dropped table anchored at one would stay found and owe
`removed_but_present` with nothing to delete). A `table` anchor names the
table and is not checked: a table anchored by it alone stays declared. A
setting is anchored by the `symbol` of its settings field or the `path` of the
file that reads it. In a project of
several roots an anchor of a `code:` portion takes the root of its source; a
`path` or `symbol` anchor of a document portion (step 3) names it in `root`,
or the portion is refused `anchor_root_missing`.

**Relations of the skeleton** — `contains`, and only those `calls`, `reads`
and `writes` the code shows: `calls` — a direct import and call between parts,
or a call to an external system through a client with a set address; `reads`
and `writes` — an SQL statement naming the table in the code of the part. A
relation through dependency injection, a queue or a name in a setting is not
submitted: the documents bring it.

**The count.** Check the count against the code: tables against the
migrations, routes against the API description or the route files, tools
against their registry. A difference goes into the inventory.

**After every `code` portion** run `npx -y conport@^0.17.0 arch check` in the
repository of the root the portion describes — the repository root of a
project of one repository. A skeleton submitted earlier grows by submitting the same
source again: read it with `arch_source`, add to it, submit it. No tool of its
own builds the skeleton: it is this step.

**A project without local code** (documents only) skips steps 1 and 4: a thing
without code stays planned, and nothing is checked against the code.

## Step 2. Inventory

Verify the role in `arch_status` on entry and after any handover. The
successor continues the current inventory and accepted portions. If
`in_progress`, resume at the first unfinished row. Do not start again.

**The inventory** is a ConPort document "Model backfill: inventory", type
`other`, role `none`, with two tables:

1. Units: directory, label, number of entities of the skeleton, differences of
   the count.
2. Documents: number, date of creation, type, new type, role, reason,
   replaces, epics.

**The role.** Every document of the project gets a role; no role is set
automatically:

- `structure` — describes what exists now;
- `history` — describes what has already been replaced;
- `none` — ideas, audits, runbooks, notes, plans and text drawn from other
  records.

Set the role by a quick read — the headings and the opening of each section —
and by checking the things the document names against the code: a document
whose things are not in the code is a candidate for `history`. The full read
comes in the pass. A `runbook` document gets the role `none`; when it
describes how the system is built, give it a new type first, then the role.

**Historical plans.** Give every `plan` its own numbered row with role
`none`, including the numbers in the onboarding draft. For each `doc-M` call
`get_linked(project=<project>, item_type='doc', item_id=M, relationship='derived_from', direction='outgoing', after=0)`.
Pass each `next_after` as `after` until `next_after=null`. For every document
target read `get_document(project=<project>, document_id=<target_id>)`
and check `doc_type=spec`. A shared epic or a link to `other` is insufficient.
If a page or target cannot be read, retry and leave the result unresolved.
Only after a complete check with no spec put “план без спеки” in that
plan's reason, with the known epic and any ambiguity. Continue the pass.
Keep an old spec without a plan as it is.

The note creates no debt. The plan rule for `no_portion` applies to an
active spec without a portion when the spec and a plan clarify the same
epic and the plan was created after the project's first model portion.
It covers a spec with no role or, before backfill, one with `structure`
or `history`. During and after backfill those two roles independently
require a portion. A document with role `none` never owes one.

**Corrections on the way, all before the first portion of the document:**

- a wrong type — the column "new type". A new type other than `spec` or
  `architecture` withdraws the portion of a document without a role, so for a
  document without a role that already has a portion: write its role first,
  then change its type;
- "replaces" — a `supersedes` link from the newer document to the older one:
  `link_items(project, source_type='doc', source_id=<new>, target_type='doc', target_id=<old>, relationship='supersedes')`.
  It does not touch the model: it hints at the role and at what replaced what;
- the epic — propose the missing `clarifies` links from the document to its
  epic, from the document's links to tasks; a document without an epic stays
  so;
- a disputed date — a document whose date in its title or text differs from
  its date of creation goes into a list with the proposed date. The user
  approves the list with the inventory; the operator of the server sets the
  dates before the pass. When the user has no access to the operator of the
  server, no step waits for it: the pass goes by the current dates of
  creation, and the result names the documents with disputed dates in one
  line. The order of the model follows the date of creation.

**Approval.** The user approves the inventory by their word, as a whole or
after rows are edited. Then record the decision with `sync_decision`, write
the roles —
`update_document(project, document_id, model_role='structure' | 'history' | 'none')`
for each document — and right after that call
`arch_backfill(project, state='in_progress')`. Writing a role does not start
the backfill. If the role is vacant at this point, only with explicit
approval both to lead and to start may the person use
`arch_backfill(project, state="in_progress", assume_lead=true)` instead.
Never use that flag to displace someone.

**What a role does to a portion:**

- The role `none` on a document with a portion withdraws that portion.
- The role `history` on a document with a portion keeps the portion and
  deletes the scenarios of that portion: a history source carries no
  scenarios.
- The role `structure` on a document with a portion keeps it; a change between
  `structure` and `history` recomputes the model.
- A change of type on a document with the role `structure` or `history`
  leaves its portion alone; a document without a role that already has a
  portion loses it to a type other than `spec` or `architecture` — the
  correction above writes the role first.
- A wrong role is corrected to the right one; never empty it.

## Step 3. Pass

**Inventory writes.** Before reading a source check the role and full
debt list with `arch_status`. With no debt for the row use
`arch_submit(project, portion=portion, as_backfill=true)` or
`npx -y conport@^0.23.0 arch submit portion.json --as-backfill`. An existing debt,
even a `no_portion` folded into progress by `init`, requires `arch_debt`.
Follow [Reserving a repair](model-debts.md#reserving-a-repair) before
reading sources, through every review and recheck, and on any lost lease.
Never combine the inventory flag and a lease. Recheck status if the server
rejects an inventory submission because a debt appeared.

**Before the pass** tell the user the estimate: the number of documents with
a role, their total length in characters, and up to two reviewer runs per
document on the user's model. `content_length` of `list_documents` counts
bytes — one to four per character, two for a Cyrillic letter — so the sum of
`content_length` bounds the total length from above: give it as "at most N
characters".

**The order** — by date of creation, then by number.

**The path of development.** Today's code differs from what the first
documents discussed: the product grows, documents go out of date, and some
entities are replaced by others. By the original intent the pass walks the
project's path from its beginning to its current state: each document is read
as the project stood on its date, not checked against today's code. A thing an
early document names that the code no longer has is neither an error of the
document nor a reason to skip it: submit it as the document states it, and a
later document or step 4 marks what replaced it. Never rewrite an old
document's claims to fit the current code, never invent a removal inside an
old document, and never rename an entity to get past a refusal.

Before reviewing a document read [The review of a document portion](./model-review.md#the-review-of-a-document-portion).

**The review.** Every document portion is reviewed before it is submitted,
in the order of the part *The review of a document portion* of the skill's
section *PROJECT MODEL*: the input directory
(`npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir>`),
the reviewer, every finding fixed or dismissed with a reason, one recheck
when something was fixed, and the portion submitted with `review`. A long
document is reviewed like any other: the reviewer reads it block by block.
When the reviewer fails twice on a document, submit the portion without
`review`, tell the user, and go on with the pass: the portion owes
`unchecked_portion`, and the result names it.

**A thing of the document** is looked for in the code (`codegraph` or the
files), not only in the skeleton: the skeleton is two levels deep. Found —
name the entity of the skeleton by its name, or introduce a new one with an
anchor. Not found — submit it without an anchor; step 4 decides its fate.

**A part needs the entity that holds it.** A portion of a document whose
role is not `history` that introduces a component, an interface, data or a
setting no active entity of the model holds by an active `contains` — from
this portion, another source or the server's inference for the code — is
refused `part_without_owner`: claim
`contains` to it from the entity that holds it, or leave it out of the
portion.

**A mention needs an entity the model already has.** The pass goes oldest
first, so an early document may name a thing that only a later document
introduces. Write `mentioned` only for an entity `arch_names` lists (or one
an earlier portion of this same document held); a mention of anything else is
refused `entity_without_ground`, since a mention introduces nothing. When the
document speaks of the thing, introduce it in this document with
`introduced` and the block that names it; the later document then mentions or
changes it.

**A history source** (role `history`) submits entities and relations, and no
scenarios. Its claims set no current state: they go into the history of the
card. A portion of a document with the role `history` that carries a
non-empty `scenarios` is refused `scenario_malformed` by the rule
`history_source`; its action: Submit the portion of a document with the role
history again without the field `scenarios`. The reviewer raises no
whole-scenario finding for such a document.

**State at the document source.** For a non-history document, relations and
all scenario entity references use the source position `(created_at, id)`.
Document claims, history claims included, are cut at that position and folded
normally with undated code claims. A later removal does not require rewriting
valid earlier actions, removing participants, or reviving the current entity.
`introduced` and `changed` can restore state; `mentioned` cannot. Names,
aliases, types, existence, grounds and ownership keep their current checks.
Mutations recheck affected accepted document references atomically. For code
admission and code participant debts the state stays current. Correct an
actual violation at the source position, preserving valid earlier history.

**Two documents of the structure contradict each other** — the later one
wins. When the code says otherwise, the correction is a `changed` claim in the
result document (step 4), and the contradiction goes into its table.

**Limits:**

- A document that yields more than 150 entities or 30 scenarios: the portion
  carries the top level, and the rest goes into the row "did not fit" of the
  result.
- A document with nothing to extract submits an empty portion: it closes the
  debt.

**Decisions on the way.** A portion names the decisions its document refers
to — the document's links to decisions and the numbers in its text — in
`decisions` of the entity.

## Step 4. What is gone

**The result document** is "Model backfill: result", type `other`, role
`structure`, created after the pass so that it comes last in the order of the
model. More than 150 entities — "Model backfill: result 2" and on. It is the
source of the claims no document grounds: the ground of each claim is the
block of the table of the result that holds its row.

**A thing a document introduced, not found in the code, and removed by no
document:**

- the document `clarifies` an epic neither `DONE` nor `CANCELLED` — planned;
  no claim;
- a document with the role `structure`, active, not replaced by a
  `supersedes` link and without an epic — planned; it goes into the table
  "without epic and without code" for the user to read;
- otherwise — gone: the portion of the result claims it `removed` with the
  reason "not found in code", or `replaced` with `replaced_by` when the
  skeleton has the entity that replaced it.

The user is not asked about each one: the user reads the result as a whole; a
row they disagree with is edited, and the portion of the result is submitted
again.

**An entity no living source holds** — one only a history, archived or
replaced document introduced, or one only mentioned, with no anchor, no
relation and no scenario: the server folds it `removed` itself, its card
carries `state_reason: "no_living_source"`, and `arch_status` counts it in
`no_living_source`. There is nothing to claim for it. A thing that still
exists without an anchor (an external system the code reaches) is introduced
in the portion of the result, with a relation when the documents name one,
and becomes active again.

**Each debt `part_without_owner`** is a component, interface, data or setting
nothing active contains; the parts of the `code:` portions get the
`contains` the server infers, so the debt is left mostly for the parts of the
documents. Claim the relation `contains` to it from the unit or
component that holds it, in the portion of a living source that names it, or
claim it `removed` there if it is gone. At most 12 debts of the kind are
listed at a time, the parts with the most relations first; the last one
counts the rest, and they come in as these are paid.

**A document submitted again after this step** keeps its original relation
actions and scenario participants when they are valid at the document source
position `(created_at, id)`. A later removal or replacement alone does not
require rewriting that earlier history. Correct a reference only when it is
invalid at that source position, under the state rules of Step 3; code
admission and code participant debts continue to use current state. The full
current fold still keeps the later retirement.

## Step 5. Decisions

The active decisions without an entity are the key `unlinked_decisions` of
`arch_status` while the backfill runs: `total`, `ids` and `next_after`. Read
it page by page — the next call is
`arch_status(project, unlinked_after=<next_after>)` — until `next_after` is
null — that page is the last, even when its `ids` are not empty.

For each decision look for the entities by the names and aliases in its text
and by `search`, and attach it in the portion of the result: the decision's
number in `decisions` of the entity, with the action `mentioned`. A decision
not about the structure is a row of the table "decisions without an entity".

## The tables of the result

| Table | Columns |
|---|---|
| 1. **Removed and replaced** | entity, type, introduced by document, action, replacement, reason |
| 2. **Without epic and without code** | entity, type, document |
| 3. **Contradictions of documents** | entity, documents, what they say, what the code says |
| 4. **Did not fit** | document, what did not fit into its portion |
| 5. **Unchecked portions** | document, why its portion went without a review |
| 6. **Decisions without an entity** | decision, why it is not about the structure |
| 7. **Trust summary** | the number of entities, the share of built entities, the number of removed entities, the number of unchecked portions (submitted without a review), the number of documents without an epic, the number of decisions without an entity |

When the dates were not set before the pass: one line naming the documents
with disputed dates, from the list of the inventory (step 2).

## Step 6. Debts

As lead, reserve each free group from `arch_status` with `arch_debt` before
work. Follow [Reserving a repair](model-debts.md#reserving-a-repair) and
use `npx -y conport@^0.23.0 arch check --lease-file <path>` for `check_stale`. Recheck
status after each write. Skip busy groups and defer completion while any
remain. Once clear, verify the role and
call `arch_backfill(project, state='completed')`. A refusal
`backfill_not_ready` names what blocks the completion in `blockers`; clear
each item and call again:

- `debts` — the model still owes work: clear the debts of `arch_status`. A
  document portion submitted without a review owes `unchecked_portion` like
  any other debt: run the reviewer on the portion and submit it again with
  `review`;
- `code_source_unchecked` — a `code` source was submitted after the latest
  anchor check of its root. If no check debt exists, run the outstanding
  delivery check in that root with `npx -y conport@^0.17.0 arch check`.

## Refusals

| Code | When | Do exactly this |
|---|---|---|
| `backfill_not_ready` | `completed` while a debt of the model or a `code` source newer than the anchor check is left; `blockers` names each | Clear each item of `blockers` by its kind, as the backfill procedure says, then repeat the call. |
| `backfill_not_started` | `completed` before the backfill started | Start the backfill first: arch_backfill with state 'in_progress', right after the inventory is approved. |
| `backfill_required` | `declined`, in any state: filling the model is required | Filling the model is required and cannot be declined: start the backfill by the backfill procedure of the conport skill, arch_backfill with state 'in_progress' right after the inventory is approved. |
| `backfill_lead_required` | the model has no lead and the person has not confirmed the start with `assume_lead` | Leave the backfill until your person explicitly consents. |
| `backfill_led_by_other` | another member leads the model | Leave the backfill to the model lead. |
| `model_debt_invalid` | `assume_lead` with a state other than `in_progress` | Check the parameters against the operation description. |

## Rollback

The rollback runs only on the user's word, never as a step of your own; no
refusal prescribes it. `npx -y conport@^0.17.0 arch withdraw --all` shows what
would be removed — without `--apply` it removes nothing. With `--apply` it
withdraws every source of the project, documents and code alike: the state of
the backfill returns to the start. The roles, types and links of the documents
stay; the attachments of decisions to entities are removed with the entities,
and step 5 attaches them again on the next pass.

**Rollback.** `npx -y conport@^0.17.0 arch withdraw --all` reports every
source of the project and removes nothing; with `--apply` it withdraws them
all, documents and code, in one transaction and returns the backfill to
`not_started`. The roles, types and links of the documents stay. It runs only
on the user's word.

## After the backfill

In a project whose model has `code` sources: merge an epic that changed the
code into the main branch with `--no-ff`, then run
`npx -y conport@^0.17.0 arch check` in the repository root on that branch —
in a project of several roots, in the repository of each root the epic
changed. This delivery check runs regardless of role. Only the model lead
works on the resulting debts, following [Reserving a repair](model-debts.md#reserving-a-repair).
For `code_portion_stale` reserve first, then read the paths its `detail`
names, bring the portion in line with the code and submit it again — as it is
when the model does not change. The debt sees files added, deleted and
renamed, not what changed inside a file: when the epic changed what a unit is
made of in its existing files, submit the portion of that unit again too.
After the last submission run the check once more: a `code` portion newer
than the check owes `check_stale`. A debt `area_uncovered` asks for a hot
directory no entity is anchored in: describe it in the portion of its unit
with an anchor `path`, or add it to `arch.ignore` with its reason.

## Backfill during onboarding and after setup

**Filling the model is required.** A project that has documents or decisions
but no model — no entity — is searched without it: by vector and full text
alone, with no record reached through an entity or a scenario. Such a project
is told so wherever it is read:

- For the model lead `init` carries `arch.backfill.required: true`, whatever the state of the
  backfill — a decline made before is no exception — except a project whose
  backfill is `completed` with no portion; one portion makes the model
  required again. A session with a person gets the line `Model required: …`
  in `instructions`; a run with `questions=false` gets the key alone. While the backfill runs, the line is
  not given — one session runs it, and another gets the progress line alone —
  nor while the onboarding of the project runs: it fills the model itself.
- `arch_status` carries `required` in `backfill`.
- `search` names the projects of its scope without a model in
  `projects_without_model`, by handle — MCP and REST alike — and the MCP
  `_summary` says filling them is required.
- The dashboard shows a strip on every page of such a project, with a link to
  this section.

There is no decline: `arch_backfill(project, state='declined')` is refused in
every state with `backfill_required`, whose action is to start the backfill.

A project that lived before its model has documents and code but no model of
them. The **backfill** builds it: today's structure from the code, history and
reasons from the documents, decisions attached to entities, the planned told
apart from the built. It is a procedure of the conport skill, in six steps;
the session of the project runs it in the project's repository — in a project
of several roots step 1 runs in the repository of each root — and the user of
the project approves what it asks to approve.

| Step | What is done | Done when |
|---|---|---|
| 1. Skeleton | The agent writes the entities of the code unit by unit as `code:<unit-name>` sources, `code:<root>:<unit-name>` in a project of several roots (`cli/conport` → `code:cli-conport`; a unit over 400 entities is split into `code:<unit-name>.<part>`), from the units, labels and parts `npx -y conport@^0.17.0 arch suggest --json` proposes, and runs `npx -y conport@^0.17.0 arch check` | Every unit has its source; the anchor check ran |
| 2. Inventory | A document "Model backfill: inventory" gives every document a role; types, `supersedes` links, links to epics and disputed dates are corrected | The user approved it; every document has a role |
| 3. Pass | The documents with a role submit their portions, oldest first | No debt `no_portion` is left |
| 4. What is gone | Things of the documents not found in the code are marked `removed` or `replaced` by the portion of "Model backfill: result" | The user has read the result |
| 5. Decisions | Every active decision is attached to an entity | Each is attached or named in the result as not about the structure |
| 6. Debts | The debts of the model are cleared | The backfill is `completed` |

No tool of its own builds the skeleton: the agent reads the code and writes
it. A project without local code skips steps 1 and 4.

**The role of a document** in the model is `structure` (describes what exists
now), `history` (describes what has been replaced) or `none` (ideas, audits,
runbooks, notes, plans, text drawn from other records). It is set by the
inventory, never automatically, with `update_document` and its parameter
`model_role`; `list_documents` filters by it. A document with the role
`structure` or `history` submits a portion whatever its type. The role `none`
withdraws the portion of a document that has one; the role `history` keeps it
and deletes its scenarios. A history source sets no current state: its claims
go into the history of the card, marked so, and an entity only it names exists
with its fields.

**The state of the backfill** is `not_started`, `in_progress`, `completed` or
`declined`, with the date of completion; `declined` is what a decline made
before this release left. `arch_backfill(project, state)` moves it:
`in_progress` from any state, right after the roles of the inventory are
written (writing a role does not start it); `completed` from `in_progress`,
and again on a completed backfill, which keeps its date of completion.
Refusals: `backfill_not_ready` (something still blocks the completion, named
in `blockers`), `backfill_not_started`, `backfill_required` (a decline, in any
state). The completion needs no debt — a document portion
submitted without a review owes one — and every `code` source checked against
the code since its submission.

While the backfill runs, the debts `no_portion` of the documents with a role
count — and `init` folds them into one line, "Backfill: K of M documents
submitted", so a session that does not run the backfill is not handed a
hundred debts; `arch_status` lists the active decisions without an entity
under `unlinked_decisions`, a page at a time (`unlinked_after`). The key
`offer` of `backfill` — documents older than the model, the backfill not
started — is kept for older clients and gives no line: the warning goes by
`required`.

**Within the onboarding.** A project that lived without ConPort at all — code
and a git history, few documents or none — is connected by the onboarding
procedure of the conport skill (see the project-onboarding page). It writes
the skeleton of the code at its step 3 and runs the backfill from its step 2
at its step 8, with the project overview it wrote among the documents of the
inventory, with the role `structure`; without documents of the repository the
overview is the only one. The onboarding is completed only after the backfill
is. While the onboarding is `in_progress`, `init` gives no line saying the
model is required — the onboarding fills it itself — and the key
`arch.backfill.required` stays as it is.

**Limits.** A document portion carries at most 150 entities and 30
scenarios; the rest goes into the result as "did not fit". Every document
portion of the pass is reviewed before it is submitted (see *Review before
submission*); a long document is read by the reviewer a block at a time.

During [Step 8. Model from the documents](./project-onboarding.md#step-8-model-from-the-documents) read [The review of a document portion](./model-review.md#the-review-of-a-document-portion) for each document portion. For a user-requested withdrawal read [Rollback](./model-backfill.md#rollback).

For delivery checks and debt repairs after a merge see
[After the backfill](#after-the-backfill).

Read [The anchor check](./model-code.md#the-anchor-check) for the facts of git and [Debts of the model in init](./model-debts.md#debts-of-the-model-in-init) for each action.
