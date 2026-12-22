# Save everything important to ConPort

## Prompt

> Save what matters from this session to ConPort.

## What happens

The `conport` skill reviews the session so far and writes durable records,
picking the right tool for each piece:

- **Architectural decisions with rationale** → `mcp__conport__sync_decision`
  (summary + rationale + tags). One decision per distinct trade-off, not
  one per commit.
- **Progress / what-was-done** → `mcp__conport__log_progress` (title +
  description, optionally `linked_item_type + linked_item_id` to tie it
  to a task or decision — both together, naming an item that exists in
  this project, or the call is refused).
- **Reusable pattern learned** → `mcp__conport__log_pattern` (name +
  description + tags).
- **Shared direction and open questions** → `mcp__conport__update_active_context`
  with `open_questions` or, only for an agreed change of direction, a manual
  `current_focus`. This also applies at release. Taking a task IN_PROGRESS
  affects your personal focus at the next `init`. Never copy either
  `active_context.current_focus` or `active_context.project_focus` back.

It deliberately does **not** write:
- Code diffs (those live in git).
- Minute-by-minute timeline — `log_progress` records finished steps, not a log
  of the session.
- Secrets, keys, or any credential material.

## Checkpoint cadence

The `UserPromptSubmit` hook fires a soft nudge every 5 prompts without a
save (`"ConPort: N changes without save. Use sync_decision / log_progress."`).
Treat it as "flush, then continue" — short entries are better than none.

## Variants

- "Save this decision" → single `sync_decision` call for the current topic.
- "Log what I just did" → single `log_progress` call, no decision.
- "Update active_context focus to X" → `update_active_context` only.
