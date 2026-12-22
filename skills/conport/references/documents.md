# Editing documents and linking claims

For a narrow change, read [Documentation](#documentation) and the
[block model](#block-level-document-model) before writing. For a spec,
check the [append-only invariant](#spec-append-only-invariant) first.

### Documentation

| Trigger | Tool |
|---------|------|
| Spec / API docs | `add_document` |
| Wholesale body / metadata update | `update_document(content=<full markdown>, ...)` |
| List a doc's blocks (pick ulids before a surgical edit) | `list_blocks(document_id)` |
| Read / edit / insert / delete one block | `get_block` / `update_block` / `insert_block` / `delete_block` |
| Read a doc (with its link stubs rendered) | `get_document` (`raw=true` for unmodified markdown) |
| "Who references this doc/block?" | `get_block_backlinks` (omit `block_ulid` for whole doc) |
| "What's similar to this block but not yet linked?" | `get_semantically_related_blocks` |
| Overlapping content / linking two docs | author one callout — `[!supersedes]` / `[!resolves]` / `[!extends]` / `[!relates-to]` |

**Block-level editing is the default for any narrow change** — including specs.
Use `update_block` / `insert_block` / `delete_block` for surgical edits; only one
block re-embeds and the spec append-only invariant doesn't engage.
`update_document(content=...)` is the **wholesale-rewrite** channel.
A block edit is refused when the body it leaves would read back as other
blocks than the rows hold — a block set under a list that the list would take
in, for example. The refusal names the one call to make instead: `update_block`
on the list (`block_joins_list`) or `update_document` with the whole body
(`block_edit_changes_blocks`).

**Spec append-only invariant.** `update_document` on a `doc_type='spec'` body
requires `change_kind`: `amend` (clarification/typo — allowed, logged with a
mandatory `reason`) or `substantive` (a meaningful claim change — **rejected**;
author a new spec and link the old one with `link_items(relationship='supersedes')`).
Don't chain block edits to rewrite a spec's claims either.

**Don't create a doc when an edit will do.** Never `add_document` whose purpose
is to *describe / amend / react to* an existing doc — that accumulates synthesis
drift. Edit the original, or author an addendum with an explicit callout
(`> [!extends] [[doc-N]]` / `> [!supersedes] [[doc-N]]`); default to
`> [!relates-to]` when unsure.

After writing a document, check similar_documents for earlier editions and
shared material. Read the matching documents before choosing how to link
them. A suggestion never authorizes a merge or deletion. The fields are
described under [add_document](./tools-documents.md#add_document).

→ Deep detail: live docs `projects/block-model`, `projects/spec-append-only`,
`core/documentation-callouts`; full agent reference in
`references/documentation_graph.md`.

Read [Picking the right callout](./documentation_graph.md#picking-the-right-callout)
before linking overlapping documents.

## Documentation Graph: callout decision

When new document content overlaps with something already stored, link the two
explicitly instead of leaving two half-stale docs on the same topic. `search`
the corpus first; if you find overlap, author one callout in the **newer** doc.

## The four callouts

| If… | Use | Place callout in |
|---|---|---|
| New replaces old wholesale | `[!supersedes]` | newer doc |
| New answers an open question stated elsewhere | `[!resolves]` | answering doc |
| New adds detail; both stay canonical for their layer | `[!extends]` | extension |
| Cross-cutting concern; both authoritative | `[!relates-to]` | either (doc-level, one edge per pair) |

Default to `[!relates-to]` when unsure — drift detection will surface real
supersessions later. Syntax is a blockquote callout naming the target wikilink:

```markdown
> [!supersedes] [[doc-<id>]]
```

For section anchors, rendering and backlinks read the
[documentation graph](./documentation_graph.md).

# Block-Level Document Model

A ConPort document is stored as an ordered list of **blocks**, each with a stable
ULID and its own embedding. Surgical edits operate on one block at a time, so a
narrow change re-embeds only that block and leaves the rest of the document's
structure, ULIDs, and embeddings untouched. Block-level editing is the **default
for any narrow change** — including specs.

## When to use blocks vs the whole body

- `update_document(content=<full markdown>)` is the **wholesale-rewrite** channel
  — use it only when you really mean to replace most of the body. The body is
  parsed into blocks server-side via reconciliation: unchanged blocks keep their
  ULIDs (and embeddings/entity mentions), changed blocks re-embed, deleted blocks
  are dropped. Cheaper than a naive replace because only the dirty parts re-embed.
- Block tools are for surgical edits — one block re-embeds per call, document
  structure is preserved, and the spec append-only `change_kind` gate doesn't
  engage.

## The block tools

| Tool | Use |
|---|---|
| `list_blocks(document_id)` | List a doc's blocks — pick ULIDs before a surgical edit |
| `get_block(document_id, block_ulid)` | Read one block |
| `update_block(document_id, block_ulid, markdown)` | Replace one block's markdown |
| `insert_block(document_id, markdown, after?\|before?)` | Insert a new block; omit both to append at end; pass at most one of `after`/`before` |
| `delete_block(document_id, block_ulid)` | Delete one block (404 if it doesn't exist) |

`get_block` returns the block JSON: `{id, ulid, document_id, ord, type, text,
attrs, content_hash, created_at, updated_at}`.

## When a block edit is refused

`update_block`, `insert_block` and `delete_block` check the body the edit would
leave. If that body would read back as other blocks than the ones stored, the
edit is refused and nothing is written — otherwise the next full write of the
same text would drop a block and its ULID. The error names the one call to make:

| Code | When | Do instead |
|---|---|---|
| `block_joins_list` | A block set under a list that the list would take in — a second list with the same marker, an indented quote | Change that list with `update_block` |
| `block_edit_changes_blocks` | Any other case — a block below an unclosed HTML comment, a line the block above would read as its heading | Write the whole body with `update_document` |

A whole-body write of a spec follows the append-only rule of specs, as any
other `update_document` does.

## Typical surgical edit

1. `list_blocks(document_id)` — see the structure, copy the target ULID.
2. `get_block(document_id, block_ulid)` — confirm you have the right block.
3. `update_block(document_id, block_ulid, markdown)` — replace just that block.

Insert relative to an existing block with `after`/`before`; append by omitting
both. Reading a whole doc with its link stubs rendered is `get_document`
(`raw=true` for the unmodified markdown).

# Spec Append-Only Invariant

Specs are append-only by design: clarify them in place, but never quietly
rewrite a claim a spec made. The invariant guards the **wholesale-rewrite path**
(`update_document` on a `doc_type='spec'` body), which requires a `change_kind`.

## change_kind

| `change_kind` | Meaning | Result |
|---|---|---|
| `amend` | clarification / typo / formatting fix | Allowed; logged as an amendment with a mandatory `reason` |
| `substantive` | a meaningful claim change | **Rejected.** Author a new spec via `add_document` and link the old one with `link_items(relationship='supersedes')` |

So a substantive change to what a spec asserts is never an in-place edit — it's
a new spec that supersedes the old one. The old spec stays as the historical
record; the supersedes edge tells readers which one is current.

## Block tools are surgical, not a loophole

Block tools (`update_block` / `insert_block` / `delete_block`) are not subject to
`change_kind` because they're surgical by construction — they're the **default**
for any narrow spec edit. But the rule still applies in spirit: don't chain block
edits to rewrite a spec's claims. Substantive claim changes → a new spec with a
`supersedes` edge.

A pile of amendments on a single spec is almost always a smell: it
usually means the author was bouncing between block tools and `update_document`
to repair structure, not a real spec evolution. If you find yourself amending
repeatedly, stop and ask whether the claim actually changed — if so, it's a new
spec.

## Derived views reject all edits

A `doc_role='derived_view'` document is a render, kept as it was rendered: it
rejects **any** body edit. Never hand-edit it; the current architecture is the
project model, read with `arch_get`.
