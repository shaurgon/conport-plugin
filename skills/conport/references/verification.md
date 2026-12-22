# Checking the result of a write

Check each field you supplied. If a slim reply omits a field you need,
read the saved item with the matching tool before repeating a write.
Follow any action in a refusal first.

## POST-WRITE VERIFICATION

Some MCP clients silently drop an optional parameter when the surrounding
tool-call XML is malformed — the dropped value folds into the previous string
field and the call returns 200 OK with a truncated payload. A real incident lost
a `sync_decision`'s `tags` array (they ended up inside `rationale`); the decision
landed untagged and broke graph navigation.

The server now **rejects** any write whose string field contains literal
tool-call fragments (`<parameter …>`, `<invoke …>`, `</invoke>`,
`<function_calls>`, `antml:*`) with a structured `mcp_payload_contaminated`
error — the bad write does not land; re-issue with the field cleaned. That guard
catches the worst class; the echo check below still catches the subtler cases.

After **every** create/update call that took optional fields, verify the response
echo against intent:

| You passed | Check on the response |
|---|---|
| `tags=[...]` | Response `tags` is non-empty and matches intent (count + values) |
| `description=...` | `description` length ≈ what you sent (not visibly truncated) |
| `priority=N` | `priority` equals `N` |
| `parent_task_id`, links | Field is present and equal to intent |
| `kind='epic'` / `kind='task'` | Response `kind` matches the promote/demote you asked for |
| `kind` / `verdict` on a journal entry | Response `kind` and `verdict` match intent; `round` is the task's current round |
| `milestone_id=N` / `milestone_id=0` on a task | Response `milestone_id` is `N` (or `null` after a detach) |
| `sequence` / `is_release` on a milestone | Response `sequence` / `is_release` match intent — milestone writes echo `sequence`, `is_release`, `status` (not `title`), so those are the verification channel |

**On mismatch.** Re-issue the call with the field re-stated (often one retry
fixes the XML glitch). If a second attempt still loses it, flag the mismatch to
the user verbatim ("graph integrity: tags lost on decision N, please re-run")
rather than silently moving on — the damage is mute graph drift, easy to miss.

Applies to: `sync_decision`, `add_task`, `update_task`, `add_task_journal_entry`, `add_milestone`,
`update_milestone`, `log_progress`,
`log_pattern`, `add_document`, `update_document`, `update_active_context`,
`update_product_context`, block ops (`update_block`, `insert_block`,
`delete_block`).

---

## Task and epic details

| You passed | Check on the response |
|---|---|
| `kind='task'`/`'bug'`/`'epic'` | `kind` matches the requested kind change, promotion or demotion |

An epic's `epic_progress` carries `plan_tasks`, `ordinary_added`, `bugs` and
`growth_ceiling` alongside its child rollup. `growth_ceiling: null` means no
ceiling; read the server fields rather than counting locally. The summary with
a ceiling says "ordinary after plan N of C, bugs B". On `epic_growth_ceiling`,
execute `suggestions` in order; `ask_user_milestone` is present whenever the
target tails epic has no milestone, whether found or created.

For the child count and the ready-to-close message, see [OUTPUT FORMAT](./output.md#output-format).
