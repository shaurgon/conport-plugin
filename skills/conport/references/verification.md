# Checking the result of a write

Check each field you supplied. If a slim reply omits a field you need,
read the saved item with the matching tool before repeating a write.
Follow any action in a refusal first.

## POST-WRITE VERIFICATION

**Documents, blocks and section removal.** Never automatically resend a
write. Read the slim result before another step.

- `warning.code=expected_hash_missing` means the write succeeded without
  protection during rollout. Report the lost condition, stop the series
  and verify the stored text. Suspend writes until `expected_hash` reaches
  the server reliably.
- Creation and body writes return `document_hash`. Verify `id` and `tags`
  on document writes and `ulid` on block writes. Follow any `model_portion`
  action. For a known sequence on one document, use the previous success's
  hash as the next `expected_hash` while you know the resulting text and
  targets. Each write commits separately.
- If an echo is incomplete or serialization is uncertain, read
  `get_document(project, document_id, raw=true)` and compare the text to
  intent and `document_hash` to the successful result. If hashes match,
  prepare only what is missing on that result hash. If they differ, rebuild
  the edit from the new copy. Never attach a fresh hash to an old payload.
- After a timeout, transport failure, 5xx or missing result hash, stop and
  reread raw before continuing. If the goal is already met, do not repeat
  the write or assume who made it. Otherwise prepare only the remaining
  change from that read. For deletion check whether the target still exists
  and confirm intent anew. After a confirmed refusal follow its single action.

| Refusal | Action |
|---|---|
| `document_changed` (409) | Rebuild the edit on a fresh reading of the document. |
| `invalid_expected_hash` (422) | Copy the original `document_hash` unchanged into `expected_hash`. |
| `rendered_document_content` (422) | Reread with `raw=true`. |
| `expected_hash_required` (422) | Follow the server's instruction for your client, either upgrade it or supply the source hash. |

**Other writes.**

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

**On mismatch.** Read back the saved item, report the discrepancy and
correct only the missing fields. Check for an existing entry before appending.

Applies to: `sync_decision`, `add_task`, `update_task`, `add_task_journal_entry`, `add_milestone`,
`update_milestone`, `log_progress`,
`log_pattern`, `update_active_context`, `update_product_context`.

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
