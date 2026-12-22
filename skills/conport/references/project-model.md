# Project model guide

The **project model** is the graph of what the system a project builds is made
of: entities and the relations between them, each of a closed set of types.
An agent writes it, the server checks it, and the Architecture section of the
dashboard draws its views from it — what the system consists of, what each
spec brought in, what is planned and what is built — and, from its
**scenarios**, how the system behaves. The Graph section of the dashboard is
drawn from the model too, and search reaches records through it.

## PROJECT MODEL

The project model is the graph of what the system is made of: entities and
the relations between them, each of a closed set of types. You write it, a
reviewer on your side checks a document portion against its document before
you submit it, the server checks its form, and the Architecture section of the
dashboard draws its views from it. The model is made of **portions**: what one
source says about the system. A source is a `spec` or `architecture`
document (`doc-N`), a document of any type the backfill inventory gave the
role `structure` or `history`, or a part of the code (`code:<label>`, as many
labels as you need; `code:<root>:<label>` in a project of several roots —
*Roots* below); a document with the role `none` is never a source. A new
submission of a source replaces its earlier portion as a whole and leaves the
other sources alone. A portion also carries the **scenarios** of its source —
how the system behaves, drawn from entities of the model: see *Scenarios*
below.

Read the matching section before you act. If the server has refused a call,
follow the action in that answer.

| When | Read |
|---|---|
| Choose the repository for `root` or name an anchor | [Roots](./roots.md#roots) |
| Describe behaviour or change `scenarios` | [Scenarios](./scenarios.md#scenarios) |
| Submit or resubmit a document portion | [The review of a document portion](./model-review.md#the-review-of-a-document-portion) |
| Submit a code portion or check its anchors | [A code portion for one unit](./model-code.md#a-code-portion-for-one-unit) and [The anchor check](./model-code.md#the-anchor-check) |
| Handle `portion_rejected` | [Refusals of a portion](./model-refusals.md#refusals-of-a-portion) |
| Act on `arch.debts` | [Debts of the model in init](./model-debts.md#debts-of-the-model-in-init) |
| Interpret `arch.backfill.required` or `projects_without_model` | [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project) |
| Trace a search hit or link a design decision | [Search through the model](./model-search.md#search-through-the-model) and [A decision names its entities](./model-search.md#a-decision-names-its-entities) |

| Trigger | Tool |
|---------|------|
| "What is the system made of?" | `arch_get` with `view='composition'` (`expand` opens units) |
| "What touches X?" / one entity and its neighbours | `arch_get` with `view='neighbourhood'`, then `arch_entity` for the card |
| "What did these specs bring in?" | `arch_get` with `view='contribution'` (one to three `documents`) |
| The whole model at once, with the decisions bound to its entities | `arch_get` with `view='graph'` (no other parameter; all active entities, their active relations and bound current decisions, without a node limit) |
| "Which part of the model is this file or symbol?" | `arch_lookup` |
| Before extracting a portion | `arch_names` (every page), `list_blocks` of the document |
| Review a document portion before submitting it | `npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir>`, then the reviewer `conport:model-reviewer` on `<dir>` (*The review of a document portion*) |
| Submit or replace a portion | `arch_submit` with its `review` (or `npx -y conport@^0.17.0 arch submit <file.json>`) |
| Change a portion | `arch_source` (or `npx -y conport@^0.17.0 arch source <source>`; its `-o <file>` writes the portion without `review`), edit, review, `arch_submit` |
| Take a source out of the model | `arch_withdraw` (or `npx -y conport@^0.17.0 arch withdraw <source>`) |
| "Which behaviour scenarios does the project have?" | `arch_scenarios` |
| One scenario with its participants, states or nodes and steps | `arch_scenario` |
| "What does the model owe?" | `arch_status` |
| Check the anchors against the code | `npx -y conport@^0.17.0 arch check` in the repository root; on `main` or `master` it also sends the facts of git (*The anchor check*); in a project of several roots, in the repository of each root (*Roots*) |
| Check the anchors and send no facts of git | `npx -y conport@^0.17.0 arch check --no-git` |
| Propose the units of the code and their parts from git history and, with a `codegraph` index, the imports between the parts | `npx -y conport@^0.17.0 arch suggest --json` (any branch; it submits nothing) |
| Fill the model of a project that lived before it | the procedure `references/model-backfill.md` |
| Start or complete the backfill | `arch_backfill(project, state)` — `in_progress`, `completed`; filling the model is required, so `declined` is refused (`backfill_required`) |
| The role of a document in the model | `update_document` with `model_role` — `structure`, `history`, `none` |

### What goes into the model

Before adding an entity or a relation, choose its type and check the allowed
endpoints in [Entities and relations](#entities-and-relations). If no type fits,
leave it out. If the work needs a new type, follow
[REPORTING TO THE SERVICE DEVELOPERS](./service-reports.md#reporting-to-the-service-developers)
for a `missing` report.

### When to submit a portion

The ordinary submissions below cover your own delivery. For a debt,
follow [Reserving a repair](model-debts.md#reserving-a-repair) before
reading sources. For inventory work follow [the pass](model-backfill.md#step-3-pass).
Those procedures govern the write even when using this page to draft a portion.

- **A spec gets its plan.** Once the plan of a `spec` document is imported,
  review the spec's portion and submit it with its `review`. A spec still
  changes while it is written and checked; it settles when its plan is
  imported, so the portion comes then, before the implementation. Its
  scenarios go in the same portion. Before `arch_submit` the portion goes
  through the review (*The review of a document portion*). In the
  Superpowers overlay this is the step right after `plan import`; without the
  overlay the rule is the same.
- **A spec is amended after its plan.** Read its portion (`arch_source`),
  bring it in line with the document, review it and submit it again.
- **An `architecture` document** has no plan: review and submit its portion
  whenever it is written or changed.
- **The code.** Write the skeleton yourself, reading the code through
  `codegraph` or the files: one unit per source `code:<label>`
  (`code:<root>:<label>` in a project of several roots, a skeleton per root).
  `npx -y conport@^0.17.0 arch suggest --json` proposes the units with their
  labels and their parts from git history and, with a `codegraph` index, the
  imports between the parts; it
  submits nothing, and what goes into the portion is yours to decide.
  Submitting one label leaves the others as they are; to add to a skeleton,
  read its portion, edit it and submit it again. Then run
  `npx -y conport@^0.17.0 arch check`. A debt `code_portion_stale` asks for a
  `code` portion again once files under its anchors were added, deleted or
  renamed.

**An edit of a document with a portion.** The answer of `update_document`
with a new body, `update_block`, `insert_block` and `delete_block` on a
document that has a portion carries `model_portion` when the portion is
stale after the edit, or when the edit changed blocks the portion does not
claim. REST carries the same hint when applicable, including on block
`DELETE` (200 with JSON containing `ulid` and `document_hash`).

- `{"stale": true, "blocks": [...], "action": ...}` — the portion is stale
  now: a block it claims changed or is gone, or the document has a new block;
  `blocks` names them all. Do exactly this: Read the portion with `arch_source`, bring the blocks named in `blocks` in line and submit it again.
- `{"stale": false, "unclaimed_blocks": [...], "action": ...}` — the edit
  changed blocks no claim of the portion names, so the portion owes no debt
  for them and nothing else will point at them. Do exactly this: These blocks carry no claim of the model portion: if they now introduce or change a part of the system, bring the portion in line and submit it again.

The model is on in a project once it has one portion, or while its backfill
runs or after it is completed; before that it owes nothing.

Before you send a changed document portion, read [The review of a document portion](./model-review.md#the-review-of-a-document-portion).

### How to submit a portion

1. **Read the names** of the model with `arch_names`, every page
   (`next_offset`), and name an existing entity by its name or an alias. Any
   other name makes a new entity; a rename carries the old name in
   `renamed_from`.
2. **Read the blocks** of the document with `list_blocks`: each claim of a
   document portion carries the ULID of the block it comes from in `block`.
3. **Write the portion**: `source`, `entities`, `relations` and, when the
   source describes behaviour, `scenarios` (*Scenarios* below). Each entity
   carries `name`, `type` (for a new one), `action`, `block` or `anchors`, and
   `note`; it may carry `description`, `aliases`, `technologies`,
   `properties`, `constraints`, `renamed_from`, `replaced_by` and `decisions`.
   The action is `introduced` (new in this source), `changed`, `removed`,
   `replaced` (with `replaced_by`) or `mentioned`. A relation carries `type`,
   `source`, `target` (names or aliases), `action` and `block`. A `code`
   portion takes only `introduced` and carries anchors, not blocks.
4. **Review a document portion** before you submit it: write the portion to
   a file and run the reviewer on it — *The review of a document portion*
   below. A `code:` portion is not reviewed: the anchor check checks it.
5. **Submit it** with `arch_submit(project, portion)`, the report of the
   reviewer in `review` of the portion, or write it to a file and run
   `npx -y conport@^0.17.0 arch submit <file.json>`. The answer carries
   `review_id`, the number of the stored report (null without one), and
   `inferred_owners`, the owners the server inferred for the parts of a
   `code:` portion (*A code portion for one unit*).
6. **A refusal** is `portion_rejected` with every error at once, each with its
   `code`, `subject` and `action`; nothing was written. Take the action of each
   error and submit again. `portion_invalid` is a portion off the schema: its
   message names the field.

A decision about an entity is linked by its number in `decisions` of the
entity, or with `link_items` (`decision` → `entity`, `clarifies`). A
submission only adds such links; it removes none.

For step 3 read [Scenarios](./scenarios.md#scenarios) or [A code portion for one unit](./model-code.md#a-code-portion-for-one-unit) as applicable. For step 4 read [The review of a document portion](./model-review.md#the-review-of-a-document-portion). If step 6 applies, read [Refusals of a portion](./model-refusals.md#refusals-of-a-portion).

## Entities and relations

| Entity type | What it is |
|---|---|
| `person` | The role of a person in the system |
| `external_system` | Something not ours that the system calls; runs as a separate process |
| `unit` | Versioned and released on its own |
| `component` | A module inside a unit |
| `interface` | A command, a route, a tool, a hook, a signal, an event, a messenger channel |
| `store` | A database, a file, a queue |
| `data` | A table or a record with fields |
| `setting` | An environment variable, a flag, a threshold, a secret (its name, never its value) |

Relation types: `contains`, `calls`, `starts`, `reads`, `writes`,
`derived_from`, `replaces`, `references`.

- `contains` goes from a `unit` to a `component`, `interface`, `store`, `data`
  or `setting`; from a `component` to a `component`, `interface`, `data` or
  `setting`; from a `store` to `data`. An entity has at most one owner.
- `references` goes only from `data` to `data`.
- `replaces` joins two entities of one type.
- The others join any types.

**Which type a thing takes:**

| Thing | Type |
|---|---|
| A messenger channel, a signal, an event, a metric | `interface` |
| A queue, a prompt file, a reference catalogue | `store` |
| An LLM | `external_system` |
| A library, the contents of a reference catalogue | not written into the model |

**Rules:**

1. The sets of types are closed. A type outside them is refused, and a thing that fits none of them is mapped by the table above or stays out of the model. A type the work needs and the sets lack is reported to the service developers, as the conport skill's section *REPORTING TO THE SERVICE DEVELOPERS* says.
2. An entity points at a thing: it has an anchor in the code, or a block of a
   document that introduces it as planned. A notion without a thing — an
   approach, a principle — stays in the document.
3. Libraries, the contents of reference catalogues, functions and classes do
   not go into the model.
4. The model belongs to one project. A neighbouring project is an
   `external_system`.
5. A secret is written by its name and its carrier; its value never goes into
   the model.

**Fields of an entity:** a name in the user's language, unique in the project
case aside (aliases count in the same check), a description, aliases,
technologies, anchors, properties (name–value pairs for modes), constraints (the
text of a rule, a threshold or a schedule, with the document block that states
it) and a state — `active`, `removed` or `replaced`. A removed entity is kept.
An **anchor** is a kind — `path` (a file or a directory from the repository
root, without a line number), `symbol`, `command`, `route` or `table` — and a
value; it can be handed to a code index as a query. A table is anchored as
`table:<name>`, never by the path of the migration that created it:
migrations stay for ever, so the file would outlive the table. A `table`
anchor names the table and is not checked: the anchor check checks only
`path` and `symbol` anchors, so an entity whose only anchor is a `table`
stays declared.

An entity without anchors is planned. A `path` or `symbol` anchor may carry `root`
to name its repository. A `command`, `route` or `table` anchor has no root.
For a table, use `{"kind": "table", "value": "<name>"}`. List technologies
by name.

For the repository of a path or symbol, read [Roots](./roots.md#roots).

## Portions

The model is made of **portions**: what one source says about the system. A
source is a `spec` or `architecture` document of the project (`doc-N`), a
document of any type whose role in the model is `structure` or `history` (see
*Filling the model of an existing project*), or a part of the code
(`code:<label>` — as many labels as needed, one unit per label is the usual
cut). A document whose role is `none` is never a source. A portion claims, for each entity and relation, an action —
`introduced`, `changed`, `removed`, `replaced` or `mentioned` — with the block
of the document it comes from and a note.

- A new submission of a source replaces its earlier portion as a whole and
  leaves the other sources alone. An entity named by the same name keeps its
  number, its links and the decisions attached to it.
- Claims are applied in the order of their documents: a later `changed`
  overrides an earlier one, `removed` and `replaced` change the state.
- A `code` portion carries only `introduced` and anchors. The anchors of an
  entity are those of every source together; the other fields of a `code`
  claim never override what a document says.
- A `code:<label>` portion, `code:root` too, introduces exactly one entity of
  the type `unit`; the unit of `code:root` is the repository, anchored at the
  `path` `.`. A unit too large for one portion is split into part portions
  `code:<unit>.<part>`: each introduces no unit and takes the unit of
  `code:<unit>`, which is submitted first; a nested part takes the unit of its
  nearest ancestor that is no part itself. A label is a part portion only while
  `code:<unit>` exists.
- The server infers the owner of each component, interface, data or setting a
  `code` portion introduces: the deepest entity of the portion whose `path`
  anchor strictly contains the part's (`by: "path"`), else the unit of the
  portion (`by: "unit"`). It writes the relation `contains` as a claim of the
  same portion with `"inferred": true` and `by`, lists it in `inferred_owners`
  of the answer (`[{part, owner, by}]`), and `arch_source` gives it back; a
  relation sent with `inferred: true` is dropped and inferred anew. An owner a
  source claims ranks above the inferred one — a document first, then a claim
  of the code, then the inferred owner — and the inferred one comes back when
  that owner is withdrawn. An inferred owner the check would refuse is left out
  and written in the log of the server, never refused.
- An entity exists while at least one claim names it; a relation's claim names
  both of its ends. Withdrawing the last claim deletes the entity and its
  links.
- A rename is a claim with `renamed_from`; without it, a new name is a new
  entity.
- A portion of an archived document stays: it is history.
- A portion may carry the **scenarios** of its source (see *Scenarios*).

**When to submit.** A spec settles once its plan is imported — that is when its
portion is submitted, with its scenarios, before the implementation. A spec
amended later is read back, brought in line and submitted again. An
`architecture` document has no plan: its portion is submitted whenever it
changes. The skeleton of the code is
written by the agent from the code itself, a unit at a time.

**How to submit.** Read the names of the model (`arch_names`) to name existing
entities by their names, take the block ULIDs of the document from
`list_blocks`, have the reviewer check the draft of a document portion (see
*Review before submission*), and submit it with its `review` through
`arch_submit` or `npx -y conport@^0.17.0 arch submit <file.json>`. To change a
portion, read it with `arch_source`, edit it, review it and submit it again.

**Decisions** attach to an entity by their numbers in the portion, with
`link_items` (`decision` → `entity`, `clarifies`), or when they are written:
`sync_decision` and `update_decision` take `entities`, the names of the
entities the decision is about (at most 50). A name or an alias links the
decision; a name the model does not have refuses nothing and comes back in
`unknown_entities` — the agent checks it against `arch_names` and calls
`update_decision` with the right name, or adds the entity to the portion of
its document first. A new submission of a portion removes none of these
links. The number of decisions is the entity's maturity. **Tasks** come
through the source document: the epics the spec clarifies and their children.

For document roles read [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project). For behaviour and review read [Scenarios](./scenarios.md#scenarios) and [The review of a document portion](./model-review.md#the-review-of-a-document-portion).

## What a reader sees

| Value | Rule |
|---|---|
| Planned | The entity has no anchors |
| Declared | It has anchors, and the latest anchor check found none of its `path` or `symbol` anchors — or there was no check yet |
| Built | The latest anchor check found one of its `path` or `symbol` anchors |
| Weight of a relation | The share of done tasks among the children, cancelled ones aside, of the epics of the document that introduced it; 1 for a relation from the code, or when the document has no epics or they have no children |
| Maturity of an entity | The number of decisions attached to it |

None of these is stored: each is computed when the model is read.

`arch_get` returns a slice of one of five views:

| View | Parameters | Slice |
|---|---|---|
| `composition` | `expand` — the units to open; or `full` | Units, external systems, persons and stores without an owner; an opened unit shows its parts, a closed one carries the relations of its parts (`lifted`, with `count` and `count_active` — those of them active between two active entities). With `full` — every entity of the model of any state with its `parent_id` and every relation of any state, none raised; `full` with `expand` is refused `full_with_expand`, with another view `full_only_composition`. Each entity carries `introduced_by`: the source of its earliest `introduced` claim (`source` `doc-N` or `code:<label>`, `document_id`, `title`), documents by age first, then the code by label — or null |
| `neighbourhood` | `entity`, `depth` 1 or 2 | The entity and what is related to it |
| `contribution` | one to three `documents` | What those documents claim, each in its own colour |
| `data` | `unit`, or the whole model | The `data` entities and their `references` |
| `graph` | none | Every active entity and relation, and the current decisions bound to the entities as nodes of their own (`decisions`, each with its `entity_ids`). There is no node limit: all active entities, relations and bound current decisions are returned. `truncated` and `decisions_omitted` are false; `hint` is null. Each entity carries `activity` (`last_commit_at`, `commits_90d`, `recent_files`) from the latest check with git facts, or null, and the slice its `activity_as_of` (the `head_at` of that check, or null); each unit carries `progress` — the open epics of its documents and their tasks and bugs counted as `done`, `in_progress`, `blocked`, `waiting` and `live` — or null without an open epic |

Every relation of every view carries `count_active`: 1 when it is active
between two active entities, else 0; a raised relation counts its members.

`arch_entity` returns an entity's card: description, aliases, technologies,
anchors, properties, constraints, its history by document, decisions and
maturity, the tasks of the epics of its documents, its relations, the
scenarios it plays a role in, its `activity` from the latest check with
git facts and its `state_reason` — `no_living_source` for an entity the server
folded `removed` because no living source holds it, else null. Each relation of the card carries `count_active` (1 when it is
active between two active entities, else 0) and, in `entity`, the `state` of
the entity at its other end: a later removal of an end leaves the relation
active, so `count_active` 0 with `entity.state` `removed` or `replaced` tells
that end is gone. The card in the Architecture section greys such a relation
and marks the state of the gone end.
`arch_lookup` finds the entities anchored at a path, a symbol, a command, a
route or a table, and those anchored at a directory above a path.

## Composition in the Architecture section

The view `composition` is drawn on a field: drag anywhere to move it, the
wheel or a pinch to zoom, *+*, *−* and *Fit* to frame it, a minimap in the
corner. It opens fitted to the screen. A click on a block selects the entity:
it and its relations are lit, and its card slides over the field on the
right without moving it. Search finds any entity of the model — the part of
a collapsed unit too — opens what holds it and brings it to the middle. *SVG*
and *PNG* download the whole laid-out picture. Blocks are dragged only with
*Move blocks* on; the places last until the next layout and are never saved.
Removed and replaced entities are hidden until *Show removed*; then a raised
relation counts all its members, otherwise only the active ones.

The field has two modes:

- **Schema** — the units, external systems, persons and stores without an
  owner, laid out left to right. *+* or a double click opens a unit in place:
  its parts appear inside it, the unit stays where it was on the screen, and
  the opened units are in the address (`expand`).
- **Overview** — the whole system on one screen from the full slice
  (`full`). A unit is a card with its parts counted by type; the lines between
  two cards carry the number of relations between them and their parts.
  Units close to each other by their relations are framed together as a
  group; a store, an external system or a person joins the group of the unit
  it is most related to, and an entity with no relations joins a group that
  holds an entity introduced by the same source (`introduced_by`), else the
  group *Other sources*, laid out by source. A group collapses into one card
  from its header or by a double click on it; *Collapse groups* and *Expand
  groups* do it for every group at once, and *Other sources* starts
  collapsed. *+* or a double click opens a unit in place here too: its parts
  appear inside its card by type, its neighbours to the right and below move
  aside, and the unit stays where it was on the screen; *Collapse all* closes
  every opened unit. The units opened in the Overview are not written to the
  address.

| Address parameter | Meaning |
|---|---|
| `mode=overview` | The Overview mode; the Schema mode writes nothing |
| `removed=1` | Show removed and replaced entities |
| `fold` | The collapsed groups of the Overview, comma-separated, besides *Other sources* |
| `unfold=o` | *Other sources* expanded |
| `expand` | The opened units of the Schema |
| `entity` | The selected entity |

## The Graph section

The Graph section of the dashboard shows the model of one project: the view
`graph` — its entities and relations, and the decisions bound to the entities,
an entity's size its maturity. The card of an entity is the card of the
Architecture section; the chosen entity is in the address (`?entity=`).

- **Areas of the units.** Each unit and everything it owns form an area, laid
  out in four columns by the number of the unit. Entities that belong to no
  unit — external systems, persons, stores and data without an owner — lie in
  the band *Around the units* above the columns. The places follow from the
  model alone, not from the order of its rows or the time it is opened: two
  opens of one model draw the same picture. A new entity of a unit's area
  moves only what comes after it in that area and, by the same height, the
  areas below it in its column; the other columns and the band above them
  stay where they were. A new entity of the band above the columns may grow
  the band by a row, and then moves every column down by the same height.
- **Decisions** are diamonds on an arc above the entity they are bound to,
  with a dashed line to the other entities they name; past six, the entity
  says how many more its card lists. The *Decisions* switch, kept in the
  address as `?decisions=off`, hides them without moving any entity.
- **Freshness.** After an anchor check on `main` or `master` sent its git
  facts, an entity with them gets a ring: *hot* (a commit within a day),
  *warm* (within 7 days), *active* (commits in 90 days) or *still* (no
  commits in 90 days); no ring means no git facts for that entity.
- **Progress of a unit.** The header of an area shows the tasks of the open
  epics of the unit's documents — `7 of 12 tasks · in work` with a bar — and
  a status: *blocked*, *in work*, *done* or *waiting*. A unit without an open
  epic says `no epics`; one whose open epics have no live task — none done,
  in work, blocked or to do — says `no tasks`. Parked tasks stay out of the
  bar, so a unit whose open epics hold only parked tasks says `no tasks` too.
- **Uncovered areas.** Each `area_uncovered` debt is a ghost — a dashed outline
  labelled with the last segment of its path and its share of the commits of
  its unit — in the band *Areas the model does not describe* under every area.
  Its tooltip gives the path, the commits and the action of the debt; a dashed
  line ties it to its unit when the model holds one. A line over the graph
  counts them, and *Show* brings them into view.
- **Moving the view.** *Fit* shows every entity and decision; *Go to a unit*
  brings one unit's area into view and opens its card. The first open fits
  the top row of areas by width, the first column on a phone.
- **Lines about git facts.** Over the graph one line says when the facts are
  missing (`No git facts yet: …`), turned off, taken in a shallow clone, or
  older than the model, and when the debts of the model did not load — with
  *Retry*; the graph is drawn all the same.

The graph shows all active entities and their current decisions without a
node limit. Until the
model has its first portion the Graph section is empty and says so: the graph
is built from the model an agent submits — a portion for each spec and for
each unit of the code — and the model of a project that lived before it is
filled by the backfill (see *Filling the model of an existing project*
below).

For an empty graph read [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project).

## Tools

| Trigger | Tool |
|---|---|
| Collect the reviewer's input for a draft portion | `npx -y conport@^0.17.0 arch review-input doc-N --portion <file.json> -o <dir>` (with `--findings <file>` to recheck) |
| Review a draft portion | the subagent `conport:model-reviewer`, or a process prompted with `npx -y conport@^0.17.0 agent model-reviewer` |
| Submit or replace a portion | `arch_submit` / `npx -y conport@^0.17.0 arch submit <file.json>`, with `review` for a document portion |
| Withdraw a portion | `arch_withdraw` / `npx -y conport@^0.17.0 arch withdraw <source>` |
| Read a portion to edit it | `arch_source` / `npx -y conport@^0.17.0 arch source <source>` (its `-o <file>` writes the portion without `review`) |
| List the portions | `arch_sources` |
| The names of the model, a page at a time | `arch_names` |
| A slice of a view | `arch_get` |
| An entity's card | `arch_entity` |
| The entities at an anchor | `arch_lookup` |
| The debts | `arch_status` |
| The scenarios, a page at a time | `arch_scenarios` |
| One scenario with its participants and steps | `arch_scenario` |
| Check the anchors against the code and, on `main` or `master`, send the facts of git | `npx -y conport@^0.17.0 arch check` |
| Check the anchors and send no facts of git | `npx -y conport@^0.17.0 arch check --no-git` |
| Propose the units of the code and their parts from git history and, with a `codegraph` index, the imports between the parts | `npx -y conport@^0.17.0 arch suggest --json` (any branch; it submits nothing) |
| Set the role of a document | `update_document` with `model_role` |
| Start or complete the backfill (a decline is refused: the model is required) | `arch_backfill` |
| Start, complete or decline the onboarding of an existing project | `project_onboarding` |
| The roots of the project: list, add, rename, rebind, remove; the path of a root on this machine | `project_roots`, `add_project_root`, `rename_project_root`, `rebind_project_root`, `remove_project_root` / `npx -y conport@^0.17.0 root list \| add \| rename \| remove \| path`, `npx -y conport@^0.18.0 root rebind` |
| Withdraw every source — only on the user's word | `npx -y conport@^0.17.0 arch withdraw --all` (with `--apply`) |

The tools form the group `arch` of the tool profiles, those of the roots the
group `projects`. Parameters: the
`projects/tool-reference` page.
