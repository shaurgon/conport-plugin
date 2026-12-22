# Patterns, links, search, history, context assembly, gaps, routines and guardrails

See [Call format](command_list.md#call-format) for the tool prefix and the difference between **Refusals** and **Errors**.

## Patterns

### log_pattern

Create a system pattern

```
mcp__conport__log_pattern({
  project: <project>,
  name: "Repository Pattern",
  description: "Data access abstraction",
  tags: ["architecture", "data"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | Name (max 200 chars) |
| description | string | yes | Description (max 2000 chars) |
| tags | array | no | Tags |

**Returns:** a slim echo — `id` and the stored `tags`.

| Tool | Required params | Notes |
|---|---|---|
| `log_pattern` | `name`, `description` | `tags` optional |

### update_pattern

Amend an existing pattern. Partial — only the fields you pass change.
Refreshes the embedding and re-runs the auto-mention links, so canonical
references in the updated text become graph edges. `tags` is replaced
wholesale, not merged.

```
mcp__conport__update_pattern({
  project: <project>,
  pattern_id: 3,
  description: "Data access abstraction, one repository per aggregate",
  tags: ["architecture", "data"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| pattern_id | integer | yes | Per-project pattern ID to update |
| name | string | no | New name (max 200 chars) |
| description | string | no | New description |
| tags | array | no | New tag list — replaces the existing tags entirely |

**Returns:** a slim echo — `id` and the stored `tags`.

| Tool | Required params | Notes |
|---|---|---|
| `update_pattern` | `pattern_id` | Rename / re-tag / edit |

### list_patterns

List architectural patterns

```
mcp__conport__list_patterns({
  project: <project>,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 20) |
| offset | integer | no | Pagination offset (default: 0) |
| tags | array | no | Filter by tags — a pattern matches when it carries any of them |

**Returns:** `patterns` (newest first — `id`, `name`, `description`, `tags`,
timestamps) and `total`.

| Tool | Required params | Notes |
|---|---|---|
| `list_patterns` | — | `tags`, `limit`, `offset` |

---

## Knowledge Graph Links

### link_items

Create a link between two items. Both source and target are referenced by
their **per-project IDs** (sequential within the project).

```
mcp__conport__link_items({
  project: <project>,
  source_type: "decision",
  source_id: 7,
  target_type: "pattern",
  target_id: 3,
  relationship: "implements",
  description: "Decision implements this pattern"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source_type | string | yes | decision \| progress \| pattern \| task \| **doc** \| entity (an entity of the project model) — the canonical kinds the schema lists; `document` is taken too, as a synonym of `doc`, and written as `doc` |
| source_id | integer | yes | Per-project ID of source item |
| target_type | string | yes | decision \| progress \| pattern \| task \| doc \| entity |
| target_id | integer | yes | Per-project ID of target item |
| relationship | string | no | Link type (default: relates_to) |
| description | string | no | Link description |

**Link types:** mentions, implements, derived_from, references, clarifies, relates_to, supersedes, blocks, depends_on

These nine are the whole vocabulary: the server refuses any other value, and
the links it creates on its own (`mentions`, `implements`, `derived_from`,
`relates_to`) use the same types.

**Returns:** the created edge — `id`, both endpoints, `link_type`,
`description`, `weight`, the `created_by*` attribution fields and `created_at`.

For `relationship="supersedes"` between decisions, check the old decision
with `get_decision` and apply the consent table under `deprecate_decision`
first. Link the new source to the old target. The reply includes
`target_decision` with `id`, `author`, `author_state`, `author_is_caller`,
`previous_currency` and `currency`. This also applies when REST PUT changes
the type to `supersedes`.

**Errors:** a `source_type` or `target_type` outside the list above is refused
with `unknown_item_type` before anything is written; the message names the
types to pass — the same code and sentence the REST `POST /links` answers. A
`relationship` outside the link types above is refused with
`invalid_relationship`, the message naming the types to pass, as the REST
`POST /links` and `PUT /links/{id}` refuse a `link_type` (422). An
end of the kind `entity` names an entity the project does not
have — `entity_not_found`, the message says to name one `arch_names` returns.
An end of any other kind that names an item the project does not have — a
number outside the 32-bit integer range (above 2147483647 or below
-2147483648) among them — is refused with `item_not_found` before anything is
written; the message says to name the item by a number the project has. An
archived document is one the project has. The REST
`POST /links` refuses a `created_by_item_id` outside that range the same way
(404). Every refusal of the tool reads `<code>: <sentence>` — the code and the
sentence the REST `POST /links` answers in `error` and `message`, for example
`item_not_found: The project has no task 10. Name the task by a number the project has.`

| Tool | Required params | Notes |
|---|---|---|
| `link_items` | `source_type/id`, `target_type/id` | Item types: decision \| progress \| pattern \| task \| **doc** \| entity (an entity of the project model) — the canonical kinds the schema lists; `document` is taken too, as a synonym of `doc`, though the schema does not list it, and is written as `doc`; any other type is refused with `unknown_item_type`, as on REST. An end naming an item the project does not have is refused (`item_not_found`, an entity `entity_not_found`). `relationship`: mentions \| implements \| derived_from \| references \| clarifies \| relates_to (default) \| supersedes \| blocks \| depends_on — any other value is refused with `invalid_relationship`, as on REST |

Use the `source_type` and `target_type` rows for endpoint kinds and **Link types** for `relationship`.

### get_linked

Get items linked to a specific item: the item-graph edges the item is an end
of, authored by hand or created automatically — the 100 newest of them.
`direction` keeps the edges the item is the source of, the target of or either
end of; `relationship` keeps one link type; the two narrow together. When
`item_type='doc'` and
`include_section_links=true`, the response also includes
`section_links: { incoming, outgoing }` — the block-level document links where
this document is either source or target. Default is `false`.

To read every edge of an item, page by `after`: `0` for the first page, then
the `next_after` of the last page until it is `null`. Such a page holds at most
100 edges numbered above `after`, oldest first. Every edge that existed at the
first page and still exists comes back exactly once; an edge written meanwhile
(automatic links included) may come back or not.

```
mcp__conport__get_linked({
  project: <project>,
  item_type: "doc",
  item_id: 12,
  include_section_links: true
})

mcp__conport__get_linked({
  project: <project>,
  item_type: "entity",
  item_id: 7,
  after: 0
})

mcp__conport__get_linked({
  project: <project>,
  item_type: "task",
  item_id: 5,
  direction: "incoming",
  relationship: "blocks"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| item_type | string | yes | decision \| progress \| pattern \| task \| **doc** \| entity — the canonical kinds the schema lists; `document` is taken too, as a synonym of `doc`, and read as `doc` |
| item_id | integer | yes | Per-project ID of the item |
| relationship | string | no | Keep the edges of one link type: mentions \| implements \| derived_from \| references \| clarifies \| relates_to \| supersedes \| blocks \| depends_on. Left out, every link type comes back |
| direction | string | no | outgoing (the item is the source) \| incoming (the item is the target) \| both (default: both) |
| include_section_links | boolean | no | `item_type: "doc"` only — also return the block-level document links. Default false. |
| after | integer | no | Page by link number: the edges numbered above it, 0 to 2147483647, oldest first. Pass the `next_after` of the last page for the next one. Left out, the 100 newest edges come back |

**Returns:** `links` (`id`, both endpoints, `link_type`, `description`,
`weight`, the `created_by*` attribution fields, `created_at`) — at most 100,
newest first — and `total`, the full number of the edges that pass
`direction` and `relationship`, so `total` above 100 means older ones were
left out; with `after` the page holds the edges numbered above it, oldest
first, and `next_after` — the number to pass as `after` for the next page,
`null` on the last one; with `include_section_links` also `section_links`
(`incoming`, `outgoing` — document links with their ends, `edge_type`,
`source_text`, no number of their own), which `direction` and
`relationship` do not narrow.

**Errors:** an `item_type` outside the list above is refused with
`unknown_item_type`, the message naming the types to pass, as the REST
`GET /links` refuses it; a `direction` outside its list is refused with
`invalid_direction` and a `relationship` outside its list with
`invalid_relationship`, the message naming the values to pass; an `after`
outside 0 to 2147483647 is refused with `invalid_page`; an `entity` the
project does not have is refused with `entity_not_found`. Every refusal reads
`<code>: <sentence>`, the code and the sentence REST answers, for example
``invalid_page: Pass an `after` from 0 to 2147483647.`` An `item_id` of any other kind outside the 32-bit integer
range names no item: the answer is an empty list (`links: []`, `total: 0`,
and empty `section_links` when asked for), not a refusal.

| Tool | Required params | Notes |
|---|---|---|
| `get_linked` | `item_type`, `item_id` | `item_type` takes the kinds of `link_items`: the schema lists the canonical ones, and `document` is read as `doc`. With `item_type="doc"`, `include_section_links=true` adds Wave 5 edges. `direction` (outgoing \| incoming \| both, the default) keeps the edges the item is the source of, the target of or either end of; `relationship` keeps one link type from the `link_items` list; the two narrow together, and `total` counts the edges that pass. Without `after` the 100 newest edges come back; to read every edge, page by `after` — `0`, then the `next_after` of the last page until it is null: a page holds at most 100 edges numbered above `after`, oldest first; every edge that existed at the first page and still exists comes back exactly once, and an edge written meanwhile may come back or not. A `direction` outside its list is refused with `invalid_direction`, a `relationship` with `invalid_relationship`, an `after` outside 0 to 2147483647 with `invalid_page` |

See the `item_type` row for endpoint kinds and [link_items](#link_items) for relationship types.

---

## Project Links

### link_project

Create a cross-project link between two projects of one team. The team is the
one of the source project (`project`); links never cross a team boundary.

```
mcp__conport__link_project({
  project: <project>,
  target_project: "billing",
  link_type: "depends_on",
  description: "Uses for authentication"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Source project: its handle or name |
| target_project | string | yes | Target project: its handle, its short name, or `team/project` (`k7m2qx9d/billing`) naming the team of the source project |
| link_type | string | yes | Link type |
| description | string | no | Link description |

**Link types:** depends_on, part_of, calls, shares_data, extends, deployed_with, shares_database, related_to

**Returns:** the created link — `source_project` and `target_project`
(handles) with the `canonical_name` of both, `link_type`, `description`,
`metadata`, `created_by`, `created_at`. Both projects must be in the team of
the source project, and they must differ. A link is named by its two projects
and its type; it has no number.

**Errors:** a target outside that team is not found (404), by handle and by
name alike. A `team/` prefix of a team you are not a member of fails with
`team_not_found` (404), whether that team exists or not; a prefix of another
team of yours fails with `cross_team_link_not_supported` (422). A malformed
target fails with `invalid_project_name` (422): rewrite it as
`<team ID>/<project>` (`k7m2qx9d/billing`), `pers/<project>`, or a name without `/`.
A `link_type` outside the list above is refused with `invalid_relationship`,
the message naming the types to pass; a target that is the source project
itself is refused with `same_project`. Each reads `<code>: <sentence>`, the
code and the sentence the REST `POST /project-links` answers (422 and 400).

| Tool | Required params | Notes |
|---|---|---|
| `link_project` / `get_project_links` / `unlink_project` | (`target_project`, `link_type` / — / `target_project`, `link_type`) | Cross-project links: depends_on, part_of, calls, shares_data, extends, deployed_with, shares_database, related_to. `target_project` is a handle or a name; both ends are answered with `handle` and `canonical_name`. A link has no number: it is named by its source project (`project`), `target_project` and `link_type`, and `unlink_project` deletes it by them from its source project; it takes no `link_id`. A `link_type` outside the list is refused with `invalid_relationship`, a `direction` of `get_project_links` outside outgoing \| incoming \| both with `invalid_direction`, a target that is the source project itself with `same_project`, and a deletion that finds no such link with `project_link_not_found` — the codes REST answers |

For the values accepted by [unlink_project](#unlink_project), see **Link types** in this section.

### get_project_links

Get cross-project links

```
mcp__conport__get_project_links({
  project: <project>,
  direction: "both"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| direction | string | no | outgoing \| incoming \| both (default: both) |

**Returns:** `outgoing` and `incoming` (each link with `source_project` and
`target_project` (handles) with the `canonical_name` of both, `link_type`,
`description`, `metadata`, `created_by`, `created_at`) plus `total` across both
lists. `source_project`, `target_project` and `link_type` are the address
`unlink_project` takes.

**Errors:** a `direction` outside outgoing, incoming, both is refused with
`invalid_direction: <sentence>`, as the REST `GET /project-links` answers it
(422).

See [link_project](#link_project) for the shared parameter summary.

### unlink_project

Delete a cross-project link, named by its two projects and its type

```
mcp__conport__unlink_project({
  project: <project>,
  target_project: "billing",
  link_type: "depends_on"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | The link's source project: its handle or name |
| target_project | string | yes | The project the link points to: its handle, its short name, or `team/project` naming the team of the source project |
| link_type | string | yes | The link's type |

**Returns:** `success: true`, `source_project` and `target_project` (handles)
and `link_type`. An incoming link is deleted from its source project: a link
of that type from `project` to `target_project` that does not exist is refused
with `project_link_not_found`, the message naming the link and pointing to
`get_project_links`. A `link_type` outside the list of `link_project` is
refused with `invalid_relationship`. Each reads `<code>: <sentence>`, the code
the REST `DELETE /project-links` answers (404 and 422). The tool takes no
`link_id`: a link has no number.

See [link_project](#link_project) for the shared parameter summary.

---

## Search

### search

Unified search across all project data — and, in any project whose model is
not empty, through the project model too (hits carry `content.via_arch_entity`
or `content.via_arch_scenario`; see live docs `projects/architecture-model`).

Automatically combines:
- **Semantic search** (vector similarity)
- **Full-text search** (FTS)
- **The project model** — in any project whose model is not empty, whether
  its backfill is completed or it began with its model: the documents,
  decisions and epics of the entities and scenarios the query matches, and of
  the entities one and two relations away. Removed and replaced entities give
  no records unless `include_removed` is true; a failure of this source names
  `arch` in `failed_sources`. A project without a model is searched by vector
  and full text alone

Results are merged via **Reciprocal Rank Fusion (RRF)**.

```
mcp__conport__search({
  project: <project>,
  query: "caching performance",
  types: ["decision", "task"],
  limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| query | string | yes | Search query |
| project | string | no | Scope to one project, by handle or name; the search runs in that project's team. Omit to search every project of one team (`team`, or your Private Team) — handy when you don't know where a fact lives |
| types | array | no | Filter by item type. **Singular vocabulary**: `decision`, `task`, `pattern`, `document`, `progress_entry`, `context`, `custom_data`; the cross-reference short forms `progress` and `doc` are accepted as aliases. Values outside it are dropped, so a typo (`tasks`, `docs`) silently narrows the search to nothing |
| limit | integer | no | Max results, capped at 100 (default: 20) |
| team | string | no | Team to act in — `"pers"` or a shared team's ID. Omitted: your Private Team. Working in a project of a shared team: pass the `team.handle` that `init` returned for that project |
| include_removed | boolean | no | Also find the records of removed or replaced parts of the project model — e.g. "what replaced X" (default: false) |

**Returns:** `results` (ranked) and `total`, plus a rendered `_summary`,
`projects_without_model` — the handles of the projects of the search's scope
that hold documents or decisions but no model, except a project whose
backfill is `completed` with no portion (one portion makes the model required
again): they are searched without it, filling it is required, and `_summary`
says so — and
`team` — the team the search ran in (`pers` for your Private Team, otherwise
the shared team's ID). A search never crosses teams: an empty result is about
that team only, so before concluding the knowledge is missing, repeat the
search with the `team` of the project you work in. A `project` that is not a
project of the team the call names is an error (`Project '<project>' not
found`), the same for a project of another team and for one that does not
exist.
Each hit carries:
- `item_type`, `item_id` — the per-project ID, so pair it with `project`;
  a `context` hit has none (`null`) and names its version by
  `content.context_type` and `content.version`; a `custom_data` hit has
  none (`null`) and names its entry by `content.category` and `content.key`
- `project` (the handle) / `project_name` — which project the hit came from
- `content` — the item blob. A hit reached through the project model carries
  `via_arch_entity` (`id`, `name`, `stage`) or `via_arch_scenario` (`id`,
  `name`, `kind`) — the entity or the scenario it came through; decision
  hits are annotated with `currency` (current \| superseded \| deprecated),
  `superseded_by`, `superseded_by_patterns`, `age_days`, `deprecation_reason`
  (null if absent) and the brief `citation_check` in `results[].content`.
  Open `get_decision` with the hit's `project` and `item_id`. The same number
  in another project names a different decision
- `score` — RRF score, `created_at`
- `_source` — only on pattern/decision hits related through a `derived_from`
  edge: `aggregated_pattern` (with `_aggregated_from`) or
  `covered_by_pattern` (with `_pattern_id`)

An empty result set adds `_hint: "knowledge_gap_detected"` with a
`_hint_message` that names the team searched and gives one next step. When
nothing named the team — no `project`, no `team`, and a connection that is
not a team's own address — the search ran in your Private Team by default:
repeat it with the `team` of the project you work in if that project belongs
to another team. Otherwise — save the answer once you have it. Only when the
search itself was healthy.

**Incomplete searches.** Search fuses several sources; if one of them cannot
run, the rest still answer and the reply says so:

- `degraded: true` and `failed_sources` (e.g. `["fts:document"]`) name the
  sources that failed;
- `_summary` ends with `WARNING: search is incomplete — ...`;
- `_hint` is `search_degraded`, not `knowledge_gap_detected`, whether the
  result set is empty or not.

A degraded result set is missing whatever those sources hold, so **a missing
answer does not prove the knowledge base lacks it**. Retry the search; do not
record a new decision or document on the strength of what a degraded search
failed to return.

| Tool | Required params | Notes |
|---|---|---|
| `search` | `query` | `project` optional — omit to search every project of the team specified by `team` (your Private Team by default). `types` takes the singular vocabulary (`decision`, `task`, `pattern`, `document`, `progress_entry`, `context`, `custom_data`), plus the short aliases `progress` and `doc`; unknown values are dropped. `limit` ≤100. Semantic + FTS fused via RRF; in any project whose model is not empty — its backfill completed or begun with its model — the project model joins them, and its hits carry `content.via_arch_entity` (`id`, `name`, `stage`) or `content.via_arch_scenario` (`id`, `name`, `kind`). `include_removed=true` also finds the records of removed or replaced parts of the model — "what replaced X" (default false). `projects_without_model` names by handle the projects of the scope that have documents or decisions but no model: they are searched by vector and full text alone, and filling their model is required (see the architecture-model page). |

See the [project model](https://conport.app/docs/projects/architecture-model.md) for how entities and scenarios contribute to search.

---

## History & Activity

### recent_activity

Recent activity in the project

```
mcp__conport__recent_activity({
  project: <project>,
  hours: 24,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| hours | integer | no | Over the last N hours (default: 24) |
| limit | integer | no | Max rows **per entity type** (default: 10) — the merged list can be longer |

**Returns:** `activity` — decisions, progress entries, patterns and custom data
merged and sorted by `timestamp` descending, each row `type` + `timestamp` +
a rendered `description`; a custom data row also names its entry by
`category` + `key`. Tasks and documents are not part of this feed.

| Tool | Required params | Notes |
|---|---|---|
| `recent_activity` | — | `hours`, `limit` — `limit` applies **per entity type**; decisions, progress, patterns and custom data only |

### item_history

Find who edited a record, why a decision became current again or what
was deleted. Pass `project` (handle or name), `item_type` and one address.

| item_type | Address | Example |
|---|---|---|
| `decision`, `progress`, `pattern`, `doc` | `item_id` in the project | `item_type="doc", item_id=12` |
| `block` | `document_id`, full `block_ulid` | `document_id=12, block_ulid="01ARZ3NDEKTSV4RRFFQ69G5FAV"` |
| `context` | `context_type` (product or active), `version` | `context_type="active", version=7` |
| `arch_source` | `source`, optional `instance` | `source="doc-N"` or `source="code:api:storage"` |
| `custom_data` | Only `category` and `key` | `category="ProjectGlossary", key="RAG"` |

The page gives the public `project`, normalized address, `recorded_since`,
`creator`, `creator_state`, `deleted`, `history` and `next_before`. Each event
names its editor in `author`. Check the live creator with `get_decision`.
An older live item can have no recorded events. Context version 7 starts
with event version 1. Use `context_history` for the chain of context versions.
For `custom_data`, the single Current version is a compatibility label and
establishes no authorship. It accepts no page arguments.

Read newest first (`limit` defaults to 10, range 1–50). Repeat the address
and any selected instance. Stop when `next_before` is null.

```js
const address = {project: "api", item_type: "decision", item_id: 5}
mcp__conport__item_history({...address, limit: 3})
// If next_before is 9, the next page starts below revision 9.
mcp__conport__item_history({...address, before: 9, limit: 3})
// For read = {event_version: 8, part: 0}, omit limit and before.
mcp__conport__item_history({...address, event_version: 8, part: 0})
```

For `fragmented=true`, follow `read`, then send `part=next_part` with the
same `event_version` until null. Concatenate `text` in order, parse JSON
once and add the latest `author`, `author_state`, `public_id` and `changed_by`
(equal to `author_state`). Discard partial data on `history_event_redacted`
or loss of access. Never cache or log parts. The latest `delete` or `withdraw`
has the final snapshot in `before`. For `redact`, report `reason` and
`redacted_at` without using earlier data to reconstruct it.

For `history_instance_required`, choose an `instance` from `context.instances`
and repeat the request with that label. Browse separately with
`instances=true`, continuing with `instances_after=next_instances_after`
until null. Each option shows the source, deletion status and last change.

Application errors carry `error`, `message` and `context`. Follow the single
action in `message`. The legacy custom data and retired single-number
context calls keep their earlier errors.

| Tool | Required params | Notes |
|---|---|---|
| `item_history` | `item_type` and the item's address | Find edits, reasons a decision became current again and the last snapshot of deleted knowledge |

### conport item-history

`conport history` reads local Git commits. `conport item-history <item_type>`
reads the project's knowledge history from ConPort. Use the repository's
project or pass `-p` / `--project` and, if needed, `--team-id`. Add `--json`
to get the REST response with the same fields as `item_history`.

| Item type | Address |
|---|---|
| `decision`, `progress`, `pattern`, `doc` | `--item-id N` |
| `block` | `--document-id N --block-ulid ULID` |
| `context` | `--context-type active --version 7` or `--context-type product --version 7` |
| `arch_source` | `--source code:api:storage` or `--source doc-N`, plus `--instance LABEL` when needed |
| `custom_data` | `--category ProjectGlossary --key RAG` only |

Read newest first. Keep the address and use `--before` with `next_before`
until null. `--limit` accepts 1–50 events and defaults to 10. For example,
if the block page ends at revision 9 and revision 8 is fragmented, run

```sh
npx -y conport@^0.23.0 item-history block -p api --document-id 12 --block-ulid 01ARZ3NDEKTSV4RRFFQ69G5FAV --limit 3
npx -y conport@^0.23.0 item-history block -p api --document-id 12 --block-ulid 01ARZ3NDEKTSV4RRFFQ69G5FAV --limit 3 --before 9
npx -y conport@^0.23.0 item-history block -p api --document-id 12 --block-ulid 01ARZ3NDEKTSV4RRFFQ69G5FAV --event-version 8 --part 0
```

For a reused source, list the instances and choose by source, deletion status
and last change. Continue the list with `--instances --instances-after LABEL`
using `next_instances_after`. Keep the selected instance on every page and part.

```sh
npx -y conport@^0.23.0 item-history arch_source -p api --source code:api:storage --instances
npx -y conport@^0.23.0 item-history arch_source -p api --source code:api:storage --instance 0123456789abcdef0123456789abcdef
```

For parts, omit `--limit` and `--before`. Follow `--part` from 0 through
each `next_part` until null. In text mode stdout contains the exact fragment
and stderr gives the next command. Join fragments in order and parse once.
Discard all fragments on loss of access, a 404 on `--part` or `history_event_redacted`.
After redaction, reread the page and report the time and reason. A surviving
final snapshot is in `before` of the latest `delete` or `withdraw`.

`Автор не подтверждён` marks unverified authorship. The `Current version`
label from older servers and `custom_data` establishes no authorship.

---

## Context assembly

Deterministic graph traversals that build a ready-to-read package instead of
making you stitch several reads together.

These deeper surfaces have their own pages: **context-recipes**
(`assemble_context`, `list_context_recipes`, `audit_doc_l1_coverage`) and
**gaps** (`gap_list`, `gap_stats`, and `answer_question` for the questions
`init` hands out). The server resolves gaps itself; there are no review tools.

See [context recipes](https://conport.app/docs/projects/context-recipes.md) and [knowledge base gaps](https://conport.app/docs/projects/gaps.md) for these operations.

The tools of the entity graph and the semantic pass are removed: the server
answers a call to one as it answers any tool it does not have. Read the
project model instead (`arch_names`, `arch_entity`, `arch_lookup`).

For model entities, see [arch_names](tools-model.md#arch_names), [arch_entity](tools-model.md#arch_entity) and [arch_lookup](tools-model.md#arch_lookup).

### assemble_context

Run a registered recipe from a start node.

```
mcp__conport__assemble_context({
  project: <project>,
  recipe: "task_briefing",
  start_id: "task-<id>"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| recipe | string | yes | Registered recipe name — `task_briefing` (starts from a task) or `spec_implementation_status` (starts from a document). `list_context_recipes` is the live list |
| start_id | integer/string | yes | Start node. Prefer the prefix form `"<type>-<id>"` (`"task-<id>"`, `"doc-<id>"`); the wikilink form `"[[task-<id>]]"` works too. A bare integer is the legacy fallback and is resolved as the recipe's own type. Prefixes: `task`, `doc`, `decision`, `pattern`, `progress` |
| format | string | no | `markdown` (default) or `json` |
| depth | integer | no | Override the recipe's own traversal depth. Omit for the recipe default |

**Returns:** `recipe`, `recipe_version`, `start_id`, `format`, `content` (the
rendered markdown, or the structured payload with `format: "json"`) and
`generated_at`.

In JSON, `task_briefing` adds `citation_check` to `content.decisions[]` and
`spec_implementation_status` to `content.decisions_since_spec[]`. Both keep
the selected decisions, `currency`, `age_days`, retirement reason and
successors. The check carries `message`, `count`, `truncated`, `unavailable`
and `info` as under `get_decision`. Here `refs` includes every selected address.
Only the first three get `highlights` with `ref`, `at`, `date_basis`, `reason`,
`epic_state`, `source` and `block`.

Markdown gives one line per decision with the same status, age, retirement
reason or successors, message, all references and the first three highlights.
`List limited` signals truncation. Truncation or references without highlights
add `Open get_decision for details`. Read the evidence before citing.

`task_briefing` also gives the project model of the epic: when the top of the
task's parent chain is an epic (an epic is the top of its own chain, so the
briefing of an epic reads its own documents) and documents linked to the epic
by `clarifies` (in either direction) have their portions in the model, the
payload carries `model_entities` (`id`, `name`, `type`, `stage`, `state`,
`anchors`) — the entities their portions claim, taken together, the active
ones first, then by name, at most 50 — and the markdown a section *Model
entities of the epic's source document*. An empty list means their portions
claim no entity. `model_entities_total` gives how many there are in all, only
when the list is cut past 50. A task without an epic above it, or an epic
without such a document, gets neither key.

**Errors:** an unknown `recipe` name, a `start_id` whose declared type does
not match the recipe (the message names the recipe to use instead), and a
start node that exists in another table (the message names the prefix form to
retry with) or nowhere at all.

### list_context_recipes

List the registered recipes — use it to discover valid `recipe` values.

```
mcp__conport__list_context_recipes()
```

No parameters.

**Returns:** `recipes` — per recipe `name`, `version`, `start_node_type`,
`description`.

### audit_doc_l1_coverage

Check whether a document's claims are already captured in L1 records (decisions,
patterns, authored specs) before archiving it. Read-only — you decide what to
promote.

```
mcp__conport__audit_doc_l1_coverage({
  project: <project>,
  doc_id: 7,
  threshold: 0.7
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| doc_id | integer | yes | Per-project document ID to audit |
| threshold | number | no | Cosine-similarity cutoff for "covered", in [0, 1] (default: 0.7) |
| top_k | integer | no | Matches surfaced per block (default: 3, max 20) |

**Returns:** `doc`, `threshold`, `top_k`, `block_count`, `covered_count`,
`uncovered_count`, `blocks`, plus `recommendation`
(`ready_to_archive` \| `promote_capture_gaps` \| `no_blocks`) and `reason`.

---

## Knowledge-base gaps

Gaps are detected and resolved server-side. A daily pass fixes what the server
can fix on its own and closes what has lost its cause; a gap only a person can
decide reaches the agent as a question in `init`, answered with
`answer_question`. These tools read the gaps and answer the questions — there is
no manual review queue.

### gap_list

List gaps. Defaults to the open ones (`detected`).

```
mcp__conport__gap_list({
  project: <project>,
  category: "coverage"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| category | string | no | structural \| temporal \| coverage \| dependency \| doc_drift \| routine |
| state | string | no | detected \| acknowledged \| dismissed \| resolved. Comma-separated for several (default: `detected`). No gap is in `acknowledged` any more: every acknowledged gap was reopened as `detected`, or closed when its type was retired |
| limit | integer | no | Max results (default: 50) |

**Returns:** `gaps` (`hash`, `category`, `gap_type`, `subject` — `type` and
`id`, the id null for the subject types `project` and `active_context` —
`state`, `details`, `first_detected_at`, `last_detected_at`,
`dismissed_reason`), `total` and `summary`.

### gap_stats

Aggregated counts by state × category plus what was resolved recently.

```
mcp__conport__gap_stats({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `breakdown` (state → category → count), `resolved_last_30d`,
`summary`.

### answer_question

Answer a question from `init`: pass its `id` and the `key` of the option the
user chose. Ask the user first — silence is not an answer, and no call is made
without one.

For `model_lead_vacant` pass the caller's own explicit choice once.
`decline` dismisses only their offer for this vacancy. `lead` resolves
the vacancy and assigns the caller in this call. No second claim,
takeover or backfill follows. There is no timer or automatic default.
If onboarding was accepted, reread model status and skip stale offers.
See [Model lead vacancy](questions.md#model-lead-vacancy).

For `doc_stale_open_question` read `get_document` with `raw=true` at the
question's `document_id`. Locate `heading_block_ulid` (if necessary use
`list_blocks` with the same document hash) and show the section before
asking. Only for `remove` send the `expected_hash` of the copy shown.
On `document_changed` reread and show the section again for a new choice.
Both `get_document` and `answer_question` are in `core`.

```
shown = mcp__conport__get_document({ project: <project>, document_id: question.document_id, raw: true })
// Show the addressed section and wait for an explicit choice of remove.
mcp__conport__answer_question({
  project: <project>,
  question_id: question.id,
  option: "remove",
  expected_hash: shown.document_hash
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| question_id | string | yes | The `id` of a question `init` returned |
| option | string | yes | The `key` of the chosen option |
| expected_hash | string | on section removal | `document_hash` of the raw document shown. Other answers ignore it. |

**Returns:** `question_id`, `option`, `outcome` (`resolved` — the server did
what the option says; `dismissed` — left as it is; `deferred` — asked again
later; `cleared` — what the question was about is gone, nothing was done),
`instruction` (one line to carry out now, for an option you perform yourself)
and `action` (what was recorded). Actual section removal also returns
`document_hash` and any `model_portion` or `warning`. Follow *Checking
document writes* before continuing. Never replay a removal automatically.

For `cancelled_epic_portion`, explain scenario loss before asking and pass the
person's choice with the question's `id` as `question_id`. All choices keep
the spec and its epic links.

- `withdraw` sets `model_role` to `none`, removing the portion and its scenarios.
  Entities without other sources may disappear with their links.
- `history` keeps the claims as history and removes this portion's scenarios.
- `keep` dismisses this question without changing the model. This is the
  default, including after 30 days even if nobody saw the question. Only an
  explicit choice can change the model.

The server checks again before acting. A new submission, a reopened epic or
a new protecting link can make the answer stale (`cleared`, no action).
An already closed question returns `question_closed`. When reusing a spec
with role `none` or `history`, restore `structure` with a metadata-only
`update_document` and verify the role. Rebuild, review and submit the
portion with its scenarios before starting work.

**Refusals:** `question_closed` — the question is already answered or closed,
go on; `question_not_found`; `unknown_option` — `context.options` lists the
valid keys: ask the user again with them, never pick one yourself;
`epic_not_ready` — the epic gained an open task while it was being closed. An
option that closes a task can also return a refusal of the task cycle (such as
`done_needs_review`); follow its `message`.

---

## Routine cycle

Per-project policy and journal for periodic agent cycles, plus the single-call
briefing a cycle starts from.

`get_agenda`, `get_routine_config` / `set_routine_config`, `routine_run_start`
/ `routine_run_finish` and `get_estimation_stats` are covered on the
**routines** page.

See [routines](https://conport.app/docs/projects/routines.md) for the full cycle.

### get_agenda

One call that opens a cycle: what woke up, what is ready, what needs
housekeeping, what changed. Pure read. Empty sections are omitted entirely.

```
mcp__conport__get_agenda({
  project: <project>,
  ready_limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| ready_limit | integer | no | Max tasks in `ready_top` (default: 10) |
| delta_hours | integer | no | Window for `activity_delta`, in hours (default: 24) |
| root | string | no | Limit `ready_top` to this root and rootless tasks, or `none` for rootless tasks alone |

Refresh after the last epic closes. Only the model lead receives
`roadmap.current.close_action` for a ready ordinary milestone.
Use [update_milestone](tools-tasks.md#update_milestone) with `as_model_lead=true`.
`ready_to_close` alone is informational. The agenda never prompts a release
closure or assigns debt work.

**Returns:** `woken_tasks`, `roadmap` (current / next milestone), `epic_tails`
(epics near closing), `ready_top`, `housekeeping` (`stale_in_progress`,
`stale_review` — tasks in REVIEW untouched for over 24 hours, each with `id`,
`title`, `hours_in_review` (hours since the task in REVIEW was last touched, by a journal entry or an edit) — `blocked_too_long`),
`activity_delta` and a one-line `summary` (which counts
"N stale in review"). In a shared team `ready_top`, `epic_tails`,
`woken_tasks`, `stale_in_progress` and `stale_review` hold only the caller's
own and free tasks (an epic another person leads drops out with its
children), and every `blocked_too_long` row carries `assignee`
(`{handle, email, former_member}` or `null`).

| Tool | Required params | Notes |
|---|---|---|
| `get_agenda` | — | Single-call cycle briefing: woken tasks, `roadmap`, `epic_tails`, `ready_top`, housekeeping, activity delta. `ready_limit`, `delta_hours`. In a shared team the woken tasks, `ready_top`, `stale_in_progress`, `stale_review` and `epic_tails` hold only the caller's own and free work, and each `blocked_too_long` row carries its `assignee` (see the routines page). `root` — the root of the session: `ready_top` holds the tasks of that root and those without a root; `none` — only the tasks without a root |

See [routines](https://conport.app/docs/projects/routines.md) for how the agenda filters tasks in a shared team.

### get_routine_config

Read the project's routine policy.

```
mcp__conport__get_routine_config({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** the stored policy, or the defaults with `is_default: true` when the
project has none yet (`enabled` true, `cadence` daily, `max_tasks_per_run` 2,
`priority_threshold` 3, `autonomy_level` 1, `selection` threshold).

### set_routine_config

Set the policy. Partial — omitted fields keep their current value (on the first
call they take the defaults).

```
mcp__conport__set_routine_config({
  project: <project>,
  cadence: "weekly",
  autonomy_level: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| enabled | boolean | no | Whether the periodic cycle runs at all |
| cadence | string | no | `daily` or `weekly` |
| max_tasks_per_run | integer | no | Backlog tasks one run may execute (1-20) |
| priority_threshold | integer | no | The run picks tasks with priority ≤ this (1-5, smaller = more important) |
| autonomy_level | integer | no | `0` agenda + report only, `1` plus housekeeping and briefings, `2` plus executing backlog tasks up to `priority_threshold` |
| selection | string | no | `threshold` (default — any ready task within the priority threshold) or `tagged` (only tasks marked `routine_eligible`, still within the threshold) |

**Returns:** `project` (the handle) plus an echo of exactly the fields you passed — the
post-write verification channel.

### routine_run_start

Open the run journal entry — once, at the start of every cycle, right before
`get_agenda`.

```
mcp__conport__routine_run_start({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `id` (pass it to `routine_run_finish`), `started_at` and
`already_open`. An open run from a crashed cycle is returned with
`already_open: true` instead of an error — finish it (`outcome: "aborted"`) or
keep working under it.

### routine_run_finish

Close the run journal entry — once, at the end of the cycle. Also logs a
progress entry, so do **not** call `log_progress` separately for the finish.

```
mcp__conport__routine_run_finish({
  project: <project>,
  run_id: 7,
  outcome: "completed",
  summary: "Closed two tail epics, returned one stale task to TODO",
  task_ids: [12, 14]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| run_id | integer | yes | Run id from `routine_run_start` |
| outcome | string | yes | `completed` (did work) \| `empty` (nothing to do) \| `aborted` (stopped early / recovered crash) |
| summary | string | no | One-paragraph summary of the run |
| task_ids | array | no | Per-project IDs of the tasks the run picked up |

**Returns:** `run_id`, `outcome`, `task_ids`. Finishing an already-finished or
unknown run is an error — do not retry it blindly.

### list_routine_runs

The run journal, newest first. An open (running or crashed) run has
`finished_at: null` and no outcome.

```
mcp__conport__list_routine_runs({
  project: <project>,
  limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max runs (default: 10) |

**Returns:** `runs` (`id`, `started_at`, `finished_at`, `outcome`, `summary`,
`task_ids`) and `count`.

| Tool | Required params | Notes |
|---|---|---|
| `list_routine_runs` | — | The run journal, newest first (`limit`). An open or crashed run has `finished_at: null` and no outcome |

### get_estimation_stats

Plan/actual calibration — call it **before** estimating new tasks and scale your
gut estimate by the project's historical drift.

```
mcp__conport__get_estimation_stats({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Closed tasks in the sample, freshest first (default: 50) |

**Returns:** `sample_size`, `median_ratio` (actual/plan), `p50_actual_seconds`,
`p90_actual_seconds`, `by_priority` (only priorities with 3+ samples), `recent`
(the sampled tasks with their own ratios) and a readable `summary`.
`sample_size: 0` means no history yet — the ratios come back `null`, so start
setting `estimated_seconds` when creating tasks.

---

## Guardrails

Command conventions and known error solutions. Both are stored as tagged
decisions, so they also show up in `list_decisions` and search.

Both writes are stored as tagged decisions, so they also show up in
`list_decisions` and in search.

### add_convention

Record a deny-list rule: this command shape is wrong, use that one instead.

```
mcp__conport__add_convention({
  project: <project>,
  pattern: "^pytest",
  replacement: "uv run pytest",
  reason: "The project runs Python through uv"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| pattern | string | yes | Regex matched against commands |
| replacement | string | yes | The command to use instead |
| reason | string | yes | Why the convention exists |

**Returns:** `id`, `summary` (`Convention: <reason>`) and `status` (`created`).
Stored as a decision tagged `convention` + `deny-list`, with the rule itself as
JSON in the rationale.

| Tool | Required params | Notes |
|---|---|---|
| `add_convention` | `pattern`, `replacement`, `reason` | Deny-list rule: this command shape is wrong, use that one instead |

### add_error_solution

Record a known fix for a recurring error signature.

```
mcp__conport__add_error_solution({
  project: <project>,
  error_signature: "ModuleNotFoundError pytest",
  solution: "Run the suite through uv run pytest",
  confidence: 0.9
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| error_signature | string | yes | Normalized error signature |
| solution | string | yes | How to fix it |
| confidence | number | no | How sure the fix is, from 0 to 1 (default: 0.8). Stored with the solution; `list_error_solutions` returns it |

**Returns:** `id`, `summary` (`Error solution: <signature>`) and `status`
(`created`). Stored as a decision tagged `error-solution`, with the solution as
its rationale and the confidence as JSON (`{"confidence": 0.9}`) in its
implementation details. `update_decision(implementation_details=…)` on that
decision overwrites the value, which then reads as `null`.

**Errors:** a `confidence` below 0 or above 1 is refused — pass a number from
0 to 1 — and nothing is stored.

| Tool | Required params | Notes |
|---|---|---|
| `add_error_solution` | `error_signature`, `solution` | Known fix for a recurring error. `confidence` (0 to 1, default 0.8) is stored with the fix; a value outside the range is refused |

### list_conventions

List the project's conventions.

```
mcp__conport__list_conventions({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `conventions` (`pattern`, `replacement`, `reason`, `decision_id`)
and `total`.

| Tool | Required params | Notes |
|---|---|---|
| `list_conventions` / `list_error_solutions` | — | The stored rules and fixes (`limit` on the latter). Each fix carries its `confidence`: 0.8 when it was added without one, `null` when it stores no value (recorded before the value was kept, or tagged `error-solution` by hand) |

### list_error_solutions

List the known error solutions, newest first.

```
mcp__conport__list_error_solutions({
  project: <project>,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 20) |

**Returns:** `solutions` (`id`, `error_signature`, `solution`, `confidence`,
`tags`) and `total`. A solution added without `confidence` stores 0.8; `null`
marks a solution that stores no value — one recorded before the value was
kept, or a decision tagged `error-solution` by hand.

See [list_conventions](#list_conventions) for the shared parameter summary.

---

[Call format and tool index](command_list.md#call-format)
