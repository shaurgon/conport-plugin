# Documents and Git history

See [Call format](command_list.md#call-format) for the tool prefix and the difference between **Refusals** and **Errors**.

## Documents

### add_document

Create a document

```
mcp__conport__add_document({
  project: <project>,
  title: "API Spec",
  content: "# API\n...",
  doc_type: "api_docs"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| title | string | yes | Title (max 200 chars) |
| content | string | yes | Content (max 50000 chars) |
| doc_type | string | yes | spec \| runbook \| api_docs \| tutorial \| architecture \| meeting_notes \| plan \| other |
| author | string | no | Author (max 100 chars) |
| tags | array | no | Tags |
| parent_document_id | integer | no | Per-project ID of parent document |

**Returns:** a slim echo — `id` and `tags`, so you can confirm where the body
landed. The body is split into blocks on the
write itself; their embeddings follow in the background.

**Similar documents.** After `add_document` or a full body replacement with
`update_document` (including an accepted spec amendment), the response adds
`similar_documents`. It compares the accepted body with other active documents
in this project, including plans. Reads, metadata changes and individual block
edits skip this check.

By default up to five matches give `ref`, `title`, `doc_type`, `block_coverage`,
`window_coverage`, `window_jaccard` and `supersedes` (existing whole-document
pairs with `from` and `to`). Coverage measures overlap against the smaller
document, counting repeated blocks only as often as both contain them.
Window scores use sets of five consecutive words. Jaccard measures overlap
against the union.

`similar_documents_status` is `complete` for a full scan, `partial` for a
limited scan, `unavailable` if the check failed or `disabled` when switched off.
`similar_documents_truncated` flags more matches or a partial scan. Even an
empty list carries a status. The write succeeded. Never retry it for advice.
Read the matches to distinguish revisions from separate measurements or a
spec and its plan. Suggestions never link, merge or delete documents.

`conport plan import` includes these fields beside `plan_doc` in JSON.
`conport superpowers migrate --apply` includes them in each `files[]` entry
for a written spec or plan. Previews, skipped writes, tag-only changes and
older servers omit the fields. Absence means no advice was returned.

**Errors:** a call without `doc_type` fails before anything is written, with
the action `name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other`.
REST answers the same action with 422 on `POST /api/v1/projects/{project}/documents`
and on the upload below.

**Uploading a file** — the `conport` CLI sends a Markdown file of the
repository as a new document:
`npx -y conport@^0.17.0 documents upload <file> --doc-type <type> [--title <title>] [--created-at <date>] [--tags <tags>] [--author <author>]`.

| Flag | Required | Description |
|------|----------|-------------|
| `--doc-type` | yes | spec \| runbook \| api_docs \| tutorial \| architecture \| meeting_notes \| plan \| other; without it the CLI refuses before any request: `--doc-type is required: name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other` |
| `--title` | no | The title of the document; default: the first `#` heading of the file, else its name. An upload repeated after a lost answer is recognised by this title |
| `--created-at` | no | A past date of creation with its offset, e.g. `2023-02-01T10:00:00+03:00` — the date of the file's first commit; it becomes the date of creation and of the last update |
| `--tags` | no | Tags, comma-separated |
| `--author` | no | Author |

| Tool | Required params | Notes |
|---|---|---|
| `add_document` | `title`, `content`, `doc_type` | `doc_type`: spec \| runbook \| api_docs \| tutorial \| architecture \| meeting_notes \| plan \| other — required, with no default: without it the call is refused with the action `name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other`, as REST answers 422 on `POST /documents` and on the upload form. |

See **Uploading a file** in this section for the CLI flags.

### update_document

Replace the document body and/or update metadata. Body changes go through the block reconciliation engine (unchanged blocks keep ULIDs + embeddings, changed blocks re-embed, deleted blocks are dropped).

```
mcp__conport__update_document({
  project: <project>,
  document_id: 5,
  content: "# Auth Design\n\nFull markdown body — replaces the document content.\n\n## API\n..."
})
```

The body is parsed into blocks server-side via the block reconciliation algorithm — unchanged blocks keep their ULIDs (and their embeddings), changed blocks get re-embedded, deleted blocks are dropped. Cheaper than naive replace because only the dirty parts hit Mistral.

Metadata-only updates work without a `content` field — pass just `title`, `doc_type`, `tags`, etc. The body and its blocks stay as they are.

For surgical single-block edits, prefer `update_block` (skips the parse/reconcile round-trip).

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| content | string | no | Full markdown body. Omit for metadata-only update. |
| title | string | no | New title |
| doc_type | string | no | spec \| runbook \| api_docs \| tutorial \| architecture \| meeting_notes \| plan \| other |
| tags | array | no | New tag list |
| author | string | no | New author |
| status | string | no | Lifecycle status — `active` (default) or `archived`. Archived documents drop out of default listings and search but stay readable by id. |
| change_kind | string | no | `amend` \| `substantive` — required to change the **body** of a `doc_type='spec'` document. `substantive` is always rejected: author a new spec with `add_document` and emit a `supersedes` edge instead |
| reason | string | no | Why the amendment was made. Required with `change_kind: "amend"`, recorded in the spec amendment log |
| model_role | string | no | Role in the project model — `structure` (describes what exists now) \| `history` (describes what has been replaced) \| `none` (no portion). Metadata: needs no `change_kind`, leaves the body as it is. `none` withdraws the document's portion of the model |

**Returns:** a slim echo — `id` and `tags` — and, for a new body of a document
with a portion of the project model, `model_portion` when the portion is stale
after the edit or the edit changed blocks the portion does not claim (see
*update_block*).

Only a successful full `content` write also returns `similar_documents`,
`similar_documents_status` and `similar_documents_truncated` as described
under `add_document`. Metadata-only updates skip the comparison.

**Errors:** a `doc_role='derived_view'` document rejects any body change (a
derived view is a render, kept as it was rendered); a spec body edit without `change_kind`,
with `change_kind: "substantive"`, or with `change_kind: "amend"` and no
`reason`, is rejected as well.

| Tool | Required params | Notes |
|---|---|---|
| `update_document` | `document_id` | Wholesale body via `content`; spec bodies require `change_kind`. Metadata-only without `content`. `status` = active \| archived. `model_role` = structure \| history \| none — the role in the project model, metadata only; `none` withdraws the document's portion. A new body of a document with a portion of the project model answers `model_portion` when the portion is stale after the edit or the edit changed blocks the portion does not claim (see the architecture-model page). |

See the [project model](https://conport.app/docs/projects/architecture-model.md) for document roles and how to handle `model_portion`.

### list_blocks

List a document's blocks in order with their ULIDs — the discovery step before
`get_block` / `update_block` / `insert_block` / `delete_block`.

```
mcp__conport__list_blocks({
  project: <project>,
  document_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |

**Returns:** `blocks` (`ulid`, `type`, `ord`, `text_preview` — truncated at 200
chars, `content_hash`) and `total`. Use `get_block` for a full block body.

| Tool | Required params | Notes |
|---|---|---|
| `list_blocks` / `get_block` / `update_block` / `insert_block` / `delete_block` | `document_id` (+ `block_ulid` / `markdown`) | Surgical block model — see the block-model page. A write of a block of a document with a portion of the project model answers `model_portion` when the portion is stale after the write (`stale` with `blocks` and the action to bring them in line) or the write changed blocks the portion does not claim (`unclaimed_blocks`) |

See the [block model](https://conport.app/docs/projects/block-model.md) for block identifiers and edits.

### get_block

Read one block by ULID.

```
mcp__conport__get_block({
  project: <project>,
  document_id: 5,
  block_ulid: "01HZ8XR3VKQM6T7B9YJK5R2WPF"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| block_ulid | string | yes | ULID of the block to read |

**Returns:** the block JSON — `{ulid, type, ord, text, attrs, content_hash,
created_at, updated_at}`. An unknown ULID is an error, not an empty result.

See [list_blocks](#list_blocks) for the shared parameter summary.

### update_block

Replace one block's markdown without touching the rest of the document. Surgical — only this block re-embeds.

```
mcp__conport__update_block({
  project: <project>,
  document_id: 5,
  block_ulid: "01HZ8XR3VKQM6T7B9YJK5R2WPF",
  markdown: "## API Endpoints\n\nNew content for just this heading-block."
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| block_ulid | string | yes | ULID of the block to update |
| markdown | string | yes | New markdown for this block. Must parse to **exactly one** block — a multi-block payload is rejected |

**Returns:** `ulid`, `type`, `content_hash` and `changed_block_ids` (the blocks
queued for re-embedding); `model_portion` when the document has a portion of
the project model and the portion is stale after the edit, or the edit changed
blocks the portion does not claim.

**`model_portion`** — the hint of an edit of a document with a portion, in the
answers of `update_document`, `update_block`, `insert_block` and
`delete_block` (on REST the `PUT` of a document and the writes of a block;
the `DELETE` of a block answers 204 without it). `{stale: true, blocks,
action}` when the portion is stale now — `blocks` names every changed, gone
and new block; `{stale: false, unclaimed_blocks, action}` when the edit
changed blocks no claim of the portion names. Take the `action`; without a
hint the key is absent.

**Refused when it would change the blocks of the document.** The edit is checked
against the body it would leave: if that body reads back as other blocks than
the ones stored, nothing is written and the error names the one call to make.
`block_joins_list` — a block set under a list that the list would take in:
change that list with `update_block`. `block_edit_changes_blocks` — any other
case (a block below an unclosed HTML comment, for example): write the whole body
with `update_document`.

See [list_blocks](#list_blocks) for the shared parameter summary.

### insert_block

Insert a new block. Pass `after=<ulid>` or `before=<ulid>` to position it; omit
both to append at the end. `after` wins when both are given.

```
mcp__conport__insert_block({
  project: <project>,
  document_id: 5,
  markdown: "## New Section\n\nFresh paragraph.",
  after: "01HZ8XR3VKQM6T7B9YJK5R2WPF"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| markdown | string | yes | Markdown for the new block. Must parse to **exactly one** block |
| after | string | no | ULID to insert after (takes precedence over `before`) |
| before | string | no | ULID to insert before (ignored when `after` is given) |

**Returns:** `ulid`, `type`, `ord`, `content_hash` and `changed_block_ids`;
`model_portion` when the document has a portion of the project model and the
edit leaves it stale or changed blocks it does not claim (see *update_block*).

**Refused when it would change the blocks of the document.** The edit is checked
against the body it would leave: if that body reads back as other blocks than
the ones stored, nothing is written and the error names the one call to make.
`block_joins_list` — a block set under a list that the list would take in:
change that list with `update_block`. `block_edit_changes_blocks` — any other
case (a block below an unclosed HTML comment, for example): write the whole body
with `update_document`.

See [list_blocks](#list_blocks) for the shared parameter summary.

### delete_block

Delete one block by ULID. The document re-serializes; an unknown ULID is an
error.

```
mcp__conport__delete_block({
  project: <project>,
  document_id: 5,
  block_ulid: "01HZ8XR3VKQM6T7B9YJK5R2WPF"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| block_ulid | string | yes | ULID of the block to delete |

**Returns:** a confirmation `message` and `changed_block_ids`;
`model_portion` when the document has a portion of the project model and the
edit leaves it stale or changed blocks it does not claim (see *update_block*).

**Refused when it would change the blocks of the document.** The edit is checked
against the body it would leave: if that body reads back as other blocks than
the ones stored, nothing is written and the error names the one call to make.
`block_joins_list` — a block set under a list that the list would take in:
change that list with `update_block`. `block_edit_changes_blocks` — any other
case (a block below an unclosed HTML comment, for example): write the whole body
with `update_document`.

See [list_blocks](#list_blocks) for the shared parameter summary.

### list_documents

List documents

```
mcp__conport__list_documents({
  project: <project>,
  doc_type: "spec"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| doc_type | string | no | Filter by type |
| model_role | string | no | Filter by role in the project model: `structure` \| `history` \| `none` |
| limit | integer | no | Max results (default: 50) |

**Returns:** `documents` (newest update first — `id`, `title`, `doc_type`,
`doc_role`, `model_role`, `status`, `author`, `tags`, timestamps, `content_preview` truncated
at 200 chars, `content_length`) and `total`. Archived documents are not listed.

| Tool | Required params | Notes |
|---|---|---|
| `list_documents` / `delete_document` | (`doc_type` / `document_id`) | `list_documents` filters by `model_role` too |

### get_document

Get a document. By default the response carries Wave 5 render-time stubs
injected for sections with incoming `supersedes` / `resolves` / `extends`
edges (when the server-side `DOC_GRAPH_RENDER_STUBS` flag is on). Pass
`raw=true` for the unmodified markdown — useful for parser tests and raw
exports.

```
mcp__conport__get_document({
  project: <project>,
  document_id: 5,
  raw: false
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |
| raw | boolean | no | If true, bypass stub injection. Default false. |

**Returns:** the full document — `id`, `title`, `content`, `doc_type`,
`doc_role`, `model_role`, `status`, `parent_document_id`, `author`, `external_url`, `tags`,
`children_count`, timestamps. An unknown document is an error.

| Tool | Required params | Notes |
|---|---|---|
| `get_document` | `document_id` | `raw=true` bypasses Wave 5 render stubs |

### get_block_backlinks

Incoming Wave 6 document links pointing at this document or one of its
blocks. Surfaces *authored* references — the markdown callout/wikilink
that produced each edge sits in `source_text`.

```
mcp__conport__get_block_backlinks({
  project: <project>,
  document_id: 12,
  block_ulid: "01HZ...",   // omit for whole-doc + all blocks
  edge_types: ["supersedes", "resolves"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Document targeted by incoming edges |
| block_ulid | string | no | Restrict to one block's incoming edges |
| edge_types | string[] | no | Filter: `supersedes`, `resolves`, `relates_to`, `extends`, `wikilink`. Unknown values raise 400. |
| limit | integer | no | 1..200 (default 50) |
| offset | integer | no | Pagination offset |

**Returns:** `backlinks` (`from_doc_id`, `from_doc_title`,
`from_block_ulid`, `to_block_ulid`, `edge_type`, `source_text`, `weight`,
`source_offset`, `created_at`) and `total`. A backlink has no number of its
own: the document and block it starts in, the block it points at and its
kind name it.

| Tool | Required params | Notes |
|---|---|---|
| `get_block_backlinks` | `document_id` | Incoming document links; omit `block_ulid` for whole doc; `edge_types` filter |

### get_semantically_related_blocks

Top-N semantically related blocks by embedding similarity. Excludes the
source block itself and any blocks already linked to/from it by an
authored document link — surfaces *discovered* relationships, not
already-authored ones. Companion to `get_block_backlinks`.

```
mcp__conport__get_semantically_related_blocks({
  project: <project>,
  document_id: 12,
  block_ulid: "01HZ...",
  limit: 5,
  threshold: 0.7
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Source document |
| block_ulid | string | yes | Source block ULID (must exist and have an embedding) |
| limit | integer | no | 1..50 (default 10) |
| threshold | number | no | Min cosine similarity in [0, 1] (default 0.8) |

**Returns:** `related` (`doc_id`, `doc_title`, `block_ulid`, `block_preview`,
`similarity`) and `total`. A source block whose embedding has not been computed
yet is an error, not an empty result.

| Tool | Required params | Notes |
|---|---|---|
| `get_semantically_related_blocks` | `document_id`, `block_ulid` | Discovered (not yet linked) similar blocks; `limit`, `threshold` |

### delete_document

Delete a document

```
mcp__conport__delete_document({
  project: <project>,
  document_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| document_id | integer | yes | Per-project document ID |

**Returns:** a confirmation `message`. An unknown document is an error.

See [list_documents](#list_documents) for the shared parameter summary.

---

## History of git (CLI)

No MCP tool reads the history of a repository: the server sees no local code.
The `conport` CLI reads it on the machine and sends nothing to ConPort; the
onboarding procedure of the conport skill (`references/project-onboarding.md`)
runs it.

See [Project onboarding](./project-onboarding.md) for the procedure.

### conport history

```
npx -y conport@^0.17.0 history [--since <YYYY-MM-DD>] [--to <sha>] [--ignore <path>]... [--json]
npx -y conport@^0.17.0 history --stage <N> [--since …] [--to …] [--ignore …] [--json]
```

| Flag | Description |
|------|-------------|
| `--to` | The top commit of the first-parent line; default `HEAD`. Pass the tip of the main branch and the same full hash on every later call, so new commits do not move the stages |
| `--since` | Leaves out the commits before the date; the stages are counted after it |
| `--ignore` | A path left out, as many as needed: at most 50 paths of 1 to 512 characters each; the noise and `arch.ignore` of the `.conport.json` committed in the tree of `--to` are left out anyway |
| `--stage` | The summary of one stage of the table instead of the table |
| `--json` | One JSON object on stdout |

Without `--stage` the answer is the table of stages: `branch`, `to` (the full
hash), `to_at`, `since`, `history_truncated` and `stages`, each with `n`,
`from`, `to`, `first`, `last`, `commits`, `tags` and `units`. With `--stage N`
it is that stage with `areas` (its hot areas), `structure` (the folders that
appeared and went) and up to 200 `messages` (`sha`, `at`, `subject`, `body` cut
to 500 characters, `units`), with `messages_more` for the rest. No author is in
the answer in any form. The table is kept in `.conport/onboarding/`, out of
git.

**Refusals** (exit code 1, one line each): `not a git repository: connect without history — the first fill of the conport skill`;
`no commits: connect without history — the first fill of the conport skill`;
`shallow clone: run git fetch --unshallow and run conport history again`;
`--since takes a date YYYY-MM-DD`;
`--stage takes a stage number: 1, 2, …`;
`--ignore takes at most 50 paths of 1 to 512 characters: drop or merge the paths and run conport history again`;
`no commits after <date>: pass an earlier --since`;
`no commit <sha>: the history was rewritten — run conport history without --to and start the history pass over`;
`too many stages (<K>): pass a later --since`;
`no stage <N>: the history has <K> stages`. A history cut by the limits of the
CLI answers with `history_truncated: true` and a line on stderr, exit code 0.

---

[Call format and tool index](command_list.md#call-format)
