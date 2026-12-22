# Editing documents and linking claims

For a narrow change, read [Documentation](#documentation) and the
[block model](#block-level-document-model) before writing. For a spec,
check the [append-only invariant](#spec-append-only-invariant) first.

### Documentation

| Trigger | Tool |
|---------|------|
| Spec / API docs | `add_document` |
| Replace the body | `update_document(project, document_id, content=<full markdown>, expected_hash=<document_hash>)` |
| Metadata alone, including removing a tag | `update_document` without `content` or `expected_hash` |
| Delete a reviewed document | `delete_document(project, document_id, expected_hash=<document_hash>)` |
| List a doc's blocks (pick ULIDs before a surgical edit) | `list_blocks(project, document_id)` |
| Read / edit / insert / delete one block | `get_block` / `update_block` / `insert_block` / `delete_block` |
| Read a doc (with its link stubs rendered) | `get_document` (`raw=true` for unmodified markdown) |
| "Who references this doc/block?" | `get_block_backlinks` (omit `block_ulid` for whole doc) |
| "What's similar to this block but not yet linked?" | `get_semantically_related_blocks` |
| Overlapping content / linking two docs | author one callout — `[!supersedes]` / `[!resolves]` / `[!extends]` / `[!relates-to]` |

**Block-level editing is the default for any narrow change** — including specs.
Use `update_block` / `insert_block` / `delete_block` for surgical edits; only one
block re-embeds and the spec append-only invariant doesn't engage.
`update_document(content=...)` is the **wholesale-rewrite** channel.

**Read before editing.** In `core` you can call `get_document` and
`answer_question`. Enable the `documents` group for block tools and
`delete_document`. Every body edit takes `expected_hash` equal to the
whole `document_hash` of the copy you used. If a server returns no hash
on read, wait for its update and read again before writing.

- For a narrow change, including a clarification in a spec, pick the ULID
  from `list_blocks`. Read the target or insertion neighbour with `get_block`.
  If the two `document_hash` values differ, list again, reselect and reread
  the target. Send the matching hash with `update_block`, `insert_block` or
  `delete_block`. For an empty document use the list's `document_hash`
  for insertion. Never substitute the block's `content_hash`.
- For a replacement, start with `get_document(project, document_id, raw=true)`.
  Edit that Markdown, preserving other changes. Even an empty replacement
  needs its source hash. Creation takes no condition.
- Before deleting a whole document, read it raw and verify intent against
  that copy. Always pass its hash, even though the server permits omission.
  On `document_changed` reread and confirm deletion again. Never retry
  unconditionally. Success returns `message` alone. Retire a deleted copy.

Check each result under *POST-WRITE VERIFICATION* before continuing.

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

## Read the source

The condition checks the **whole document**. Send the original `document_hash`
as `expected_hash`. It covers the stored Markdown, including separators,
and consists of 64 lowercase hex digits. The block's `content_hash` serves
only that block. Even an edit to a different block can cause a conflict.

Use the project handle or name and the document number within that project.
For REST, `D` means `/api/v1/projects/{project}/documents/{document_id}`,
`B` means `D/blocks` and `U` means `B/{block_ulid}`.

| MCP | REST | Read result |
|---|---|---|
| `get_document(project, document_id, raw=true)` | `GET D?raw=true` | Stored Markdown and `document_hash` for a replacement or verification |
| `list_blocks(project, document_id)` | `GET B` | `{blocks, total, document_hash}` in document order. MCP shows `text_preview`. REST returns full blocks. |
| `get_block(project, document_id, block_ulid)` | `GET U` | `{ulid, type, ord, text, attrs, content_hash, created_at, updated_at, document_hash}` |

An empty document returns `blocks=[]`, `total=0` and a `document_hash`.
A missing document gives an error (REST 404) without a hash. A missing
block also gives an error. If a successful read lacks the hash, wait for
the server update and read again.

## Edit one block

1. Enable the `documents` group and call `list_blocks(project, document_id)`.
   Pick the target ULID and read `target = get_block(project, document_id, block_ulid)`.
   If the document hashes differ, list again and choose the target anew.
2. Prepare exactly one Markdown block from that read. Call
   `update_block(project, document_id, block_ulid, markdown, expected_hash=target.document_hash)`.
   REST takes `markdown` and `expected_hash` in the JSON body of `PATCH U`
   and returns 200. The MCP result includes `ulid`, `type`, `content_hash`
   and the new `document_hash`.
3. Check `warning` and follow any `model_portion.action`. Each write commits
   separately. While the resulting text and targets are known, pass the
   previous success's `document_hash` as the next block's `expected_hash`.
   Reread to select a new target or verify serialization.

For a separate insertion, read the neighbour as `target` and call
`insert_block(project, document_id, markdown, after=target.ulid, expected_hash=target.document_hash)`
or `POST B` with the same edit fields in JSON (201). Use `before` to insert
on the other side. Omit both neighbours to append. For an empty document,
use the list's hash. The result includes the new `ulid` and `ord`.

To replace most of the body, edit the raw copy and call
`update_document(project, document_id, content=<full markdown>, expected_hash=<document_hash>)`
or `PUT D` with both fields in JSON. Unchanged blocks keep their ULIDs.

## Delete a block or a document

| MCP | REST | Success |
|---|---|---|
| `delete_block(project, document_id, block_ulid, expected_hash=target.document_hash)` | `DELETE U?expected_hash=<hash>` | REST 200 with JSON `{ulid, document_hash, model_portion?, warning?}`. MCP also returns `message`. |
| `delete_document(project, document_id, expected_hash=reviewed.document_hash)` | `DELETE D?expected_hash=<hash>` | REST 204 with no body. MCP returns `message` alone. There is no result hash. |

For a block deletion, read the block as `target` before deciding to remove
it. For whole-document deletion, first read
`reviewed = get_document(project, document_id, raw=true)` and send the
hash of the copy you chose to delete. The server keeps this
condition optional even after rollout and checks it whenever supplied.
After a conflict, review the new copy and confirm the choice again.
After a lost response check whether the target still exists. Never repeat
a deletion without its condition. Stop using a deleted copy.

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

On `document_changed` (409) the server refused the entire edit. Reread
and prepare it again on the current text. Never put a new hash on the old
request. On `warning.code=expected_hash_missing` the write already succeeded
without protection. Stop and report the lost condition. For that warning
or a lost response, verify the raw document before proceeding as described
in `core/post-write-verification`. Reading a whole doc with its link stubs
rendered is `get_document` (`raw=true` for the unmodified markdown).

# Spec Append-Only Invariant

Specs are append-only by design: clarify them in place, but never quietly
rewrite a claim a spec made. The invariant guards the **wholesale-rewrite path**
(`update_document` on a `doc_type='spec'` body), which requires a `change_kind`.

Read `source = get_document(project, document_id, raw=true)` and prepare
the amendment on that text. For a full replacement call
`update_document(project, document_id, content=<amended markdown>, change_kind='amend', reason=<why>, expected_hash=source.document_hash)`.
On `document_changed` reread and rebuild the amendment around concurrent
changes. Check the result hash and follow any `model_portion.action`.

## change_kind

| `change_kind` | Meaning | Result |
|---|---|---|
| `amend` | clarification / typo / formatting fix | Allowed; logged as an amendment with a mandatory `reason` |
| `substantive` | a meaningful claim change | **Rejected.** Author a new spec via `add_document` and link the old one with `link_items(relationship='supersedes')` |

So a substantive change to what a spec asserts is never an in-place edit — it's
a new spec that supersedes the old one. The old spec stays as the historical
record; the supersedes edge tells readers which one is current.

## Block tools are surgical, not a loophole

Prefer `update_block`, `insert_block` or `delete_block` for a narrow edit.
These tools omit `change_kind`. Pass the original document's hash as
`expected_hash` on the first edit and the previous result's `document_hash`
on each subsequent edit while the text and targets are known. Reread if
either is uncertain. Never chain block edits to change a claim.

A pile of amendments on a single spec is almost always a smell: it
usually means the author was bouncing between block tools and `update_document`
to repair structure, not a real spec evolution. If you find yourself amending
repeatedly, stop and ask whether the claim actually changed — if so, it's a new
spec.

## Derived views reject all edits

A `doc_role='derived_view'` document is a render, kept as it was rendered: it
rejects **any** body edit. Never hand-edit it; the current architecture is the
project model, read with `arch_get`.
