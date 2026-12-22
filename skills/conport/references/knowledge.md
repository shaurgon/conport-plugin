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
| Decision no longer holds, NO replacement | Check the target and consent under [Consent for a current decision](#consent-for-a-current-decision), then `deprecate_decision` with a reason |
| Replace a decision | Check the target and consent under [Consent for a current decision](#consent-for-a-current-decision), then `link_items(relationship="supersedes")` from new to old |
| Un-retire a decision | `reactivate_decision` |
| "Which decisions were written by hand?" | `list_decisions` with `source` (`manual` \| `progress_extraction` — the latter only for decisions extracted from progress entries before that extraction was removed; nothing is extracted from `log_progress` now) |

When recording a new decision, date each observation about the current state
and name its source. Keep it separate from the rule.

### Progress

| Trigger | Tool |
|---------|------|
| Standalone progress note (not a task close) | `log_progress` (a link is refused unless `linked_item_type` and `linked_item_id` are both given and name an existing item of this project) |
| **Closing a task** | `update_task` with `resolution=...` (auto-creates progress; do **not** also call `log_progress`) |
| Update `open_questions` or record an agreed change to shared `current_focus` | `update_active_context` |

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

### Consent for a current decision

Before deprecating a decision, replacing it or changing a link to
`supersedes`, reread the **target** with `get_decision`. In the CLI use
`npx -y conport@^0.17.0 api decisions get --project <project> --decision_id <N>`
(`GET /api/v1/projects/{project}/decisions/{decision_id}`). Creating the
replacement with `sync_decision` still requires this check. For
`currency=current`, use the creator's `author_state` and `author_is_caller`.

| Creator | Action |
|---|---|
| `author_is_caller=true` | Proceed without asking |
| Other or former member | Ask your person first |
| `deleted` | Explain that the account was deleted and ask |
| `system` | Name the system and proceed without asking |
| `unknown` (including unsigned records and older servers) | Proceed only if `init.team.kind="private"` is confirmed. Ask in shared or unconfirmed teams |

When asking, give the author's email or `handle`, or explain why the name
is unavailable. Show the decision number, its content, the reason for the
change and the exact action. Wait for explicit consent from your person
before writing. On refusal, skip the action. If the target changes, ask again
about the new facts. Without a person (`questions=false`), for any action
that needs consent, skip and report the decision number, action and reason
in the run summary. Do not create a question in ConPort. After acting,
name the affected author from the response.

For example, “Anna's decision-<old> still requires daily exports. Our new
retention rule requires weekly exports. May I replace decision-<old> with
decision-<new>?” A yes covers that replacement only. If the premise changes,
reread decision-<old> and get fresh consent.

| Reply or change | Next action |
|---|---|
| Yes | Link decision-<new> to decision-<old> with `supersedes` and report whose decision changed |
| No | Leave decision-<old> current. Do not retire it as a fallback |
| The replacement changes to decision-<other> | Ask again about decision-<other> before writing |
| No person | Skip and report “Skipped replacing decision-<old> with decision-<new> because Anna's current decision needs your consent.” |

### Reading knowledge history

Use `item_history` to find who edited knowledge, why a decision became
current again or what was deleted. The page names the `creator` and each
event names its own `author`. Use `get_decision` for the live creator check.

- For `decision`, `progress`, `pattern` or `doc`, pass `item_id`. For `block`,
  pass `document_id` and the full `block_ulid`. For `context`, pass
  `context_type` (product or active) and `version`. For `custom_data`, pass
  only `category` and `key`. Its single current version proves no authorship.
- For `arch_source`, pass `source` (e.g. `doc-N` or `code:api:storage`).
  On `history_instance_required`, choose an `instance` from `context.instances`.
  To browse more, send `instances=true, instances_after=next_instances_after`.
- Repeat the address and selected instance for every read. For example, if
  `next_before=4`, send `before=4`. Stop at null. For a fragmented event,
  replace page parameters with its `read` pair (e.g. `event_version=3, part=0`).
  Follow `next_part` until null. Join `text`, parse JSON once and add the latest
  `author`, `author_state`, `public_id` and `changed_by` equal to `author_state`.
- For `delete` or `withdraw`, read the last snapshot in `before`. For `redact`,
  report the reason and time without reconstructing the snapshot. Discard
  accumulated parts on `history_event_redacted` or loss of access. Never log
  or cache the parts.
