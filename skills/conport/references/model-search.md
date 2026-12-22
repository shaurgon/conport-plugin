# Decisions and model search

Read the decision rules before linking entities. For the meaning of a hit, go to [Search through the model](./model-search.md#search-through-the-model).

### A decision names its entities

When you record a decision about the structure of the system — what a unit,
a component, an interface, a store or a setting is, does or is made of — call
`sync_decision` with `entities`: the names of the entities of the model the
decision is about, read with `arch_names` (every page), at most 50. A name or
an alias, in any case, links the decision to its entity (`decision` →
`entity`, `clarifies`), the same link a portion's `decisions` puts; a new
submission of the portion does not remove it. The answer adds
`linked_entities` (`id`, `name`) and `unknown_entities`. For a decision written
earlier, `update_decision` with `entities` adds links and removes none. A
decision that is not about the structure names no entity, and the model owes
nothing for it.

- **`unknown_entities`** — names the model does not have. The decision is
  written: an unknown name refuses nothing. Never invent a name to make it
  link. Look each one up with `arch_names` (every page), or with `arch_lookup`
  by the path or the symbol of the thing. When the model holds it under
  another name, call `update_decision` with the right names. When the model
  lacks the thing, add the entity to the portion of the document that
  introduces it (`arch_source`, edit, review and `arch_submit` — *How to
  submit a portion*), then call `update_decision` with its name. A thing the
  model does not hold — a library, a principle — is left out.
- **`too_many_entities`** — more than 50 names: nothing was written. Call again
  with the 50 the decision is most about, then add the rest with
  `update_decision`, at most 50 a call.
- **`entities_error`** — the decision is written and its linking failed; the
  key names the code. `decision_not_found`: the decision was deleted before
  it was linked, and nothing is linked — record it again with `sync_decision`
  and the same `entities` if it still holds. Any other code: call
  `update_decision` with the same `entities`.

### Search through the model

`search` fuses vector and full-text search, and in any project whose model is
not empty — whether its backfill is completed or it began with its model —
also reaches records through the model. A query that names an entity
or a scenario, or comes close to one, finds the documents that claim the
entity, the decisions linked to it and the epics of its documents, and the
records of the entities one and two relations away; a scenario gives the
block of its source document and the records of its participants. Such a hit
carries in `content` the part of the model it came through:
`via_arch_entity` (`id`, `name`, `stage`) or `via_arch_scenario` (`id`,
`name`, `kind`). The entity and the scenario are never hits themselves: read
them with `arch_entity` and `arch_scenario`. A failure of this branch names
`arch` in `failed_sources`.

A project without a model is searched by vector and full text alone.
`projects_without_model` of the answer names by handle the projects of the
search's scope that have documents or decisions but no model: they were
searched without it, and filling their model is required (see *Filling the
model of an existing project*) — except a project whose backfill is
`completed` with no portion; one portion makes the model required again.

Entities that were removed or replaced give no records by default. To ask what
replaced a thing, or what a removed part of the system was, call `search` with
`include_removed=true`.

For `projects_without_model` read [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project).

## Records reached through the model

`search` fuses vector and full-text search, and in any project whose model is
not empty — whether its backfill is completed or it began with its model — it
also reaches records through the model. A query
that names an entity or a scenario, or comes close to one, finds the documents
that claim the entity, the decisions bound to it and the epics of its
documents, and the records of the entities one and two relations away; a
scenario gives the block of its document and the records of its participants.
Such a hit carries `content.via_arch_entity` (`id`, `name`, `stage`) or
`content.via_arch_scenario` (`id`, `name`, `kind`). Removed and replaced
entities give no records unless the search passes `include_removed=true` —
the way to ask what replaced a thing. An entity or a scenario still without a
search vector (`vectors` of `arch_status`) is found by its names only until
the service fills it. A project without a model is searched by vector and full
text alone; when it holds documents or decisions, the answer names it in
`projects_without_model`: filling its model is required — except a project
whose backfill is `completed` with no portion; one portion makes the model
required again.

For the views of the graph read [PROJECT MODEL](./project-model.md#project-model).
