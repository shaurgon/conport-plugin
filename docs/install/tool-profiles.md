# Tool profiles

A **tool profile** is the part of the tool list a connection asks the ConPort
MCP server for. The server has dozens of tools; an agent that needs a handful of
them can name a profile and have only those listed, so the rest never enter the
model's context.

A profile changes the list and nothing else:

- **No profile means the full list.** A connection that names none sees every
  tool, exactly as before profiles existed.
- **A tool outside the profile still works.** A profile is about the size of
  the list, not about rights: any tool can be called by name whatever the
  profile says. What you may reach is decided by team membership alone.

## Naming a profile

A profile is a comma-separated list of groups. Name it in either place:

| Where | Example |
|---|---|
| Parameter of the MCP address | `https://api.conport.app/mcp?profile=core` |
| Request header | `X-Conport-Profile: core,gaps,arch` |

When both are sent, the header wins. `full`, an empty value and no value at all
mean the full list. A header or a parameter sent several times names all its
groups together: `?profile=core&profile=gaps` is `core,gaps`.

A name that is no group is refused: every request of such a connection is
answered with HTTP 400 and the list of valid groups, so the client does not
connect at all. Reconnect with a profile made of those names only. The former
groups `diagrams`, `graphrag` and `semantic` — of the diagrams tool, the entity
graph and the semantic pass — are no groups any more and are refused the same
way, with HTTP 400 and `unknown_tool_group`: remove them from the profile and
reconnect.

## Groups

`core` is the set every session needs. Every other group is one area of the
server; each tool belongs to exactly one area, and the tools of `core` stay in
their areas too — `core,tasks` lists the six task tools of `core` plus the
rest of `tasks`.

| Group | Tools | What it holds |
|---|---|---|
| `core` | 23 | The entry points, the answer to the questions of `init`, search, create / get / list / update of tasks, decisions, progress and documents, the journal entry of a task, the members of the project's team, and the update of the active context |
| `session` | 1 | `init` |
| `projects` | 7 | Listing and creating projects, and the roots of a project |
| `tasks` | 11 | Tasks, their dependencies, deleting, tasks in a linked project, the members of the project's team, the task journal |
| `milestones` | 3 | Roadmap milestones |
| `agenda` | 1 | The single-call briefing of a routine run |
| `documents` | 12 | Documents and block-level editing |
| `arch` | 15 | Project model, views, portions, entities, scenarios, lookups by anchor, lead, debt leases, backfill and onboarding |
| `decisions` | 7 | Decisions, their retirement and deletion |
| `progress` | 4 | The progress log |
| `patterns` | 3 | Patterns |
| `context` | 2 | Product and active context |
| `search` | 1 | `search` |
| `links` | 5 | Links between items and between projects |
| `history` | 3 | Recent activity and item history |
| `guardrails` | 4 | Conventions and error solutions |
| `gaps` | 3 | Knowledge-base gaps and the answer to the questions about them |
| `recipes` | 3 | Context assembly and the coverage audit of a document |
| `routine` | 6 | Periodic cycles: policy, runs, estimation statistics |

## The tools of each group

To get a tool listed, find it here and add its group to the profile. A tool of
`core` is in the row of its area as well: either group lists it.

| Group | Tools |
|---|---|
| `core` | `init`, `answer_question`, `create_project`, `list_projects`, `search`, `add_task`, `get_task`, `list_tasks`, `update_task`, `list_team_members`, `add_task_journal_entry`, `sync_decision`, `get_decision`, `list_decisions`, `update_decision`, `log_progress`, `list_progress`, `update_progress`, `add_document`, `get_document`, `list_documents`, `update_document`, `update_active_context` |
| `session` | `init` |
| `projects` | `list_projects`, `create_project`, `project_roots`, `add_project_root`, `rename_project_root`, `rebind_project_root`, `remove_project_root` |
| `tasks` | `add_task`, `update_task`, `list_tasks`, `get_task`, `delete_task`, `add_task_dep`, `add_linked_task`, `list_team_members`, `add_task_journal_entry`, `list_task_journal`, `get_task_journal_entry` |
| `milestones` | `add_milestone`, `update_milestone`, `list_milestones` |
| `agenda` | `get_agenda` |
| `documents` | `add_document`, `update_document`, `list_documents`, `get_block_backlinks`, `get_semantically_related_blocks`, `get_document`, `delete_document`, `list_blocks`, `get_block`, `update_block`, `insert_block`, `delete_block` |
| `arch` | `arch_submit`, `arch_withdraw`, `arch_source`, `arch_sources`, `arch_names`, `arch_get`, `arch_entity`, `arch_lookup`, `arch_status`, `arch_scenarios`, `arch_scenario`, `arch_backfill`, `arch_model_lead`, `arch_debt`, `project_onboarding` |
| `decisions` | `sync_decision`, `update_decision`, `deprecate_decision`, `reactivate_decision`, `list_decisions`, `get_decision`, `delete_decision` |
| `progress` | `log_progress`, `update_progress`, `list_progress`, `delete_progress` |
| `patterns` | `log_pattern`, `update_pattern`, `list_patterns` |
| `context` | `update_product_context`, `update_active_context` |
| `search` | `search` |
| `links` | `link_items`, `get_linked`, `link_project`, `get_project_links`, `unlink_project` |
| `history` | `recent_activity`, `item_history`, `context_history` |
| `guardrails` | `add_convention`, `add_error_solution`, `list_conventions`, `list_error_solutions` |
| `gaps` | `gap_list`, `gap_stats`, `answer_question` |
| `recipes` | `assemble_context`, `list_context_recipes`, `audit_doc_l1_coverage` |
| `routine` | `get_routine_config`, `set_routine_config`, `routine_run_start`, `routine_run_finish`, `list_routine_runs`, `get_estimation_stats` |

## What each part of the plugin needs

The skills and the hooks of the plugin name tools by name. A connection
narrowed below the groups of those tools does not list them, so connect with
the profile of what you run:

| What you run | Profile |
|---|---|
| Skill `conport` | `full` |
| Skill `conport-routine` | `core,tasks,milestones,agenda,routine` |
| Skill `conport-roadmap` | `tasks,milestones,agenda` |
| Skill `superpowers-conport` | `core,projects,tasks,milestones,links` |
| Hooks | `core,tasks,milestones` |

Each profile is the fewest groups that list every tool the files of that part
name — the tools the part names itself, not the ones a session ends up
calling. The `conport` skill is the reference of every tool, which is why its
row says `full`; loading the skill does not require `full`. The hooks call no
tool themselves: their profile lists the tools they tell the agent to call and
the tool calls they watch for. To run several parts on one connection, name the
groups of all of them together —
`core,projects,tasks,milestones,links` for the `superpowers-conport` skill with the hooks.

## Example: Claude Code

The connection the plugin installs lists every tool, and it has no setting for
a profile. A narrowed connection **replaces** it: the session must end up with
exactly one `conport` connection loaded — the narrowed one. While the plugin's
connection is loaded as well, both tool lists are in the context: more tools,
not fewer.

The narrowed connection, as an entry of the `.mcp.json` of the repository:

```json
{
  "mcpServers": {
    "conport": {
      "type": "http",
      "url": "https://api.conport.app/mcp?profile=core",
      "headers": {
        "Authorization": "Bearer <your cport_live_... key>"
      }
    }
  }
}
```

The key travels in the `Authorization` header, as on the plugin's connection.
Do not commit a key: how to keep it out of the file, and how to switch a
connection off, is described in the Claude Code documentation on MCP
connections — https://docs.claude.com/en/docs/claude-code/mcp. Named
`conport`, the connection gives its tools the `mcp__conport__` prefix the
skill calls them by.

To widen the list later, add groups to the address
(`?profile=core,gaps,arch`). The server lets a client keep its tool list for
up to 10 minutes: a new tool, or a profile widened on the same key, shows
within 10 minutes; reconnect (`/mcp reconnect conport`) after that if it does
not.

## What the agent is told

Under a narrowed profile the `init` response carries `tool_profile`:

| Field | Meaning |
|---|---|
| `active` | The groups this connection lists |
| `available` | The groups that have a tool this connection does not list |
| `hint` | The one thing the agent does when it needs a tool that is not listed: tell you which group to add to the profile. It names the groups of `available` and the address of this page |

A group whose tools are all listed already is not in `available`: under `core`
that is `session`, `projects` and `search`. When the connection lists every
tool — no profile, `full`, or groups that hold every tool between them — the
field is absent.
