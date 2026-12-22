# Project knowledge

Before choosing a tool, identify what changed. For a task close use the
[Progress](#progress) rule even when the work also produced a decision.

Record project memory *during* the work, not in a batch at the end of the session.
The moment a decision is made, a trade-off is chosen, or a step is finished, persist it:
`sync_decision` for choices (with rationale and rejected alternatives), `log_progress`
for completed steps, `add_task` / `update_task` for the work itself.

Saving at the end loses context: rationale fades, intermediate decisions vanish, and an
interrupted session leaves nothing behind. Capture *why* something was decided and what
constraints shaped it — not a narrative of every action. Skip duplicates of what is already
stored.

### Patterns

| Trigger | Tool |
|---------|------|
| "Show me the patterns" | `list_patterns` |
| "Record a pattern" | `log_pattern` with name, description, tags |
| "Update / rename / re-tag a pattern" | `update_pattern` |
| "What approaches do we use?" | `list_patterns` or `search` by topic |

### Search

| Trigger | Tool |
|---------|------|
| Question about the project | `search` BEFORE answering |
| "What was decided about Y?" | `search` by topic |
| "What replaced X?" / a removed or replaced part of the project model | `search` with `include_removed=true` (see *PROJECT MODEL → Search through the model*) |
| "Which projects do I own?" / bootstrapping without a known project handle | `list_projects` |
| "Which repositories is this project made of?" / add, rename, rebind or remove one | `project_roots`, `add_project_root`, `rename_project_root`, `rebind_project_root`, `remove_project_root` (from a repository the CLI `conport root` commands send its fingerprint) |

### Sync

| Trigger | Tool |
|---------|------|
| Technology choice | `sync_decision` |
| Trade-off with rationale | `sync_decision` |
| Decision about the structure of the system | `sync_decision` with `entities` — the names of the model entities it is about (see *PROJECT MODEL → A decision names its entities*) |
| Read one decision's full body (id → tags + currency) before amending | `get_decision` |
| Amend / re-tag an existing decision | `update_decision` |
| Decision no longer holds, NO replacement | `deprecate_decision` (reason required) |
| Un-retire a decision | `reactivate_decision` |
| "Which decisions were written by hand?" | `list_decisions` with `source` (`manual` \| `progress_extraction` — the latter only for decisions extracted from progress entries before that extraction was removed; nothing is extracted from `log_progress` now) |

When recording a new decision, date each observation about the current state
and name its source. Keep it separate from the rule.

### Progress

| Trigger | Tool |
|---------|------|
| Standalone progress note (not a task close) | `log_progress` (a link is refused unless `linked_item_type` and `linked_item_id` are both given and name an existing item of this project) |
| **Closing a task** | `update_task` with `resolution=...` (auto-creates progress; do **not** also call `log_progress`) |
| Context has changed | `update_active_context` |

### Related items

Use `<type>-<number>` for each reference in a write. Inside a document,
prefer a wikilink such as `[[decision-<id>]]`.
Type vocabulary (lowercase): decision, task, doc, pattern, progress. No aliases.

Use `link_items` to connect records. The vocabulary for its endpoints also
includes the project model.

Source and target types: `decision`, `progress`, `pattern`, `task`, `doc`,
`entity` (an entity of the project model) — the canonical kinds the schema
lists; `document` is taken too, as a synonym of `doc`, and written as `doc`.
Relationship vocabulary — nine values, and the server refuses any other:
`mentions`, `implements`, `derived_from`, `references`, `clarifies`,
`relates_to` (default), `supersedes`, `blocks`, `depends_on`. The links the
server creates on its own (`mentions`, `implements`, `derived_from`,
`relates_to`) use the same types.

For a replacement or a structural decision, read [Search through the model
and A decision names its entities](./model-search.md). Before citing an
older decision, check [decision currency](./output.md#output-format).
