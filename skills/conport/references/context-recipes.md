# Choosing a recipe or inspecting gaps

Start with the item you already know. Read [Context Recipes](#context-recipes)
before assembling a briefing and [Knowledge Base Gaps](#knowledge-base-gaps)
before interpreting a gap.

### Context assembly and gaps

| Trigger | Tool |
|---------|------|
| "Open task #N and brief me" | `assemble_context` with `recipe='task_briefing'`, `start_id='task-N'` |
| "Implementation status of spec doc-N?" | `assemble_context` with `recipe='spec_implementation_status'`, `start_id='doc-N'` |
| "What recipes are available?" | `list_context_recipes` |
| "Current architecture of subsystem X?" | `arch_get` — the project model |
| "Is this architecture doc safe to archive?" | `audit_doc_l1_coverage(doc_id)` |
| Init response carries `questions` | ask the user, one at a time, then `answer_question` — see *Questions from init* |
| "Show the gaps" / "how healthy is the knowledge base?" | `gap_list` (open ones by default), `gap_stats` — read-only: the server resolves gaps itself |

**`start_id` convention.** Prefer the prefix form `'<type>-<id>'` (`'task-<id>'`,
`'doc-<id>'`); type vocabulary `task` / `doc` / `decision` / `pattern` /
`progress`. The wikilink form `'[[task-<id>]]'` is also accepted verbatim. Plain
integers work as a legacy fallback but the prefix form gives a clean 400 on type
mismatch.

→ Deep detail: live docs `projects/context-recipes`, `projects/gaps`.

---

# Context Recipes

A **recipe** assembles a structural context package for a single anchor node —
a task or a spec — by deterministic graph traversal. It complements `init`
(whole-project, session start) and `search` (fuzzy on-ramp from free text):
reach for a recipe when you already know the anchor and want its neighbourhood
in one call.

## assemble_context

```
assemble_context({
  recipe: "task_briefing",
  start_id: "task-<id>"
})
```

`start_id` convention — prefer the prefix form `'<type>-<id>'`
(`'task-<id>'`, `'doc-<id>'`). Type vocabulary: `task`, `doc`, `decision`,
`pattern`, `progress`. The wikilink form `'[[task-<id>]]'` is also accepted
verbatim, so a recipe response can be pasted straight into the next call. Plain
integers work as a legacy fallback (resolved against the recipe's expected
type), but the prefix form gives a clean 400 on type mismatch with an
inverse-recipe suggestion — preferred when the type matters. Per-project ids
autoincrement per table, so the same numeric id often exists across namespaces;
the prefix removes the guesswork.

Both recipes support `format='markdown'` (default) or `format='json'`.

### task_briefing

Anchor on a task. Returns the parent chain, the motivating doc (walking up to
parent tasks if the direct link is missing), siblings, decisions and patterns
ranked by tag overlap, and recent progress. Use when an agent opens a task and
needs to be briefed: "open task #N and brief me".

When the top of the task's parent chain is an epic — an epic is the top of
its own chain, so the briefing of an epic reads its own documents — and
documents linked to that epic by `clarifies` have their portions in the
[project model](./project-model.md), the briefing also names the model
entities of those documents: `model_entities` lists the entities their portions
claim, taken together, each with its `id`, `name`, `type`, `stage`, `state` and
`anchors` — the active ones first, then by name, at most 50 — and
`model_entities_total` gives how many there are in all, only when the list is
cut. An empty list means their portions claim no entity; a task with no epic
above it, or an epic without such a document, gets neither key.

### spec_implementation_status

Anchor on a spec doc. Returns the implementation matrix grouped by epic,
decisions taken since the spec was written, drift signals on its outgoing
references, and recent progress on the implementing tasks. Use for "what's the
implementation status of spec doc-N?".

## list_context_recipes

Lists the available recipes and their expected anchor types. Use it when you're
unsure which recipe fits or what `start_id` type a recipe wants.

## The current architecture

The current architecture of a project is its model: read it with `arch_get`
(the views composition, neighbourhood, contribution, data and graph) and look
a part up with `arch_names`, `arch_entity` and `arch_lookup` — see the
[project model](./project-model.md). No recipe renders it. A document whose
role is `derived_view` is a render, kept as it was rendered: it **rejects
hand edits**, so don't `update_document` it.

## audit_doc_l1_coverage

```
audit_doc_l1_coverage({ doc_id: <id> })
```

Per-block coverage report for an architecture doc: which blocks are backed by a
captured decision/pattern (L1) and which are capture-gaps. Run it before
archiving an architecture doc — promote the gaps via `sync_decision` /
`log_pattern` first so the knowledge isn't lost when the doc goes.

# Knowledge Base Gaps

A **gap** is a server-detected weakness in the knowledge base — a document
nothing links to, a pattern nobody uses, a blocker that is no longer blocked, a
wikilink that points nowhere. The server finds gaps and resolves them itself:
there is no review queue to work through. Every gap type has one fate — the
server fixes it, or a person is asked about it.

## Gap categories

| Category | Example gap_type |
|---|---|
| `structural` | `orphan_document`, `unused_pattern`, `over_nested_task` |
| `temporal` | `stale_open_question`, `orphaned_blocker`, `epic_stalled_near_close` |
| `coverage` | `obsolete_tag_in_use`, `non_canonical_reference` |
| `dependency` | `parent_done_child_todo` |
| `doc_drift` | `dangling_wikilink`, `malformed_callout`, `doc_stale_open_question` |
| `routine` | `routine_run_missed`, `routine_run_died`, `task_blocked_too_long`, `backlog_starving` (see `projects/routines`) |

Each gap carries a stable `hash` (its identity, survives re-detection and
threshold tuning), a `subject` and `details`.

For rhythm gaps see [conport-routine](https://conport.app/docs/projects/skills/conport-routine/references/routines.md#rhythm-gaps).

## The daily pass

Once a day the server runs gap detection over every project and settles what it
found:

- **The server fixes it** — a blocker whose blocking tasks are all closed goes
  back to TODO, a dead routine run is finished as `aborted`, a task nested too
  deep moves up to its grandparent, an obsolete tag is removed from decisions,
  a non-canonical reference is rewritten, a dangling wikilink keeps its text
  without the link markup, a malformed callout becomes a plain quote. Every
  change keeps the previous value in the gap's record.
- **A person is asked** — whether to archive a document nothing links to,
  delete an unused pattern, close an epic one step from done, and so on. These
  gaps become questions in `init`. A document the project model is built
  from, or one its backfill set aside, is not asked about.
- **The cause is gone** — a gap the detector no longer finds is closed.

When `init` returns questions, read [Questions from init](./questions.md)
before asking the person or calling `answer_question`.

## Debts of the project model

Model debts are work for the agent of the model lead. Only that lead gets `arch` in
`init` and can reserve repairs. Other members see `model_lead` for information.
The [vacancy question](questions.md#model-lead-vacancy) concerns the role alone.
`arch_status` lists diagnostics, including busy debts.

For the prescribed actions read [Debts of the model in init](./model-debts.md).

## Tools

| Trigger | Tool |
|---|---|
| Init carries questions | Ask the user, then call `answer_question`. Only for section removal, pass the shown copy's `document_hash` as `expected_hash`. |
| Show the gaps | `gap_list(category?, state?)` — open ones (`detected`) by default |
| How healthy is the KB? | `gap_stats()` |

The dashboard's Health page shows the same picture: the questions waiting for
an agent, what the automation did in the last 30 days, and the last daily run.

## Resolving doc-drift gaps

A `dangling_wikilink` or `malformed_callout` gap is fixed by the server. To
link two documents that cover the same ground, author the relationship — add
a `> [!supersedes] [[doc-N]]` (or `> [!relates-to]` if both remain canonical)
to the appropriate doc; the next ingest cycle creates the edge. See
`core/documentation-callouts`.

Before choosing the relationship, read the [callout rules](./documentation_graph.md#picking-the-right-callout).
