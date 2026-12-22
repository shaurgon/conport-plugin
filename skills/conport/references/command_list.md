# ConPort MCP Tools Reference

> Full reference for ConPort v7.0+ MCP tools

## Call format

Choose the tool by name on the connected `conport` server. Replace the
example prefix with the prefix your client shows. The **Claude Code CLI**
row assumes a separate server named `conport`.

| Environment | Prefix |
|-------------|--------|
| **Claude Code plugin** | `mcp__plugin_conport_conport__` |
| **Claude Code CLI** | `mcp__conport__` |
| **Codex** | `mcp__conport__` |
| **Cursor** | `mcp__conport__` |
| **Claude.ai Chat** | `mcp__claude_ai_conport__` |
| **CLI without MCP** | No prefix or `init`. Read `conport api arch onboarding --project <project>` first. Without a global install, run `npx -y conport@^0.17.0 api arch onboarding --project <project>`. |

The tool examples use `mcp__conport__` for the separate server.

```
mcp__conport__<tool_name>({
  param1: value1,
  param2: value2
})
```

> **Identifiers:** most items are addressed by their **per-project sequential
> ID** (`task_id`, `decision_id`, `document_id`, `pattern_id`,
> `progress_id`). A project is addressed by `project`: its **handle** — `pr`
> and 8 characters, e.g. `prk7m2qx9d`, fixed for the project's life — or its
> name (`<project>`, `pers/<project>`, `<team id>/<project>`). `init`,
> `list_projects` and the projects page of the dashboard show the handle. A
> string of digits addresses no project.

> **Failure answers:** a section's **Refusals** are returned by a call that
> itself succeeds — a dict with an `error` code, and whatever the section
> names next to it. Its **Errors** fail the call: there is no result to read,
> only the error message.

---

## Tool groups

Find the tool in [Quick Reference](#quick-reference), then open the reference
for its category and read the section named after the tool before calling it.
For `context_history`, use Context. For the CLI command `conport history`,
use Documents.

| Categories | Reference |
|---|---|
| Session, Project roots, Context, Decisions, Progress | [Sessions and project records](tools-session.md) |
| Tasks, Milestones | [Tasks and milestones](tools-tasks.md) |
| Documents | [Documents and Git history](tools-documents.md) |
| Project model | [Project model](tools-model.md) |
| Patterns, Search, Linking, History, Context assembly, Gaps, Routine cycle, Guardrails | [Knowledge and routines](tools-knowledge.md) |

For [init](tools-session.md#init), distinguish personal `current_focus`
from `project_focus`. Use [update_active_context](tools-session.md#update_active_context)
for manual changes to shared focus. `model_lead` is informational. For `arch`,
check [arch_status](tools-model.md#arch_status) and reserve a revision with
[arch_debt](tools-model.md#arch_debt). A personal vacancy goes through
[answer_question](tools-knowledge.md#answer_question). For an explicit
role request see [arch_model_lead](tools-model.md#arch_model_lead).
Check `roadmap.current.close_action` for a ready ordinary milestone
in `init` or [get_agenda](tools-knowledge.md#get_agenda)
before [update_milestone](tools-tasks.md#update_milestone) with `as_model_lead=true`.

## Quick Reference

| Category | Tools |
|----------|-------|
| Session | `init`, `create_project`, `list_projects` |
| Project roots | `project_roots`, `add_project_root`, `rename_project_root`, `rebind_project_root`, `remove_project_root` |
| Context | `update_product_context`, `update_active_context`, `context_history` |
| Tasks | `add_task`, `update_task`, `list_tasks`, `get_task`, `add_task_dep`, `delete_task`, `add_linked_task`, `list_team_members`, `add_task_journal_entry`, `list_task_journal`, `get_task_journal_entry` |
| Milestones | `add_milestone`, `update_milestone`, `list_milestones` |
| Documents | `add_document`, `update_document`, `list_documents`, `get_document`, `delete_document`, `get_block_backlinks`, `get_semantically_related_blocks`, `list_blocks`, `get_block`, `update_block`, `insert_block`, `delete_block` |
| Decisions | `sync_decision`, `list_decisions`, `get_decision`, `update_decision`, `deprecate_decision`, `reactivate_decision`, `delete_decision` |
| Progress | `log_progress`, `update_progress`, `list_progress`, `delete_progress` |
| Patterns | `log_pattern`, `update_pattern`, `list_patterns` |
| Search | `search` |
| Linking | `link_items`, `get_linked`, `link_project`, `get_project_links`, `unlink_project` |
| History | `recent_activity`, `item_history`, `context_history` |
| Context assembly | `assemble_context`, `list_context_recipes`, `audit_doc_l1_coverage` |
| Project model | `arch_submit`, `arch_withdraw`, `arch_source`, `arch_sources`, `arch_names`, `arch_get`, `arch_entity`, `arch_lookup`, `arch_status`, `arch_scenarios`, `arch_scenario`, `arch_model_lead`, `arch_debt`, `arch_backfill`, `project_onboarding` |
| Gaps | `gap_list`, `gap_stats`, `answer_question` |
| Routine cycle | `get_agenda`, `get_routine_config`, `set_routine_config`, `routine_run_start`, `routine_run_finish`, `list_routine_runs`, `get_estimation_stats` |
| Guardrails | `add_convention`, `add_error_solution`, `list_conventions`, `list_error_solutions` |

Choose the tool by name. See [Call format](#call-format) for example prefixes.

---

*Version: ConPort MCP v7.0*
*API: ConPort REST API v2.2*
