# ConPort MCP Tools Reference

> Full reference for ConPort v7.0+ MCP tools

## Call format

The prefix depends on the environment:

| Environment | Prefix |
|-------------|--------|
| **Claude Code CLI** | `mcp__conport__` |
| **Claude.ai Chat** | `mcp__claude_ai_conport__` |

**All examples below use the short prefix `mcp__conport__`.**
In Claude.ai Chat, replace it with `mcp__claude_ai_conport__`.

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

## Session

### init

Load a project. Project name is required. `init` only finds a project and
never creates one — a missing project is made with `create_project`, on the
user's word only.

```
mcp__conport__init({
  name: "my-project"
})
```

A project of a shared team is addressed by its team id, and any project by its
handle:

```
mcp__conport__init({
  name: "k7m2qx9d/my-project"
})

mcp__conport__init({
  name: "prk7m2qx9d"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| name | string | yes | The project's handle, or its name: "<project>" for your Private Team, "<team id>/<project>" for a shared team. The project part is at most 255 characters. |
| description | string | no | Deprecated, ignored: init no longer creates projects. |
| skill_id | string | no | Skill the client runs (`conport`, `conport-agent`) — only used to detect an available skill update |
| skill_version | string | no | Semver of the installed SKILL.md content (independent of the plugin release tag) |
| client_type | string | no | Calling environment: `claude-code` \| `claude-ai` \| `cursor` \| `openclaw` \| `mcporter` \| `paperclip`. Picks the install-guide URL of an update notice |
| questions | boolean | no | `true` (default) when a person is at the session: up to three questions are returned and marked as asked. Pass `false` for a run with no person — a subagent, a routine cycle: no question is returned or marked, and `instructions` carries no warning that filling the project model is required (the key `arch.backfill.required` stays) |
| root | string | no | The root of the session — the repository you work in, by its name, from `root` of `.conport.json`. Omit it in a project without roots; a project of one root takes its root without it |

**Returns:** `project` (the project's handle — pass it as `project` to every
other tool), `name` (the short name), `canonical_name`
(`<team id>/<project>`; `pers/<project>` in your Private Team), `team`
(`handle`, `name`, `kind` — `handle` is `pers` for your Private Team),
`recent_decisions`, `recent_patterns`,
`summary` opens with `Project <name> (<handle>) loaded`;
`backlog` (`total_todo`, `total_in_progress`, `total_review`, `top` — up to 5
items with `effective_priority` and `subtask_count`; built over TODO,
IN_PROGRESS and REVIEW, with effective priority <= 2 across milestones first,
then the current milestone, then the rest; within each group, effective
priority then most recently updated; an open Bug goes first among the children
of its epic and lifts neither itself nor its epic here), `stats` (`tasks_todo`, `tasks_in_progress`,
`tasks_review` among them), `active_context`
(`current_focus`, `open_questions`), `recent_progress` (last 5 `log_progress`
entries), `instructions` and `summary`.
Conditional sections: `questions` (with `questions=true`, up to three — see
below), `reconciliation` when stale IN_PROGRESS tasks are
detected, `routine_suggestion` for a routine-ripe project with no policy yet,
`skill_update_available` when the caller passed skill metadata and a newer
version exists, and `roadmap` (current milestone with its epics + `next`) /
`epic_tails` (epics near closing, each with a prescribed `suggested_action` —
`Review task-N` for a child in REVIEW, `review task-N` after a `Finish …`
step; in a shared team each open child carries its `assignee`, and a child
another person leads is named "task-N is led by …", never a step) only when
the project has them;
`review_tasks` (`id`, `title`, `priority` of the tasks waiting in REVIEW, most
recently updated first, snoozed ones left out) only when some task waits — and
then `instructions` carries "Review: N task(s) await a reviewer — have them
reviewed before taking new work"; `arch` (the debts of the project model:
`total` and up to five `debts`, each `kind`, `subject`, `detail` and the one
`action` — see *Project model*) only when the model owes work — and then
`instructions` carries "Model debts: N — take the action of each debt in
`arch`; `arch_status` lists them all"; `arch.backfill.required` is true when
the project has documents or decisions but no model — except a project whose
backfill is `completed` with no portion; one portion makes the model required
again: search runs without it, filling it is required, and a session with a person gets a line in
`instructions` that opens with `Model required:` — except while the backfill
runs, which one session leads; `backlog.top` rows carry `milestone_id` and the
current milestone's rows float up.
Top-5 excludes subtasks of active epics so
you see roots + orphans; `effective_priority` rolls up the most-important
priority across direct children (priority is industry-standard 1-5 where
1=critical and 5=idle, so "most important" = the smallest number).

**In a project with roots** (repositories, see `project_roots`) the answer
carries `roots` (every root of the project: `id`, its number inside the
project, and `name`) and `root` (the root of the session: the one named, or
the only root when none was named). With a named root its debts come first in
`arch.debts` and `backlog.top` keeps the tasks of that root and the tasks
without a root. A project of several roots called without `root` is loaded
with no `root`, and `instructions` carries
"The project has roots …: set root in .conport.json". A project without roots
carries neither key.

**In a shared team** the answer is shaped by the tasks' assignees ("your own":
the assignee is the caller; "free": no assignee; "another's": anyone else):
`me` (`handle`, `email`, `former_member`, `role` of the caller; absent for a
service context); `backlog.mine` (the caller's open tasks whatever their epic,
IN_PROGRESS and REVIEW first, then TODO and BLOCKED, up to 10 — take work from
it before `backlog.top`); `backlog.total_others` (the number of open tasks of
others); `in_progress_by_others` (`id`, `title`, `assignee` of the tasks others
lead in IN_PROGRESS, the newest first, up to 10, only when there are some — for
information, never to reconcile). `backlog.top` leaves out the roots others lead and the children of
an epic another person leads; `reconciliation.stale_tasks`, `review_tasks` and
`epic_tails` hold only the caller's own and free tasks; `total_todo`,
`total_in_progress` and `total_review` stay project-wide. A Private Team answer
carries none of these keys and filters nothing.

**`questions`.** Knowledge-base gaps are resolved by the server's daily pass; a gap only a person can decide becomes a question.
Each one carries `id`, `gap_type`, `text` (English, with the names filled in),
`options` (2–3, each `key`, `label` and `effect` — what the server does on that
answer) and `default` (the `key` taken when nobody answers). Ask the user each
one, in their language, before the work starts, and pass the choice to
`answer_question`; a question left unanswered gets no call. A question handed
out twice without an answer is settled by its default.

**Refusals** (a dict with `error`):

- `name_required` — `name` is empty; the project is never guessed.
- `project_not_found` (with `canonical_name` and `message`) — no such project
  in the team the name addresses. Nothing is created. Ask the user whether to
  create it; call `create_project` only on their word, then call `init` again.
- `project_name_in_other_team` (with `candidates` and `message`) — a short
  name that is not in your Private Team but is the name of a project in your
  shared teams. Each candidate carries `canonical_name` (`<team id>/<project>`)
  and `team_name`. Ask the user which of them they mean and to set its
  `canonical_name` as `project_name` of `.conport.json`; do not retry `init` with
  another name yourself.
- `root_not_found` (with `message`, whose one action adds the root) — `root`
  is not a root of the project. Nothing is loaded. Tell the user; add the root
  (`npx -y conport@^0.17.0 root add <root>` in its repository) only on their
  word, then call `init` again.

A string of digits addresses no project: it is answered `project_not_found`,
exactly like a project that does not exist.

**Errors:** `invalid_project_name` — the name has more than
one `/`, an empty part, a project part made of digits only after a team prefix
(`pers/11`), a project part longer than 255 characters, or a prefix
that is neither `pers` nor a team id; `team_not_found` — the prefix names no
team you are a member of; `team_context_conflict` — the connection's address
pins one of your teams and the prefix names another.

### create_project

Create a project. Call it only when the user asks for a new project — never on
your own after `project_not_found`.

```
mcp__conport__create_project({
  name: "k7m2qx9d/my-project",
  description: "Optional description"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| name | string | yes | Project name: "<project>" for your Private Team, "<team id>/<project>" for a shared team. The project part is at most 255 characters. |
| description | string | no | Project description |

**Returns:** `handle` (the new project's handle), `name` (the short name),
`canonical_name` and `team` (`handle`, `name`, `kind`). Call `init` with the
same name or the handle afterwards.

**Refusals** (a dict with `error`):

- `project_name_taken` (with `canonical_name`) — the team already has a
  project of this name.
- `project_limit_reached` (with `plan`, `limit`, `current`) — the team's plan
  allows no more projects.

**Errors:** `invalid_project_name`, `team_not_found` and `team_context_conflict`,
as for `init`; a name of digits only, or one shaped like a handle, is an
`invalid_project_name` here.

### list_projects

List the projects of your teams — use it to discover project handles before
calling project-scoped tools.

```
mcp__conport__list_projects({
  limit: 100
})

mcp__conport__list_projects({
  team: "k7m2qx9d"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| limit | integer | no | Max projects (default: 100, clamped to 1..500) |
| offset | integer | no | Pagination offset (default: 0) |
| team | string | no | Team to list — `"pers"` or a shared team's ID. Omitted: every active team you are a member of |

**Returns:** `projects` (`handle`, `name`, `canonical_name`, `team`,
`description`, `created_at`, `updated_at`) and `total`. `canonical_name` is
`<team>/<name>` and `team` is the project's team — `pers` for your Private
Team, otherwise the shared team's ID.

Without `team` the list spans all your active teams — your Private Team
first, then the shared teams from the oldest, the projects of a team ordered
by name — and
`limit` / `offset` page over that merged list. A team that is being deleted
is left out. With `team` it is that one team, and the reply names it in a
top-level `team`.

**Errors:** `team_not_found` when `team` is not a team of yours.

### project_roots

List the roots of a project: the git repositories it is made of, in the order
they were added. A project has no roots (the code of one repository,
unnamed), one root (a call without a root takes it) or several (a code call
names its root).

```
mcp__conport__project_roots({
  project: "my-project"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `project` (the project's handle) and `roots` (`id` — the
root's number inside the project, `name`, `created_at`).

### add_project_root

Add a root to a project. A second root makes the project one of several
roots, where every code call names its root. The first root of a project with
code names that code — every code source, anchor check and path and symbol
anchor takes it — and is added only with `adopt`. From a repository, prefer
`conport root add <name>`: it sends the repository's fingerprint.

```
mcp__conport__add_project_root({
  project: "my-project",
  name: "api",
  adopt: true
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | The root's name: lowercase Latin letters, digits and hyphens, starting with a letter or a digit, up to 32 characters, not `none` |
| fingerprint | string | no | The fingerprint of the root's repository: its smallest root commit (`git rev-list --max-parents=0 HEAD`), 1 to 64 characters. Omitted: the first call with the root binds it |
| no_fingerprint | boolean | no | Add the root bound to no repository and never checked against one (default false) |
| adopt | boolean | no | The first root of a project with code: give it that code (default false) |

**Returns:** `id`, `name`, `created_at` and `adopted` (`labels`,
`anchors`: what the root named).

**Refusals** (`error`, `message`, `context`; nothing was written):
`invalid_root_name`, `invalid_fingerprint` (a `fingerprint` empty or longer
than 64 characters), `root_exists`, `root_repo_mismatch` (the repository is
another root already) and `root_adopt_required` (`context`: the `labels`
and the number of `anchors` the root would name — repeat with `adopt`).

### rename_project_root

Rename a root. Its code sources, checks, anchors and tasks keep it; their
`code:<root>:<label>` addresses take the new name. `root` in
`.conport.json` of the root's repository is changed by the person: tell them
the new name.

```
mcp__conport__rename_project_root({
  project: "my-project",
  name: "api",
  new_name: "backend"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | The root's name now |
| new_name | string | yes | Its new name, in the form of a root name |

**Returns:** `id`, `name` and `created_at` of the renamed root.

**Refusals** (`error`, `message`, `context`): `root_not_found`,
`root_exists` and `invalid_root_name`.

### rebind_project_root

Bind a root to the fingerprint of another repository, or unbind it: the fix
of a wrong first binding. The root takes the fingerprint and is checked
against it, a root added with `no_fingerprint` too. `fingerprint` is
required: `null` unbinds the root, and the next call with the root from a full
clone of its repository binds that repository. Its code sources, checks, anchors and tasks
keep it: only the binding changes. From the repository, prefer
`conport root rebind <name>` (`--clear` unbinds): it sends the repository's
fingerprint.

```
mcp__conport__rebind_project_root({
  project: "my-project",
  name: "api",
  fingerprint: "9fceb02d0ae598e95dc970b74767f19372d61af8"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | The root's name |
| fingerprint | string or null | yes | The fingerprint of the root's repository: its smallest root commit (`git rev-list --max-parents=0 HEAD`), 1 to 64 characters; `null` unbinds the root. Left out: a validation error |

**Returns:** `id`, `name` and `created_at` of the root. The same fingerprint
again writes nothing and answers the same.

**Refusals** (`error`, `message`, `context`; nothing was written):
`root_not_found`, `invalid_fingerprint` (a `fingerprint` empty or longer
than 64 characters) and `root_repo_mismatch` (another root holds the
fingerprint; `context.root` names it).

### remove_project_root

Remove a root. The only root: the project goes back to no roots — its code
sources, checks, anchors and tasks lose the root. One of several: refused
while a code source, a task or a document portion names it; otherwise its
checks and the anchors stamped with it are deleted with it.

```
mcp__conport__remove_project_root({
  project: "my-project",
  name: "worker"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | The root's name |

**Returns:** `id`, `name` and `created_at` of the removed root.

**Refusals** (`error`, `message`, `context`): `root_not_found` and
`root_in_use` (`context`: the code `sources`, `tasks` and document
portions `doc_sources` to release first).

---

## Context

### update_product_context

Update a single product context field (vision, goals, architecture, etc.)

```
mcp__conport__update_product_context({
  project: <project>,
  field: "vision",
  value: "AI-powered knowledge base"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| field | string | yes | vision \| goals \| features \| architecture \| tech_stack \| constraints |
| value | string/array | yes | New value |

**Returns:** the version it wrote — `context_type` and the new `version`.

### update_active_context

Update a single active context field. `current_focus` is usually managed
automatically — it snaps to the task you move to IN_PROGRESS and clears when
that task leaves IN_PROGRESS (for REVIEW too), so manual writes are rarely needed.
`open_questions` is the free-form human field for pending questions.

```
mcp__conport__update_active_context({
  project: <project>,
  field: "open_questions",
  value: ["How should we handle rate limits?"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| field | string | yes | current_focus \| open_questions |
| value | string/array | yes | New value |

**Returns:** the version it wrote — `context_type` and the new `version`.

### context_history

Context version history

```
mcp__conport__context_history({
  project: <project>,
  context_type: "product",
  limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| context_type | string | yes | "product" or "active" |
| limit | integer | no | Max versions (default: 10) |

**Returns:** `versions` (newest `version` first, each with `context_type`,
`version`, `content`, `created_at`, `updated_at`) and `total`. A version is
named by `context_type` and `version`; it has no number of its own.

---

## Decisions

### sync_decision

Create an architectural decision. Triggers pattern-emergence check in the
background (cluster of similar decisions may auto-generate a pattern).

```
mcp__conport__sync_decision({
  project: <project>,
  summary: "Use PostgreSQL",
  rationale: "ACID compliance",
  tags: ["database", "arch"],
  entities: ["Primary database"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| summary | string | yes | Short summary (max 200 chars) |
| rationale | string/object | no | Rationale (max 2000 chars). JSON string or object. |
| tags | array | no | Tags |
| entities | array | no | Names of entities of the project model the decision is about, at most 50 (read them with `arch_names`). Each name or alias, in any case, links the decision to its entity (`decision` → `entity`, `clarifies`) |

**Returns:** a slim echo — `id`, `tags`, `summary`. May include
`_hint`, `_similar_decisions`, `_hint_message` when a cluster is detected.
With `entities` the answer adds `linked_entities` (`id`, `name`) and
`unknown_entities` — the names the model does not have; an unknown name
refuses nothing. A failed linking keeps the decision and answers
`entities_error` with its code: `decision_not_found` — the decision was
deleted before it was linked and nothing is linked: record it again with
`sync_decision` and the same `entities` if it still holds; any other code —
call `update_decision` with the same `entities`.

**Refusals:** `too_many_entities` (more than 50 names; nothing is written).

### update_decision

Amend an existing decision. Partial — only the fields you pass change.
Refreshes the embedding and re-runs the auto-mention links, so canonical
references in the updated text become graph edges. Read the current body with
`get_decision` first: `tags` is replaced wholesale, not merged.

```
mcp__conport__update_decision({
  project: <project>,
  decision_id: 5,
  summary: "Use PostgreSQL with pgvector",
  tags: ["database", "arch", "search"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| decision_id | integer | yes | Per-project decision ID to update |
| summary | string | no | New summary (max 200 chars) |
| rationale | string/object | no | New rationale. JSON string or object. |
| implementation_details | string | no | New implementation details |
| tags | array | no | New tag list — replaces the existing tags entirely |
| entities | array | no | Names of entities of the project model to link the decision to, at most 50, as in `sync_decision`. Adds links and never removes one |

**Returns:** a slim echo — `id`, `tags`, `summary`. An unknown decision is
rejected as not found. With `entities` the answer adds `linked_entities` and
`unknown_entities`; a failed linking keeps the update and answers
`entities_error` with its code: `decision_not_found` — the decision was
deleted before it was linked and nothing is linked: record it again with
`sync_decision` and the same `entities` if it still holds; any other code —
call `update_decision` again with the same `entities`.

**Refusals:** `too_many_entities` (more than 50 names; nothing is written).

### deprecate_decision

Retire a decision whose premise no longer holds and that has **no**
replacement — sets `currency` to `deprecated`. When there *is* a replacement,
create the new decision instead and connect the two with
`link_items` using `link_type: "supersedes"`; that path annotates the old one
as `superseded` and keeps the trail readable.

```
mcp__conport__deprecate_decision({
  project: <project>,
  decision_id: 5,
  reason: "The external tooling this assumed no longer exists"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| decision_id | integer | yes | Per-project decision ID |
| reason | string | yes | Why it is retired |

**Returns:** a slim echo — `id`, `tags`, `summary` — plus `currency`
(`deprecated`), `deprecated_at` and `deprecation_reason`.

**Refusals:** `not_found` for an unknown decision, `invalid_request` when
`reason` is empty.

### reactivate_decision

Clear the deprecation marker set by `deprecate_decision`. `currency` is
recomputed from scratch — the decision goes back to `current`, or to
`superseded` if another decision now supersedes it.

```
mcp__conport__reactivate_decision({
  project: <project>,
  decision_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| decision_id | integer | yes | Per-project decision ID |

**Returns:** a slim echo — `id`, `tags`, `summary` — plus the recomputed
`currency` and `deprecated_at` (now `null`).

**Refusals:** `not_found` for an unknown decision.

### list_decisions

List architectural decisions

```
mcp__conport__list_decisions({
  project: <project>,
  tags: ["database"],
  limit: 20,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 20) |
| offset | integer | no | Pagination offset (default: 0) |
| tags | array | no | Filter by tags |
| source | string | no | Filter by provenance: `manual` (hand-written) \| `progress_extraction` (extracted from progress entries before that extraction was removed; no new ones appear) |
| only_current | boolean | no | Drop superseded and deprecated decisions, leaving only what still holds (default: false) |

**Returns:** `decisions` (newest first — `id`, `summary`, `rationale`,
`implementation_details`, `tags`, `source`, `extracted_from_progress_id`,
`deprecated_at`, `deprecation_reason`, timestamps, plus the lifecycle
annotation `currency` / `superseded_by` / `superseded_by_patterns` /
`age_days`) and `total`. Decisions absorbed into a pattern are left out;
`only_current` filters after the count, so `total` still reports the
pre-filter number.

**Refusals:** `invalid_source` for a `source` value outside the vocabulary.

### get_decision

Full body of one decision by id. Use it before `update_decision` to read the
current tags — `update_decision` replaces the tag list wholesale.

```
mcp__conport__get_decision({
  project: <project>,
  decision_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| decision_id | integer | yes | Per-project decision ID |

**Returns:** `summary`, `rationale`, `implementation_details`, `tags`,
`source`, timestamps and the lifecycle annotation — `currency`, `age_days`,
`deprecated_at`, `deprecation_reason`, `superseded_by` (the decisions that
replaced it) and `superseded_by_patterns` (the patterns it was absorbed into).
A decision absorbed into a pattern is `superseded`, never `current`. An
unknown decision is an error.

### delete_decision

Delete a decision by per-project ID

```
mcp__conport__delete_decision({
  project: <project>,
  decision_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| decision_id | integer | yes | Per-project decision ID |

**Returns:** `deleted: true` and the `decision_id`.

**Refusals:** `not_found` for an unknown decision.

---

## Progress (Activity Log)

Progress entries are a pure activity log without workflow statuses.
For tasks with statuses, use **Tasks**.

### log_progress

Create an activity log entry. Optionally links to one item of the project
(linked target referenced by its type and its per-project ID).

```
mcp__conport__log_progress({
  project: <project>,
  description: "Started work on auth module",
  title: "Auth update",
  linked_item_type: "task",
  linked_item_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| description | string | yes | Description (max 2000 chars) |
| title | string | no | Title (max 200 chars) |
| parent_id | integer | no | Per-project ID of parent progress entry (threading) |
| linked_item_type | string | no | task \| decision \| pattern \| progress \| doc (or document) \| routine_run — only together with `linked_item_id` |
| linked_item_id | integer | no | Per-project ID of the linked item — only together with `linked_item_type` |

A link is refused unless both parameters are given and name an existing item of this project: name one, or send neither.

**Returns:** a slim echo — the new entry `id`. Canonical references in the text
become graph edges on the write itself.

### update_progress

Update an activity entry

```
mcp__conport__update_progress({
  project: <project>,
  progress_id: 45,
  description: "Updated implementation notes"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| progress_id | integer | yes | Per-project progress entry ID |
| title | string | no | New title |
| description | string | no | New description |

**Returns:** a slim echo — the entry `id`. Changing `description` re-embeds the
entry.

### list_progress

List progress entries

```
mcp__conport__list_progress({
  project: <project>,
  limit: 20,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 50) |
| offset | integer | no | Pagination offset (default: 0) |

**Returns:** `entries` (newest first — `id`, `title`, `description`,
`parent_id`, `linked_item_type`, `linked_item_id`, timestamps) and `total`.

### delete_progress

Delete a progress entry

```
mcp__conport__delete_progress({
  project: <project>,
  progress_id: 8
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| progress_id | integer | yes | Per-project progress entry ID |

**Returns:** `deleted: true` and the `progress_id`.

**Refusals:** `not_found` for an unknown entry.

---

## Tasks

### add_task

Create a task or an epic, with optional hierarchy and priority

```
mcp__conport__add_task({
  project: <project>,
  title: "Implement auth",
  status: "TODO",
  priority: 2,
  estimated_seconds: 5400
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| title | string | yes | Title (max 200 chars) |
| description | string | no | Description (max 2000 chars) |
| status | string | no | TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED (default: TODO). A new task is never created in REVIEW (`review_from_in_progress_only`): a task enters REVIEW from IN_PROGRESS |
| priority | integer | no | 1-5 (1=critical, 5=idle, default: 3) |
| parent_task_id | integer | no | Per-project ID of parent task. The parent must be `kind='epic'` |
| kind | string | no | `task` (default, ordinary leaf), `bug` (defect leaf), or `epic` (root container). Tasks and Bugs attach under epics; an epic can never have a parent |
| estimated_seconds | integer | no | Estimated effort in seconds. Epic rows reject it (`epic_does_not_carry_time_fields`) — an epic's effort is summed from its children |
| routine_eligible | boolean | no | Opt-in marker for the autonomous routine cycle: `true` lets an agent pick the task up on its own (`selection='tagged'`). Orthogonal to priority (default: false) |
| milestone_id | integer | no | Per-project ID of the roadmap milestone this epic belongs to. Only `kind='epic'` rows may carry one (`milestone_on_non_epic`); an unknown milestone is rejected with `milestone_not_found`. `0` means no milestone — exactly the same as omitting it (there is nothing to detach on create) |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the project's team; `"none"` leaves the task free; omit to leave it free too. `null` is refused. A task created with `status: "IN_PROGRESS"` is assigned to that member; with no `assignee` it is taken by you |

**Returns:** a slim echo — `id`, `tags`, `summary` — plus the applied `kind`,
`estimated_seconds` and `milestone_id`, and `assignee`
(`{handle, email, former_member}` or `null`; in a shared team only). Creating a child under an epic also
returns `epic_progress`: `epic_id`, `epic_title`, `open_children`,
`total_children`, `closable` (no open children and the epic still open),
`plan_tasks`, `ordinary_added`, `bugs`, `growth_ceiling`, `plan_started`
(`true` once the epic's plan has started) and `plan_document` (`true` when a
document of type `plan` clarifies the epic). Read the ceiling
from `epic_progress.growth_ceiling`; `null` means no ceiling applies, not zero
or a request to calculate one locally. When a ceiling applies, the server
summary includes `ordinary after plan N of C, bugs B`.

The optional `grew_after_start: true` marks an ordinary task added after an
ordinary sibling in an attachment batch has started (a `started_at` value or
status other than TODO). A batch has another ordinary sibling attached
within ten minutes. A Bug never gets this marker and never consumes the
ordinary ceiling. The summary marks this as tail growth; a root task has no
`epic_progress`.

**Growth refusal:** `epic_growth_ceiling` (HTTP 409 on REST) supplies
`context.tails_epic`, `context.tails_epic_title`, `context.next_milestone` and
ordered `suggestions`. Execute those calls in order; `plan import` prints
them too. They route the refused ordinary work to the release tails epic.
`ask_user_milestone` appears whenever that target epic has no milestone,
whether it was found or created: ask the person and attach it to the chosen
milestone. Do not infer a milestone or count growth locally. The same
refusal can apply when re-parenting, converting a Bug to an ordinary task,
or reopening a cancelled ordinary task through `update_task`.

**Plan import.** Every run of `npx -y conport@^0.21.0 plan import <file>`,
including edits after `plan pull`, checks the selected document in the same
project before writing. Selection order is `--spec doc-N`, the single spec
that clarifies the epic, then `spec_doc_id` in `<file>.conport.json`.
`--epic <id>` alone suffices with one linked spec. Resolve conflicting or
multiple specs first. A missing, invalid, deleted or non-spec sidecar
reference cannot establish a spec. Refusal leaves even the sidecar untouched.
Success links both documents to the epic with `clarifies`, the plan to its
tasks with `clarifies` and description `Task N`, and `plan -derived_from-> spec`.
Retries preserve numbers and fill missing links. After an interrupted import
with just the plan linked, use `--epic <id> --spec doc-N` for the same epic.

**Plan import refusals:** `plan import` refuses before it writes anything:
- `plan_missing_final_review`: a first import of a plan whose last section is not `Final review` — add a last section `### Task N: Final review` and import again.
- `plan_section_needs_task`: a new section without a task marker in an epic whose plan has started — file the task with `add_task` first (the person approves it), then put its marker under the heading.
- `spec_has_epic`: an import with `--spec` and no `--epic` of a spec that already clarifies an open epic — import again with the `--epic <id>` the refusal names.
- `spec_required` — No spec was found for the plan. For an existing epic, link the spec to the epic with `clarifies` and retry. For a new epic, run `npx -y conport@^0.21.0 plan import <file> -p <project> [--team-id <team>] --spec doc-N --milestone <id>` with the original project and team.
- `milestone_required`: an import that would create a new epic without `--milestone` — ask the person which milestone the epic goes to and import again with `--milestone <id>`.

With both missing, `spec_required` comes first. The CLI's retry uses its exact
version and the original arguments, including a supplied milestone. Omit
the team option when absent and the brackets in all cases.

**Historical plans.** These commands report first. Add `--apply` only after
checking the report. An ordinary document upload can store a plan without
starting an epic.

- `npx -y conport@^0.21.0 superpowers migrate` moves anchored plans of closed
  epics and leaves open ones in place. Keep all existing outgoing
  `derived_from` links to verified specs. If none exist, check the design
  anchor at the `**Spec:**` or `**Спека:**` path and the plan's own
  `conport-spec` even if the design file is gone. Resolve conflicts with the
  epic's specs. Only without a valid candidate use the sole distinct spec
  that clarifies the epic. With zero or several, migrate without guessing.
  Both reports flag “план без спеки” by file or number with the known epic
  and reason when no spec link results. Reconcile old specs after plans,
  checking anchors and handling differences by amendment or manual review.
  A spec alone needs no plan.
- `npx -y conport@^0.21.0 superpowers relink` converts `Plan: [[doc-M]]`
  into a plan-to-task `clarifies` even without `Spec:`. Only `· Task K` adds
  `Task K` to a new link. Preserve an existing description. A consistent
  pair adds `plan -derived_from-> spec`. Remove converted lines on apply,
  leave ambiguous ones with reasons in `kept`. In preview and on apply,
  `plansWithoutSpec` lists “план без спеки” once per remaining plan after
  all tasks and existing links are considered. A later pair counts, a link
  to `other` does not. The field is `[]` when all plans have specs.

**Two files for one closed epic.** Merge manually before running
`superpowers migrate` again. Never use `plan import` to merge history.

1. Fold additions into the first file if present. If it already moved to
   `doc-M`, combine its stored body with the additions in the remaining
   file. For one epic without specs, run `npx -y conport@^0.21.0 plan pull doc-M`
   and use only the body above `<!-- conport-pull-tail -->`. With multiple specs go straight
   to `get_document(project=<project>, document_id=M, raw=true)`. Preserve
   every spec link to the epic.
2. Keep the same `conport-epic` or verify a single common parent of all
   `conport-task` markers. Keep existing section numbers. Merge additions
   for a task in its section under one marker. If different tasks occupy
   the same number, stop before `--apply`. Preserve the files and links
   until a person resolves the numbering. Never drop a marker to bypass it.
3. Check every previous task link against the merged markers. Require each
   marker and section number exactly once. Leave just one merged input and
   check the preview for that epic and `updated` on the same document if
   already moved. Only then run `npx -y conport@^0.21.0 superpowers migrate --apply`.
   Successful migration removes the migrated file.

**Refusals:** the hierarchy invariants come back as structured errors:
`parent_not_epic` (with `suggestions` naming the promote / attach call to make
next), `epic_with_parent`, `epic_does_not_carry_time_fields`,
`milestone_on_non_epic`, `milestone_not_found`; `status: "REVIEW"` on create
comes back as `review_from_in_progress_only`. An `assignee` that names no
active member of the project's team comes back as `assignee_not_member` (see
`update_task`).

### update_task

Update a task. Closing it (`status: "DONE"` / `"CANCELLED"`) always carries a
`resolution`.

```
mcp__conport__update_task({
  project: <project>,
  task_id: 5,
  status: "DONE",
  resolution: "Auth shipped behind a feature flag"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| title | string | no | New title |
| description | string | no | New description |
| status | string | no | New status: TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED. On an epic, `DONE` requires every child to be closed first (`epic_not_ready`) and `REVIEW` is refused; `CANCELLED` is allowed in any state. The review cycle gates REVIEW, DONE and the way back to IN_PROGRESS — see *Review cycle* below |
| priority | integer | no | New priority 1-5 (1=critical, 5=idle) |
| parent_task_id | integer | no | Re-parent the task. Positive per-project task id attaches under that parent (must be `kind='epic'`), `0` detaches to root level, omit to leave unchanged. A parent from another project is rejected as not-found, and so is any move that would attach the task under one of its own descendants (cycle) |
| resolution | string | no | Verdict recorded on close — applied only when `status` moves to DONE or CANCELLED, ignored otherwise. Upserted as a `## Resolution` section of the description (the original body is preserved) and logged as a linked progress entry. Required on REVIEW → DONE (`done_needs_resolution`) |
| kind | string | no | Convert `task` ↔ `bug`, promote either leaf kind → `epic` (the leaf must be root — combine with `parent_task_id: 0` to detach and promote in one call), or demote `epic` → `task` / `bug` (the epic must have no children) |
| estimated_seconds | integer | no | Estimated effort in seconds. Epic rows reject it (`epic_does_not_carry_time_fields`) |
| snooze_until | string | no | ISO 8601 timestamp — hide the task from default listings until then (status unchanged, it wakes on its own when the time passes). A timestamp without a timezone is read as UTC. Empty string clears the snooze, omit to leave unchanged |
| routine_eligible | boolean | no | Autonomous-cycle opt-in marker (see `add_task`). Pass `true`/`false` to set, omit to leave unchanged |
| milestone_id | integer | no | Attach this epic to a roadmap milestone. Positive id attaches, `0` detaches, omit to leave unchanged. Epics only (`milestone_on_non_epic`); unknown milestone → `milestone_not_found`; an epic must be detached before it can be demoted to a task (`epic_has_milestone`) |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the project's team; `"none"` removes the assignee; omit to leave it. `null` is refused. Changing the assignee of a task another person leads needs `take_over` |
| take_over | boolean | no | Take a task another person leads — with `assignee`, or with `status: "IN_PROGRESS"` to take it yourself in one call. Pass `true` only on your person's word, never on your own (default: false) |

**Taking a task.** `status: "IN_PROGRESS"` — from any status, or repeated on a
task already in IN_PROGRESS — is a take: a free task gets you as its assignee,
your own passes unchanged, and a task another person leads is refused with
`task_assigned_to_other` unless `take_over` is `true`. Edits that are not a
take (title, description, priority, epic, milestone, BLOCKED, CANCELLED,
closing after `approve`) pass on anyone's task.

**Returns:** a slim echo — `id`, `tags`, `summary`, `resolution_applied` (true
when the close upserted the `## Resolution` section) and, for post-write
verification, the applied `status`, `review_round`, `kind`, `estimated_seconds`,
`routine_eligible`, `snooze_until`, `milestone_id` and, in a shared team,
`assignee` (`{handle, email, former_member}` or `null`). A change of the
assignee ends the `summary` with `— assigned to <handle>` or
`— taken over from <handle>`. Plus the rollups that save
a follow-up read: `parent_epic_ready_to_close` (`id` + `title` of the parent
epic when this close left it with no open children — close it next; `null`
otherwise), `started_at` / `completed_at` (stamped on the first entry into
IN_PROGRESS and on DONE), `claim_expires_at` (the IN_PROGRESS lease — renewed
on every touch while the task is IN_PROGRESS, cleared when it leaves that
status — a task in REVIEW holds no lease and is never returned to TODO by it) and `estimate_drift` (`estimated_seconds`, `actual_seconds`, `ratio`),
present only when a task that carried an estimate actually transitions to DONE.
A write that moves the parent epic's tail — a status change, re-parent or kind
change —
also returns `epic_progress` (same shape as under `add_task`, without
`grew_after_start`); an edit that leaves the tail alone (title, description,
priority, …) carries none. On a detach (`parent_task_id: 0`) the rollup
describes the epic the task **left** — that is the tail that just changed. A
move between epics (A → B) echoes only the **new** parent B, so when you need
A's tail after the move, read it with `list_tasks(parent_task_id=A)`.

**Refusals:** closing an epic (`status: "DONE"`) while any of its children is
still open comes back as a structured `epic_not_ready` with
`context.open_children` (`id`, `title`, `status`) naming exactly what to close
first — a snoozed child counts as open, a snooze hides a task, it does not
close it. `CANCELLED` is never gated: dropping the work is an explicit act.
The hierarchy invariants come back the same way: `parent_not_epic` (with
`suggestions`), `epic_with_parent`, `task_has_parent`, `epic_has_children`,
`milestone_on_non_epic`, `milestone_not_found`, `epic_has_milestone`. The
`epic_growth_ceiling` refusal and its ordered `suggestions` are described
under `add_task`.

The assignee refusals carry `error`, `message` and `context`; nothing is
written:

| Refusal | Raised when | Next call |
|---|---|---|
| `task_assigned_to_other` (409 over REST) | A take, or an assignee change, of a task another person leads, without `take_over`; `context`: `task_id`, `assignee` (`{handle, email, former_member}`) | Pick another task, or ask your person; repeat with `take_over: true` only on their word |
| `assignee_not_member` (422 over REST) | `assignee` names no active member of the project's team — an unknown handle, a user of another team and a former member answer alike; `context.assignee` is the value as sent | `list_team_members`, then name one of its members |

**Review cycle.** A task whose work is checked goes IN_PROGRESS → REVIEW →
DONE, or back from REVIEW to IN_PROGRESS for another round; every step is
gated by the task's journal (`add_task_journal_entry`). Writing the status the
task already has is not a transition and is never refused by the cycle (a
repeat of IN_PROGRESS is still a take, above). The refusals carry
`error`, a `message` with one action and `context` (`task_id`, `status`,
`review_round`, and the last verdict for `done_needs_approval` and
`return_needs_review`); a refused write changes nothing:

| Refusal | Raised when | Next call |
|---|---|---|
| `review_from_in_progress_only` | REVIEW from any status but IN_PROGRESS | From TODO or BLOCKED: the `report` entry, which starts the task and moves it to REVIEW; otherwise `update_task` → IN_PROGRESS first |
| `review_on_epic` | REVIEW on an epic, or `kind: "epic"` on a task in REVIEW | Review the children instead |
| `review_needs_report` | IN_PROGRESS → REVIEW with no `report` or `fix` in the current round | `add_task_journal_entry` with `kind: "report"` or `"fix"` |
| `done_needs_review` | DONE from a status other than REVIEW on a task with a `report`, `fix` or `review` entry, a closed epic with one demoted to a task, or a childless epic with one closed | The action in `message`: IN_PROGRESS → REVIEW; from TODO, BLOCKED or CANCELLED → IN_PROGRESS, then REVIEW; demote an epic together with `status: "IN_PROGRESS"`, or give a childless epic child tasks |
| `done_needs_approval` | REVIEW → DONE when the last `review` of the round is not `approve`, or a `report` or `fix` was written after it | A reviewer's `review` with `verdict: "approve"` |
| `done_needs_resolution` | REVIEW → DONE without `resolution` | Repeat with `resolution` |
| `return_needs_review` | REVIEW → IN_PROGRESS when the last `review` of the round is not `changes_requested`, or a `report` or `fix` was written after it | A reviewer's `review` with `verdict: "changes_requested"` |
| `review_exit_not_allowed` | REVIEW → TODO, BLOCKED or PARKED | Finish the review, or CANCELLED with `resolution` |

REVIEW → IN_PROGRESS raises `review_round` by one, and so does reopening a
DONE or CANCELLED task, so the reports and verdicts of an earlier round never
count again. A task without any `report`, `fix` or `review` entry (a `brief`
alone included) still goes IN_PROGRESS → DONE directly.

### list_tasks

List tasks with filters. Defaults to active tasks (TODO + IN_PROGRESS + REVIEW).
Pass `status: "ALL"` for all statuses, or a comma-separated list.

```
mcp__conport__list_tasks({
  project: <project>,
  status: "IN_PROGRESS"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| status | string | no | Filter by status. Comma-separated or "ALL" (default: "TODO,IN_PROGRESS,REVIEW") |
| priority | integer | no | Filter by priority 1-5 (1=critical, 5=idle) |
| parent_task_id | integer | no | Filter by parent per-project ID (0 = root tasks only) |
| kind | string | no | Filter by kind: `task`, `bug` or `epic`. Omit to include all three |
| ready | boolean | no | Only tasks with no open blocking dependency — a `blocks`/`requires` dependency on a task in TODO/IN_PROGRESS/BLOCKED/REVIEW excludes it; `suggests` and DONE/CANCELLED targets never block (default: false) |
| include_snoozed | boolean | no | Include tasks snoozed into the future (`snooze_until` > now). Default false — snoozed tasks stay hidden from the list and the count until their snooze elapses |
| routine_eligible | boolean | no | Filter by the autonomous-cycle opt-in marker: `true` — only marked tasks, `false` — only unmarked. Omit for no filter |
| assignee | string | no | Filter by assignee: `"me"`, `"none"` (free tasks), or a member's handle or email. A value that names no active member of the project's team is refused `assignee_not_member`. Omit for no filter |
| order | string | no | `created_at` (default, newest first) or `priority` — rank by effective priority (the smallest of the task's own priority and the priorities of its active TODO/IN_PROGRESS/REVIEW direct children; ties broken by newest first). With `parent_task_id` of an epic, an open Bug goes first among the children of its epic; among roots a Bug has no precedence. With `priority` each task carries `effective_priority` |
| limit | integer | no | Max results (default: 50) |
| offset | integer | no | Pagination offset — page deeper than the first `limit` tasks (default: 0) |
| include_description | boolean | no | Include task descriptions (default: false) |

**Returns:** `tasks` (`id`, `title`, `status`, `priority`, `parent_task_id`,
`kind`, `estimated_seconds`, `actual_seconds`, `started_at`, `completed_at`,
`snooze_until`, `claim_expires_at`, `routine_eligible`, `milestone_id`,
timestamps, and in a shared team `assignee` (`{handle, email, former_member}`
or `null`) — plus `effective_priority` with
`order: "priority"`), `total` and a
one-line `summary`. Epic rows carry the time sums of their children.

### get_task

Task details with dependencies and subtasks

```
mcp__conport__get_task({
  project: <project>,
  task_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |

**Returns:** the full task row (description always included, with
`review_round`) plus `dependencies`, `dependents`, `subtasks_count` and
`journal` — the summary of the task's journal: `counts` per kind (`brief`,
`report`, `review`, `fix`), `last_verdict` and `last_verdict_round` — the
round of that verdict (both `null` before the first review and while a
`report` or `fix` of that round written after it waits for a new review; a round below
`review_round` means the verdict belongs to an earlier round). The entries themselves come
from `list_task_journal`. An epic reports the `estimated_seconds` /
`actual_seconds` summed across its children and `epic_progress` (the rollup
and growth fields described under `add_task`, without `grew_after_start`).
In a shared team the row carries `assignee` (`{handle, email, former_member}`
or `null`); `former_member: true` names a closed task's assignee who left the
team. No task answer carries the history of assignments: it is recorded and
goes only into the project export (`assignment_history` of each task).

### add_task_dep

Add a dependency between two tasks

```
mcp__conport__add_task_dep({
  project: <project>,
  task_id: 5,
  depends_on_task_id: 3,
  dependency_type: "blocks"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project ID of the dependent task |
| depends_on_task_id | integer | yes | Per-project ID of the task it depends on |
| dependency_type | string | no | blocks \| requires \| suggests (default: blocks) |

**Returns:** `task_id`, `depends_on_task_id`, `dependency_type`, `created_at`
and the target's `depends_on_title` / `depends_on_status`. A self-dependency, a
duplicate edge or an unknown task on either side is an error.

### delete_task

Delete a task (also removes its dependencies)

```
mcp__conport__delete_task({
  project: <project>,
  task_id: 5
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |

**Returns:** a `message` confirming the deletion plus `deleted: true` and the
`id` that was removed; deleting a child of an epic also returns `epic_progress`
— the shrunk epic's rollup (same shape as under `add_task`, without
`grew_after_start`), so a delete that empties a tail says so on the spot.
Dependencies and links of the task are removed with it; an unknown
task is an error.

### add_linked_task

Create a task in **another** project of the same team without switching
context, and record the backref in the current project. The current project
is `project`, as everywhere, and the target is `target_project`. The team is
the one of the source project: a linked task never crosses a team boundary.

```
mcp__conport__add_linked_task({
  project: <project>,
  target_project: "other-project",
  title: "Expose the new endpoint in the SDK",
  priority: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Handle or name of the project you are working in — the "from" side of the link |
| target_project | string | yes | The project the task is created in: its handle, its short name, or `team/project` (`k7m2qx9d/other-project`) naming the team of the source project. Anything outside that team is not found |
| title | string | yes | Task title (max 200 chars) |
| description | string | no | Task description (max 2000 chars) |
| priority | integer | no | 1-5 (1=critical, 5=idle, default: 3) |
| status | string | no | TODO \| IN_PROGRESS \| BLOCKED \| REVIEW \| DONE \| CANCELLED (default: TODO). A new task is never created in REVIEW (`review_from_in_progress_only`): a task enters REVIEW from IN_PROGRESS |
| assignee | string | no | Handle, email (any case) or `"me"` of an active member of the team; `"none"` or omitted leaves the task free; `null` is refused. As under `add_task`: with `status: "IN_PROGRESS"` and no `assignee` the task is taken by you; a value that names no member is refused `assignee_not_member` |

**Returns:** `target_task` (the created task, full body — this one is not
slimmed), `source_progress` (the log entry written in the source project)
and `summary`. The link between them is named by these two ends; it has no
number of its own in the answer.

**Errors:** passing the same project on both sides fails with 400 — use
`add_task` for a task in the project you are already in. A `team/` prefix of a
team you are not a member of fails with `team_not_found` (404), whether that
team exists or not; a prefix of another team of yours fails with
`cross_team_link_not_supported` (422). A malformed target fails with
`invalid_project_name` (422): rewrite it as `<team ID>/<project>`
(`k7m2qx9d/other-project`), `pers/<project>`, or a name without `/`.

### list_team_members

The active members of the project's team: who a task's `assignee` can name.
The action an `assignee_not_member` refusal prescribes, so it is in the
`core` profile.

```
mcp__conport__list_team_members({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `project` (its handle), `members` in order of joining — each
`{handle, email, former_member, role, me}`: `handle` is the member's permanent
`us…` address, `role` is `admin` or `member`, `me` marks you, `former_member`
is always `false` (only active members are listed) — and `summary`. Pass a
member's `handle` or `email` (or `"me"`) as `assignee`. When you tell your
person who a member is, name them by `email`, else by `handle`. A Private Team
has one member, its owner.

### add_task_journal_entry

Add an entry to a task's journal — the history of its review cycle: the
assignments, the reports, the verdicts and the reports on fixes, by round. The
journal only grows: an entry is never edited or deleted. The entry also moves
the task's status the way the review cycle needs, so no `update_task` call
goes before or after it (table below).

```
mcp__conport__add_task_journal_entry({
  project: <project>,
  task_id: <task_id>,
  kind: "report",
  body: "Implemented the endpoint; tests: 12 passed."
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID (a task, never an epic) |
| kind | string | yes | `brief` \| `report` \| `review` \| `fix` — which one fits depends on the task's status (table below) |
| body | string | yes | The text, Markdown, up to 200000 chars |
| author | string | no | Who writes the entry: a role or an agent name, 1-100 chars. Default: the role of the kind — `orchestrator` for a brief, `implementer` for a report or a fix, `reviewer` for a review |
| verdict | string | no | `approve` \| `changes_requested` — required on `review`, refused on every other kind |

| `kind` | Task status | What it is | How it moves the task |
|---|---|---|---|
| `brief` | TODO, IN_PROGRESS, BLOCKED, REVIEW | The assignment: for the executor, or in REVIEW for the reviewer | No move |
| `report` | IN_PROGRESS (TODO and BLOCKED are started first), REVIEW | The executor's report — the first round by convention; in REVIEW, the addendum of a branch moved before the review | A TODO or BLOCKED task is moved to IN_PROGRESS before the entry; after it the task goes to REVIEW; in REVIEW no move |
| `fix` | IN_PROGRESS, REVIEW | The report on the fixes — the second round and later by convention; in REVIEW, the addendum of the Minor findings of an `approve` | To REVIEW; in REVIEW no move |
| `review` | REVIEW | The reviewer's verdict | `changes_requested`: back to IN_PROGRESS, the next round; `approve`: no move — close the task with `update_task` (DONE with a `resolution`) |

The server stamps the entry with the task's current `review_round`, its own
`id` and `created_at`; a round is never passed. The implementer and the
reviewer sign with different names: a `review` signed like a `report` or `fix`
of the same round is refused (`reviewer_is_author`) — the default authors never
are.

A `report` or `fix` on a task in REVIEW is the implementer's addendum: the task
stays in REVIEW in the same round and waits for a new `review` — a review
written before the addendum opens neither DONE (`done_needs_approval`) nor a
return (`return_needs_review`). An addendum signed `reviewer`,
`reviewer:<agent>` or like a `review` of the round is refused
(`addendum_by_reviewer`); the implementer writes it under its own name.

**Returns:** a slim echo — `id`, `task_id`, `kind`, `round`, `verdict` and
`summary`, plus `status` (the status the task is in now) when the entry moved
it. When the entry is written but the move after it is refused, the answer
carries the refusal under `move_refused`, and the task keeps its status.

**Refusals** (a dict with `error`, `message`, `context`; nothing is written):
`journal_on_epic` (write on the child task instead), `journal_task_closed`
(the task is DONE or CANCELLED — reopen the task, then write the entry),
`journal_kind_not_allowed` (`context` carries `kind`, `status` and the kinds
that fit), `invalid_verdict` (`verdict` missing on `review` or present on
another kind; 422 over REST), `reviewer_is_author`, `addendum_by_reviewer`, a refusal of the move
before a report (the transition's own code — a `report` that starts a TODO or
BLOCKED task is a take, so on a task another person leads it is
`task_assigned_to_other`, see `update_task`) and `not_found`
(`context.task_id` — the task is not in the project, a task of another team
included; check the id with `list_tasks`).

### list_task_journal

The journal of one task, oldest entry first. Texts are left out unless asked
for, so a long history stays cheap to scan.

```
mcp__conport__list_task_journal({
  project: <project>,
  task_id: <task_id>,
  round: 2,
  include_body: true
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| round | integer | no | Only the entries of this review round |
| include_body | boolean | no | Include each entry's text (default: false). One answer holds at most 200000 characters of text: the page stops before the entry that would pass it |
| limit | integer | no | Max entries (default: 50, at most 200) |
| offset | integer | no | Pagination offset (default: 0) |

**Returns:** `entries` — `id`, `task_id`, `kind`, `round`, `verdict`,
`author`, `created_at` and `body_length`, plus `body` with
`include_body: true` — and `total`, plus `next_offset` whenever entries remain
after the page: call again with `offset: next_offset` to read the journal in
full.

**Refusals:** `not_found` (`context.task_id`) when the task is not in the
project.

### get_task_journal_entry

One journal entry with its text: the entry `entry_id`, or the latest entry of
a `kind` — the brief an agent is handed, the report or the review to answer.

```
mcp__conport__get_task_journal_entry({
  project: <project>,
  task_id: <task_id>,
  kind: "brief"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| task_id | integer | yes | Per-project task ID |
| entry_id | integer | one of the two | Per-project ID of the journal entry |
| kind | string | one of the two | `brief` \| `report` \| `review` \| `fix` — the latest entry of this kind |

**Returns:** the entry — `id`, `task_id`, `kind`, `round`, `verdict`,
`author`, `body`, `created_at`.

**Refusals:** `validation_error` when neither or both of `entry_id` and `kind`
are passed; `not_found` — for a task not in the project (`context.task_id`),
for an entry that is not in this task's journal (`context.task_id`,
`context.entry_id`) and for a task with no entry of that kind yet
(`context.task_id`, `context.kind`); `list_task_journal` shows the entries.

---

## Milestones (roadmap)

A milestone is an ordered per-project group of epics. Epics attach through
`add_task` / `update_task` with `milestone_id` — there is no separate attach
tool. The **current** milestone is the OPEN one with the smallest `sequence`.

### add_milestone

Create a milestone. Omit `sequence` to append after the last one.

```
mcp__conport__add_milestone({
  project: <project>,
  title: "MVP stabilisation",
  is_release: true
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| title | string | yes | Milestone title |
| description | string | no | What this milestone delivers |
| sequence | integer | no | Position on the roadmap. Omitted = append after the last milestone; an explicit value inserts at that position and shifts the milestones at or after it one down. Clamped to the existing range (1 … last+1) |
| is_release | boolean | no | Mark it as a release point — its closing resolution should confirm the actual release (default: false) |

**Returns (slim):** `id`, `summary`, `sequence`, `is_release`, `status`. `title`
is deliberately not echoed — `sequence` / `is_release` are the post-write
verification channel.

### update_milestone

Edit fields, move the milestone (`sequence`) or close it (`status` + `resolution`).

```
mcp__conport__update_milestone({
  project: <project>,
  milestone_id: 2,
  status: "DONE",
  resolution: "v1.3 released"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| milestone_id | integer | yes | Per-project milestone ID |
| title | string | no | New title |
| description | string | no | New description |
| sequence | integer | no | Move to this position; the milestones it jumps over shift one place the other way. Clamped to the existing roadmap range |
| is_release | boolean | no | Set / clear the release marker |
| status | string | no | OPEN \| DONE \| CANCELLED. DONE requires every epic of the milestone to be closed; CANCELLED is allowed in any state |
| resolution | string | no | Required when closing — what was delivered (DONE) or why it was dropped (CANCELLED). The close also logs a progress entry carrying it |

**Returns (slim):** `id`, `summary`, `sequence`, `is_release`, `status` — same
post-write verification channel as `add_milestone`.

**Refusals:** `milestone_not_ready` when DONE is asked for while epics are still
open — `context.open_epics` lists what to close first (an empty milestone with
no epics attached is refused too). A release milestone held back by earlier
open milestones is refused with the same code: `context.open_milestones`
(`id`, `title`, `sequence`) lists them, and the `message` says to close them
first. `validation_error` on an
unknown status or a close without `resolution`. `not_found` for an unknown
milestone.

### list_milestones

Roadmap view: milestones by `sequence`, each with its epics.

```
mcp__conport__list_milestones({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| include_closed | boolean | no | Include DONE/CANCELLED milestones (default: false — the roadmap shows what is still ahead) |

**Returns:** `milestones` (each with `id`, `title`, `description`, `sequence`,
`is_release`, `status`, `resolution`, `closed_at`, `ready_to_close`,
`is_current`, `summary`, and `epics` — per epic `task_id`, `title`, `status`,
`open_children`, `total_children`, plus the tail signals `is_tail` (open epic
with at least one closed child and at most 3 open ones) and `closable` (its
zero-open case — close it with a resolution)) and `total`.

---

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

**Errors:** a `doc_role='derived_view'` document rejects any body change (a
derived view is a render, kept as it was rendered); a spec body edit without `change_kind`,
with `change_kind: "substantive"`, or with `change_kind: "amend"` and no
`reason`, is rejected as well.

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

---

## History of git (CLI)

No MCP tool reads the history of a repository: the server sees no local code.
The `conport` CLI reads it on the machine and sends nothing to ConPort; the
onboarding procedure of the conport skill (`references/project-onboarding.md`)
runs it.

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

## Project model

The model of the system the project builds: entities (person, external_system,
unit, component, interface, store, data, setting) and the relations between
them (contains, calls, starts, reads, writes, derived_from, replaces,
references). It is made of portions: what one source says about the system.
A source is a `spec` or `architecture` document (`doc-N`), a document of any
type whose `model_role` is `structure` or `history`, or a part of the code
(`code:<label>`, any number of labels); a document whose `model_role` is
`none` is never a source. A new submission of a source
replaces its earlier portion as a whole and leaves the other sources alone.
A portion also carries the behaviour scenarios of its source (`scenarios`:
`sequence`, `states`, `activity`), whose participants are entities of the
model; `arch_scenarios` and `arch_scenario` read them.

Before extracting a portion, read the names of the model (`arch_names`) to
name existing entities by their names, and take the block ULIDs of the
document from `list_blocks`. To change a portion, read it (`arch_source`),
edit it and submit it again.

A document portion is reviewed before every submission: the reviewer
(`conport:model-reviewer`, or the prompt `npx -y conport@^0.17.0 agent model-reviewer`
in a separate process) compares the draft with the document, the author
resolves each finding as `fixed` or `dismissed`, and the report goes with the
portion in `review`. The server stores the report, trusts it and runs no check
of its own; a document portion submitted without `review` owes the debt
`unchecked_portion`. A `code:` portion takes no `review`.

A decision is linked to an entity with `link_items` (`decision` → `entity`,
`clarifies`), or by its number in the `decisions` of the entity in a portion.

The `conport` CLI does the same from the shell —
`npx -y conport@^0.17.0 arch submit <file.json>`,
`npx -y conport@^0.17.0 arch withdraw <source>`,
`npx -y conport@^0.17.0 arch source <source> [-o <file>]` (printed, the portion
comes with `review` as from `arch_source`; the file of `-o` holds it without
`review`) — and three things no tool
does: `npx -y conport@^0.17.0 arch check` in the repository root checks the
anchors of the model against the code there and sends the outcome, and on
`main` or `master` the facts of git as well (`--no-git` sends none of them);
`npx -y conport@^0.17.0 arch suggest --json` proposes the units and their
parts from git history and, with a `codegraph` index, the imports between the
parts, and submits nothing; and
`npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir> [--findings <file>]`
writes the reviewer's input directory — the document, its blocks, the draft,
the names and scenarios of the model, the previous report — outside the
working tree. No code, no commit message and no author leaves the machine;
the facts of git are the name of the branch, the dates of commits, the paths
under the anchors of the model, the paths of the hot directories and of the
units, the patterns of `arch.ignore` and the numbers of commits and of index
nodes. When to submit a portion, how to review it, which type a thing
takes and what each refusal asks for: the section *PROJECT MODEL* of the
conport skill.

**Filling the model of an existing project** — the backfill — is the
procedure `references/model-backfill.md` of the conport skill; no tool of its
own builds the skeleton of the code, the agent writes it as `code:<label>`
portions. Filling the model is required: a project with documents or
decisions and no model is searched without it. The procedure gives every
document its role with `update_document` (`model_role`), moves the state of
the backfill with `arch_backfill` (`in_progress`, `completed`; `declined` is
refused with `backfill_required`), and reads the active decisions
without an entity from `arch_status` while the backfill runs
(`unlinked_decisions`, page by page with `unlinked_after`).
`npx -y conport@^0.17.0 arch withdraw --all` reports every source of the project
and removes nothing; with `--apply` it withdraws them all, documents and code,
and returns the backfill to its start. It runs only on the user's word.

### arch_submit

Submit the portion of a source.

```
mcp__conport__arch_submit({
  project: <project>,
  portion: {
    source: "doc-N",
    entities: [
      {name: "Gateway", type: "unit", action: "introduced", block: "<block ULID>",
       note: "Takes every request", technologies: ["nginx"]},
      {name: "Search", type: "component", action: "introduced", block: "<block ULID>",
       anchors: [{kind: "path", value: "src/search/service.py"}]}
    ],
    relations: [
      {type: "contains", source: "Gateway", target: "Search", action: "introduced", block: "<block ULID>"}
    ],
    review: {
      reviewer: "model-reviewer@<version>", model: "<model>", recheck: false,
      findings: [
        {subject: "entity", kind: "missing", name: "Cache", where: "", evidence: "<block ULID>",
         resolution: "dismissed", reason: "A library, not a part of the system"}
      ]
    }
  }
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| portion | object | yes | `source` (`doc-N`, `code:<label>`, or `code:<root>:<label>` in a project with roots), `entities`, `relations`, `dismissed`, `scenarios`, `review`, `fingerprint` (a code portion: the smallest root commit of its repository; the first one binds the root, another one is refused `root_repo_mismatch`) |

An entity: `name`, `type` (required for a new one), `action` (introduced \|
changed \| removed \| replaced \| mentioned), `block` (a block ULID of the
document) or `anchors` (`kind` path \| symbol \| command \| route \| table and
`value`; a path from the repository root, without a line number; a table is
`table` and its name, never the path of the migration that created it), `note`, and
optionally `description`, `aliases`, `technologies`, `properties` (`name`,
`value`), `constraints` (`text`, `block`), `renamed_from`, `replaced_by` (with
`replaced` only) and `decisions` (decision numbers). A relation: `type`,
`source`, `target` (names or aliases), `action`, `block`, and optionally
`label` and `constraints`; a relation the server inferred carries
`inferred` and `by`, and one sent with `inferred: true` is dropped and
inferred anew. A code portion takes only `introduced`. `dismissed`
lists only the dismissals of the debt `step_without_relation` of a scenario:
`subject` `scenario`, `kind` `step_without_relation`, `name` (the scenario),
`where` (the text of the step), `reason`.

`review` is the reviewer's report of a document portion, and a code portion
takes none: `reviewer` (`model-reviewer@<version>`, from the reviewer's answer;
at most 200 characters), `model` (at most 200), `findings` (at most 500; empty when left out) and
`recheck` (true only when the reviewer checked the fixes again, and then at
least one finding is `fixed`; false when left out). A finding: `subject` (entity \| scenario, entity
by default), `kind` (missing \| invented), `name` (at most 500; a relation is
named `Source type Target`, a scenario by its name), `where` (empty for an
entity; for a scenario the text of the step or `whole_scenario`; at most 500;
empty by default),
`evidence` (a block ULID or a quote; at most 500), `resolution` (fixed \|
dismissed) and `reason` (required with `dismissed`; at most 1000; empty by
default). A text of
blank space is empty. A portion without `review` is accepted and owes a review.
The report belongs to one submission: a portion read with `arch_source` and
submitted again goes through the reviewer again. The report read back carries
`id` and `at`, and sent again it is `review_reused`: run the reviewer again, or
submit the portion without `review`. The file of `arch source -o` holds the
portion without `review`: submitted back without a new review, it is accepted
and the portion owes `unchecked_portion`. A required field left out —
`reviewer` and `model` of the report, `kind`, `name`, `evidence` and
`resolution` of a finding — is `review_malformed`; any other field left out
takes its default.

`scenarios` lists the behaviour scenarios of the source: without the field
the scenarios of the source stay, an empty list deletes them, a list replaces
them as a whole (at most 30). A scenario: `name`, `kind` (sequence \| states \|
activity), `description`, `block` in a document portion or `anchor` (`kind`
path \| symbol, `value`) in a code portion, optionally `renamed_from` and
`takes_over` (a scenario of another source it takes over). A `sequence`:
`participants` (`key`, `entity`, `role`) and `steps` (`from`, `to` — keys,
`kind` call \| reply \| async, `text`, `via` — an interface, `branch` —
`label` and `type` alt \| opt \| loop); at most 40 steps, 10 participants,
300 characters of a step's text. A `states` scenario: `subject`, `states`
(`name`, `description`, `initial`, `final`) and `transitions` (`from`, `to`,
`text`, `performer`); at most 30 states, 60 transitions. An `activity`:
`nodes` (`key`, `kind` start \| end \| action \| decision \| fork \| join \|
wait, `text`, `performer`, `scenario` — on an action, the scenario it runs) and
`transitions` (`from`, `to`, `condition`); at most 60 nodes, 90 transitions.
Entities are named by a name or an alias of the portion or of `arch_names`.

A `code:<label>` portion, `code:root` too, introduces exactly one entity of
the type `unit`; a part portion `code:<unit>.<part>` of an existing
`code:<unit>` introduces none and takes the unit of `code:<unit>`. For each
component, interface, data or setting a code portion introduces, the server
infers its owner — the deepest entity of the portion whose `path` anchor
strictly contains the part's (`by` `path`), else the unit (`by` `unit`) —
and writes it as a `contains` claim of the portion. An owner a source claims
ranks above the inferred one; an inferred owner the check would refuse is left
out, never refused. A document portion whose role is not `history` and that
introduces a part without an active owner is refused `part_without_owner`.

**Returns:** `source`, `entities` and `relations` (`created`, `updated`,
`deleted`), `scenarios` (`created`, `updated`, `deleted`; null when the
portion has no field `scenarios`), `review_id` — the number of the stored
report (null for a portion without `review` and for code), `inferred_owners` (`[{part, owner, by}]` — the owners the server inferred, by the
names the portion gives; empty for a document portion).

**Refusals:** a portion the write-time check refuses answers
`{"error": "portion_rejected", "errors": [{code, subject, message, action}]}`
with every error at once, and nothing is written. The codes:
`unknown_entity_type`, `unknown_relation_type`, `relation_endpoint_missing`,
`relation_endpoint_removed`, `relation_pair_not_allowed`, `second_owner`,
`block_not_found`, `entity_without_ground`, `name_collision`,
`anchor_malformed`, `source_not_found`, `decision_not_found`,
`portion_too_large`, `entity_reference_missing`, `code_portion_unit`,
`unknown_scenario_kind`, `unknown_node_kind`, `scenario_participant_missing`,
`scenario_participant_removed`, `scenario_ref_unknown`, `scenario_malformed`,
`scenario_name_taken`, `scenario_too_large`, `review_not_for_code`,
`dismissal_moved`, `review_reused`, `review_malformed`,
`part_without_owner`, `anchor_root_missing`, `anchor_root_foreign`,
`root_not_found`.
A portion off the schema is `portion_invalid`. In a project of several roots a
code source without its root is refused before the check:
`code_address_needs_root` for `code:<label>` (the message names the full
addresses `code:<root>:<label>`), `root_repo_mismatch` for a `fingerprint`
of another repository.

### arch_withdraw

Withdraw the portion of a source: its claims leave the model, and an entity
no other source claims is deleted with its links.

```
mcp__conport__arch_withdraw({
  project: <project>,
  source: "code:backend"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source | string | yes | `doc-N` or `code:<label>` |

**Returns:** `source`, `entities` and `relations` (`created`, `updated`,
`deleted`).

**Refusals:** `source_malformed` (not `doc-N` nor `code:<label>`),
`portion_not_found` (the source has no portion).

### arch_source

Read the portion of a source in the form it was submitted in, with only the
fields it set: submitting it again changes nothing another source said.

```
mcp__conport__arch_source({
  project: <project>,
  source: "doc-N"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source | string | yes | `doc-N` or `code:<label>` |

**Returns:** the portion — `source`, `entities`, `relations`, `dismissed`,
`scenarios` (in the form of a submission; empty for a source without
scenarios) — and beside it `review`: the reviewer's report of the current
submission (`id`, `reviewer`, `model`, `recheck`, `findings` — each with its
`resolution` and `reason` —, `at`), null for a portion submitted without one.
`review` is not part of the portion: submit the portion without it, with the
report of a new review. A `contains` the server inferred comes among the
relations with `"inferred": true` and `by`; submitted back, it is dropped
and inferred anew. `dismissed` carries only the dismissals of the debt
`step_without_relation` its scenarios keep; submitted again with the same
reason they change nothing.

**Refusals:** `source_malformed`, `portion_not_found`.

### arch_sources

List the portions of the project: documents by number, then the code by label.

```
mcp__conport__arch_sources({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `sources` (`source`, `kind`, `document_id`, `title`, `author`,
`submitted_at`, `stale` — a block the portion claims changed or is gone, or
the document has a new block,
`review` — the summary of the reviewer's report of the current submission:
`reviewer`, `model`, `found` (the findings of both passes), `fixed`,
`dismissed`, `recheck`, `at`; null for the code and for a portion submitted
without one).

### arch_names

List the names of the model a page at a time: every entity, whatever its
state.

```
mcp__conport__arch_names({
  project: <project>,
  limit: 200,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Entities per page, 1 to 500 (default 200) |
| offset | integer | no | Entities to skip (default 0) |

**Returns:** `names` (`id`, `name`, `type`, `aliases`, `state`), `total`,
`next_offset` (null on the last page).

Over REST, `GET /api/v1/projects/<project>/arch/names?root=<root>` keeps to
the entities with a path or a symbol anchor of that root, each with those
anchors only (`anchors=true` gives them); a root the project lacks is 422
`root_not_found`.

**Refusals:** `invalid_page` (a `limit` or an `offset` out of bounds).

### arch_get

Read a slice of the model in one of five views. Each entity carries its
`stage` (planned — no anchor, declared — anchors none of which the last
anchor check found, built — a `path` or `symbol` anchor found) and `maturity`
(the number of linked decisions); each relation its `weight` (the share of
done tasks of the epics of the document that introduced it).

`composition` shows the units, external systems, persons and stores without
an owner, and the parts of the units in `expand`; the relations of the parts
of a collapsed unit are raised onto it (`lifted`, `count`). With `full` it
shows every entity of the model of any state with its `parent_id` and every
relation of any state, none raised. Each entity of `composition` carries
`introduced_by` — the source of its earliest `introduced` claim (`source`
`doc-N` or `code:<label>`, `document_id`, `title`), documents by age first,
then the code by label — or null. Each relation carries `count_active`: of
the relations it stands for, those active between two active entities (1 or
0 on a relation not raised). `neighbourhood` shows
`entity` and what is related to it `depth` steps away; `contribution` shows
what one to three `documents` claim; `data` shows the data entities and their
references, under `unit` when it is given. `graph` takes no other parameter:
every active entity, the active relations between them and the current
decisions bound to them, each decision a node beside its entities, without a
node limit. No entities or decisions are dropped because of model size.
The compatibility fields `truncated` and `decisions_omitted` are false;
`hint` is null.

```
mcp__conport__arch_get({
  project: <project>,
  view: "neighbourhood",
  entity: 12,
  depth: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| view | string | yes | composition \| neighbourhood \| contribution \| data \| graph |
| expand | integer[] | no | composition: the units shown with their parts |
| entity | integer | no | neighbourhood: the entity in the middle |
| depth | integer | no | neighbourhood: 1 or 2 (default 1) |
| documents | integer[] | no | contribution: one to three document numbers |
| unit | integer | no | data: the unit to keep to |
| full | boolean | no | composition: every entity and relation of the model, of any state, none raised (default false) |

**Returns:** `view`, `entities` (`id`, `type`, `name`, `technologies`,
`state`, `stage`, `maturity`, `parent_id`, `expandable`, `expanded`,
`documents`; `composition` also `introduced_by`), `relations` (`id`,
`type`, `source_id`, `target_id`, `label`, `state`, `weight`, `lifted`,
`count`, `count_active`, `documents`); `graph` also
`decisions` (`id`, `summary`, `entity_ids`), `truncated`,
`decisions_omitted`, `hint` and `activity_as_of` (the `head_at` of the latest
anchor check with facts of git, or null), each of its entities `activity`
(`last_commit_at`, `commits_90d`, `recent_files` — up to 10 paths with the
date of their last commit, newest first) from that check, or null for an
entity it has no row for, and each unit `progress`: `epics` — the open epics
the documents of the unit clarify (a document whose portion claims the unit,
one of its parts or a `contains` inside it), `done`, `in_progress` (with
REVIEW), `blocked`, `waiting` (TODO and PARKED) and `live` (done, in
progress, blocked and TODO) over their tasks and bugs; null without an open
epic. The other views carry neither `activity` nor `progress`.

**Refusals:** `entity_not_found`, `unit_not_found`, `invalid_depth`,
`too_many_documents`, `document_has_no_portion`, `full_with_expand` (`full`
with `expand`), `full_only_composition` (`full` with another view).

### arch_entity

Read the card of an entity.

```
mcp__conport__arch_entity({
  project: <project>,
  entity_id: 12
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| entity_id | integer | yes | The number of the entity |

**Returns:** `id`, `type`, `name`, `description`, `aliases`, `technologies`,
`anchors`, `properties`, `constraints`, `history` (the claims by document),
`decisions` (`id`, `summary`, `currency`, `superseded_by` — the decisions
that supersede it, `superseded_by_patterns` — the patterns it was absorbed
into; each null when there is none), `maturity`, `tasks` (the epics of its
documents and their children), `incoming`, `outgoing`, `stage`, `state`, `scenarios` (`id`,
`name`, `kind`, `role` — participant \| subject \| performer \| via: one row
per scenario and role the entity plays in it), `activity` (`last_commit_at`,
`commits_90d`, `recent_files`) from the latest anchor check with facts of git,
or null, `state_reason` — `no_living_source` for an entity the server folded
`removed` because no living source holds it (only history, archived or
replaced documents, or mentions), else null.

**Refusals:** `entity_not_found`.

### arch_lookup

Find the entities anchored at a path, a symbol, a command, a route or a
table, and those anchored at a directory above a path.

```
mcp__conport__arch_lookup({
  project: <project>,
  anchor: "src/search/service.py",
  root: "backend"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| anchor | string | yes | The value of an anchor |
| root | string | no | The root of the project a path or a symbol lies in: a path or a symbol matches in that root only, a command, a route or a table in any |

**Returns:** `entities` (`id`, `name`, `type`, `state`, `stage`, `anchors` —
the ones that matched, nearest first; a path or a symbol names its `root`).

**Refusals:** `root_not_found` (a `root` the project does not have).

### arch_status

List the debts of the model, each with the one action to take, and the
backfill of the model.

```
mcp__conport__arch_status({
  project: <project>,
  unlinked_after: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| unlinked_after | integer | no | While the backfill runs: the page of `unlinked_decisions` starts after this decision number, 0 to 2147483647 |

**Returns:** `total`, `debts` (`kind` — no_portion \| portion_stale \|
code_portion_stale \| unchecked_portion \| anchor_missing \| check_stale \|
area_uncovered \| removed_but_present \| part_without_owner \|
step_without_relation \| scenario_participant_gone, `subject`, `detail`, `action`, a `no_portion` debt
its `role`, an `area_uncovered` debt its `area` (`unit` — `""` for the root,
`path`, `commits`, `share`, `nodes` — null without codegraph,
`unit_entity_id` — the smallest number of an active `unit` entity anchored on
the root of the unit, or null), and for a debt of a scenario its
`scenario_id`; `root` — the root the debt is of, null for none), `git_pass` (`checked_at`, `commit`, `branch`, `head_at`,
`history_truncated`, `shallow`, `codegraph`, `disabled` of the latest anchor
check that sent a block of git facts — the facts from the main branch, a
shallow clone, or a refusal (`disabled`: `--no-git` or `arch.git: false`
from any branch, or no main branch) — or null when there is none),
`git_passes` (`root` and the fields of `git_pass`: the latest such check of
each root, `root` null in a project without roots; `git_pass` is the latest of
them), `backfill` (`state`, `completed_at`,
`documents` — the documents with the role structure or history, `submitted`
— those of them with a portion, `code_sources`, `filled`, `offer`,
`required` — the project has documents or decisions but no model, and filling
it is required, except a project whose backfill is `completed` with no portion;
one portion makes the model required again). While the backfill is `in_progress`, `unlinked_decisions` (`total`, `ids`,
`next_after` — the `unlinked_after` of the next page, null on the last one)
lists the current decisions no entity is bound to (by a `clarifies` link from
the decision to the entity); in any other state the key is absent. `vectors`
(`entities_missing`, `scenarios_missing`) counts the entities and the
scenarios of the model still without a search vector: the service fills them
on its own, within minutes, and until then `search` finds them by their names
only. `no_living_source` — the number of the entities the server folded
`removed` because no living source holds them, those whose card carries
`state_reason` `no_living_source`: a count, not a debt. A `supersedes` on a
whole document by mistake makes it grow.

**Refusals:** `invalid_page` (an `unlinked_after` outside 0 to 2147483647).

### arch_scenarios

List the behaviour scenarios of the project a page at a time, by name.

```
mcp__conport__arch_scenarios({
  project: <project>,
  limit: 200,
  offset: 0
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Scenarios per page, 1 to 500 (default 200) |
| offset | integer | no | Scenarios to skip (default 0) |

**Returns:** `scenarios` (`id`, `name`, `kind` — sequence \| states \|
activity, `source`, `steps` — the number of steps or transitions, `block`,
`anchor` — of a scenario of the code with the `root` of its source,
`submitted_at`), `total`, `next_offset` (null on the last page).

Over REST, `GET /api/v1/projects/<project>/arch/scenarios?root=<root>` keeps
to the scenarios of the code of that root; a root the project lacks is 422
`root_not_found`.

**Refusals:** `invalid_page` (a `limit` or an `offset` out of bounds).

### arch_scenario

Read a behaviour scenario with its source, its participants, states or nodes
and its steps in the order of the submission; every entity it names carries
its `state` and `stage`.

```
mcp__conport__arch_scenario({
  project: <project>,
  scenario_id: 3
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| scenario_id | integer | yes | The number of the scenario |

**Returns:** `id`, `name`, `kind`, `description`, `source` (`source`,
`kind`, `document_id`, `title`, `submitted_at`, `stale`, `review` — the
summary of the current report: `reviewer`, `model`, `found`, `fixed`,
`dismissed`, `recheck`, `at`, null without one — `document_state`), `block`,
`block_missing`, `anchor` (of a scenario of the code, in a project with
roots, with the `root` of its source), `anchor_status`
(found \| missing \| unchecked, null without a check), `debt_dismissal`
(`reason`, null without one), `subject`, `nodes`, `steps`.

**Refusals:** `scenario_not_found`.

### arch_backfill

Move the backfill of the model — its filling from the documents the project
already has — to a new state.

```
mcp__conport__arch_backfill({
  project: <project>,
  state: "in_progress"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| state | string | yes | in_progress \| completed \| declined |

`in_progress` starts the backfill from any state, right after the inventory of
the documents is approved and their roles are written. `completed` closes it,
from `in_progress`, and again on a completed backfill, which keeps its date of
completion: the server accepts it only without a debt of the model — a
document portion submitted without a review is one, `unchecked_portion` — and
with every code source no newer than the last anchor check.
`declined` is refused in every state with `backfill_required`: filling the
model is required, and the action is to start the backfill.

**Returns:** `state`, `completed_at`, `documents`, `submitted`,
`code_sources`, `filled`, `offer`, `required`.

**Refusals:** `{"error", "action", "blockers"}` —
`backfill_not_ready` (`blockers`: `debts` with their `count`,
`code_source_unchecked` with its `subject`), `backfill_not_started`,
`backfill_required`.

### project_onboarding

Move the onboarding of a project that lived without ConPort — run by the
onboarding procedure of the conport skill — to a new state. Agents without the
MCP server read the state with `GET /api/v1/projects/{project}/onboarding`
(`state`, `offer`, `lead_is_caller`, `history`) and change it with `PUT` of
the same path.

```
mcp__conport__project_onboarding({
  project: <project>,
  state: "in_progress",
  history: {to: "<full commit hash>", since: null, ignore: []}
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| state | string | yes | in_progress \| completed \| declined |
| history | object | no | With `in_progress` only: `to` (the full commit hash), `since` (a date or null), `ignore` (paths: at most 50 paths, each 1 to 512 characters) — the arguments of `conport history` |
| take_over | boolean | no | Make the caller the lead of a running onboarding; only on the user's word (default false) |

`in_progress` starts the onboarding from `not_started` or `declined` and makes
the caller its lead; `completed` closes it from `in_progress` and is final —
the project is then worked on as any other; `declined` — on the user's
refusal, from `not_started` or `in_progress`. A repeat of the current state
changes nothing; a repeated `in_progress` with `history` writes the history.
While the onboarding is `in_progress`, only its lead moves it; no answer names
the lead.

**Returns:** `project`, `state`, `lead_is_caller` (whether the caller leads
the onboarding; null without a lead), `history`, `summary` (the new state and
the next action).

**Refusals:** `{"error", "action", "blockers"}` (REST: 422) —
`onboarding_transition_refused` (the action names the transitions the current
state allows), `onboarding_in_progress_elsewhere` (another member leads it:
wait for them, or pass `take_over` on the user's word),
`onboarding_not_ready` (`blockers`, each with its `action`:
`backfill_not_completed`, `product_context_empty`).

---

## Patterns

### log_pattern

Create a system pattern

```
mcp__conport__log_pattern({
  project: <project>,
  name: "Repository Pattern",
  description: "Data access abstraction",
  tags: ["architecture", "data"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| name | string | yes | Name (max 200 chars) |
| description | string | yes | Description (max 2000 chars) |
| tags | array | no | Tags |

**Returns:** a slim echo — `id` and the stored `tags`.

### update_pattern

Amend an existing pattern. Partial — only the fields you pass change.
Refreshes the embedding and re-runs the auto-mention links, so canonical
references in the updated text become graph edges. `tags` is replaced
wholesale, not merged.

```
mcp__conport__update_pattern({
  project: <project>,
  pattern_id: 3,
  description: "Data access abstraction, one repository per aggregate",
  tags: ["architecture", "data"]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| pattern_id | integer | yes | Per-project pattern ID to update |
| name | string | no | New name (max 200 chars) |
| description | string | no | New description |
| tags | array | no | New tag list — replaces the existing tags entirely |

**Returns:** a slim echo — `id` and the stored `tags`.

### list_patterns

List architectural patterns

```
mcp__conport__list_patterns({
  project: <project>,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 20) |
| offset | integer | no | Pagination offset (default: 0) |
| tags | array | no | Filter by tags — a pattern matches when it carries any of them |

**Returns:** `patterns` (newest first — `id`, `name`, `description`, `tags`,
timestamps) and `total`.

---

## Knowledge Graph Links

### link_items

Create a link between two items. Both source and target are referenced by
their **per-project IDs** (sequential within the project).

```
mcp__conport__link_items({
  project: <project>,
  source_type: "decision",
  source_id: 7,
  target_type: "pattern",
  target_id: 3,
  relationship: "implements",
  description: "Decision implements this pattern"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| source_type | string | yes | decision \| progress \| pattern \| task \| **doc** \| entity (an entity of the project model) — the canonical kinds the schema lists; `document` is taken too, as a synonym of `doc`, and written as `doc` |
| source_id | integer | yes | Per-project ID of source item |
| target_type | string | yes | decision \| progress \| pattern \| task \| doc \| entity |
| target_id | integer | yes | Per-project ID of target item |
| relationship | string | no | Link type (default: relates_to) |
| description | string | no | Link description |

**Link types:** mentions, implements, derived_from, references, clarifies, relates_to, supersedes, blocks, depends_on

These nine are the whole vocabulary: the server refuses any other value, and
the links it creates on its own (`mentions`, `implements`, `derived_from`,
`relates_to`) use the same types.

**Returns:** the created edge — `id`, both endpoints, `link_type`,
`description`, `weight`, the `created_by*` attribution fields and `created_at`.

**Errors:** a `source_type` or `target_type` outside the list above is refused
with `unknown_item_type` before anything is written; the message names the
types to pass — the same code and sentence the REST `POST /links` answers. A
`relationship` outside the link types above is refused with
`invalid_relationship`, the message naming the types to pass, as the REST
`POST /links` and `PUT /links/{id}` refuse a `link_type` (422). An
end of the kind `entity` names an entity the project does not
have — `entity_not_found`, the message says to name one `arch_names` returns.
An end of any other kind that names an item the project does not have — a
number outside the 32-bit integer range (above 2147483647 or below
-2147483648) among them — is refused with `item_not_found` before anything is
written; the message says to name the item by a number the project has. An
archived document is one the project has. The REST
`POST /links` refuses a `created_by_item_id` outside that range the same way
(404). Every refusal of the tool reads `<code>: <sentence>` — the code and the
sentence the REST `POST /links` answers in `error` and `message`, for example
`item_not_found: The project has no task 10. Name the task by a number the project has.`

### get_linked

Get items linked to a specific item: the item-graph edges the item is an end
of, authored by hand or created automatically — the 100 newest of them.
`direction` keeps the edges the item is the source of, the target of or either
end of; `relationship` keeps one link type; the two narrow together. When
`item_type='doc'` and
`include_section_links=true`, the response also includes
`section_links: { incoming, outgoing }` — the block-level document links where
this document is either source or target. Default is `false`.

To read every edge of an item, page by `after`: `0` for the first page, then
the `next_after` of the last page until it is `null`. Such a page holds at most
100 edges numbered above `after`, oldest first. Every edge that existed at the
first page and still exists comes back exactly once; an edge written meanwhile
(automatic links included) may come back or not.

```
mcp__conport__get_linked({
  project: <project>,
  item_type: "doc",
  item_id: 12,
  include_section_links: true
})

mcp__conport__get_linked({
  project: <project>,
  item_type: "entity",
  item_id: 7,
  after: 0
})

mcp__conport__get_linked({
  project: <project>,
  item_type: "task",
  item_id: 5,
  direction: "incoming",
  relationship: "blocks"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| item_type | string | yes | decision \| progress \| pattern \| task \| **doc** \| entity — the canonical kinds the schema lists; `document` is taken too, as a synonym of `doc`, and read as `doc` |
| item_id | integer | yes | Per-project ID of the item |
| relationship | string | no | Keep the edges of one link type: mentions \| implements \| derived_from \| references \| clarifies \| relates_to \| supersedes \| blocks \| depends_on. Left out, every link type comes back |
| direction | string | no | outgoing (the item is the source) \| incoming (the item is the target) \| both (default: both) |
| include_section_links | boolean | no | `item_type: "doc"` only — also return the block-level document links. Default false. |
| after | integer | no | Page by link number: the edges numbered above it, 0 to 2147483647, oldest first. Pass the `next_after` of the last page for the next one. Left out, the 100 newest edges come back |

**Returns:** `links` (`id`, both endpoints, `link_type`, `description`,
`weight`, the `created_by*` attribution fields, `created_at`) — at most 100,
newest first — and `total`, the full number of the edges that pass
`direction` and `relationship`, so `total` above 100 means older ones were
left out; with `after` the page holds the edges numbered above it, oldest
first, and `next_after` — the number to pass as `after` for the next page,
`null` on the last one; with `include_section_links` also `section_links`
(`incoming`, `outgoing` — document links with their ends, `edge_type`,
`source_text`, no number of their own), which `direction` and
`relationship` do not narrow.

**Errors:** an `item_type` outside the list above is refused with
`unknown_item_type`, the message naming the types to pass, as the REST
`GET /links` refuses it; a `direction` outside its list is refused with
`invalid_direction` and a `relationship` outside its list with
`invalid_relationship`, the message naming the values to pass; an `after`
outside 0 to 2147483647 is refused with `invalid_page`; an `entity` the
project does not have is refused with `entity_not_found`. Every refusal reads
`<code>: <sentence>`, the code and the sentence REST answers, for example
``invalid_page: Pass an `after` from 0 to 2147483647.`` An `item_id` of any other kind outside the 32-bit integer
range names no item: the answer is an empty list (`links: []`, `total: 0`,
and empty `section_links` when asked for), not a refusal.

---

## Project Links

### link_project

Create a cross-project link between two projects of one team. The team is the
one of the source project (`project`); links never cross a team boundary.

```
mcp__conport__link_project({
  project: <project>,
  target_project: "billing",
  link_type: "depends_on",
  description: "Uses for authentication"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Source project: its handle or name |
| target_project | string | yes | Target project: its handle, its short name, or `team/project` (`k7m2qx9d/billing`) naming the team of the source project |
| link_type | string | yes | Link type |
| description | string | no | Link description |

**Link types:** depends_on, part_of, calls, shares_data, extends, deployed_with, shares_database, related_to

**Returns:** the created link — `source_project` and `target_project`
(handles) with the `canonical_name` of both, `link_type`, `description`,
`metadata`, `created_by`, `created_at`. Both projects must be in the team of
the source project, and they must differ. A link is named by its two projects
and its type; it has no number.

**Errors:** a target outside that team is not found (404), by handle and by
name alike. A `team/` prefix of a team you are not a member of fails with
`team_not_found` (404), whether that team exists or not; a prefix of another
team of yours fails with `cross_team_link_not_supported` (422). A malformed
target fails with `invalid_project_name` (422): rewrite it as
`<team ID>/<project>` (`k7m2qx9d/billing`), `pers/<project>`, or a name without `/`.
A `link_type` outside the list above is refused with `invalid_relationship`,
the message naming the types to pass; a target that is the source project
itself is refused with `same_project`. Each reads `<code>: <sentence>`, the
code and the sentence the REST `POST /project-links` answers (422 and 400).

### get_project_links

Get cross-project links

```
mcp__conport__get_project_links({
  project: <project>,
  direction: "both"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| direction | string | no | outgoing \| incoming \| both (default: both) |

**Returns:** `outgoing` and `incoming` (each link with `source_project` and
`target_project` (handles) with the `canonical_name` of both, `link_type`,
`description`, `metadata`, `created_by`, `created_at`) plus `total` across both
lists. `source_project`, `target_project` and `link_type` are the address
`unlink_project` takes.

**Errors:** a `direction` outside outgoing, incoming, both is refused with
`invalid_direction: <sentence>`, as the REST `GET /project-links` answers it
(422).

### unlink_project

Delete a cross-project link, named by its two projects and its type

```
mcp__conport__unlink_project({
  project: <project>,
  target_project: "billing",
  link_type: "depends_on"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | The link's source project: its handle or name |
| target_project | string | yes | The project the link points to: its handle, its short name, or `team/project` naming the team of the source project |
| link_type | string | yes | The link's type |

**Returns:** `success: true`, `source_project` and `target_project` (handles)
and `link_type`. An incoming link is deleted from its source project: a link
of that type from `project` to `target_project` that does not exist is refused
with `project_link_not_found`, the message naming the link and pointing to
`get_project_links`. A `link_type` outside the list of `link_project` is
refused with `invalid_relationship`. Each reads `<code>: <sentence>`, the code
the REST `DELETE /project-links` answers (404 and 422). The tool takes no
`link_id`: a link has no number.

---

## Search

### search

Unified search across all project data — and, in any project whose model is
not empty, through the project model too (hits carry `content.via_arch_entity`
or `content.via_arch_scenario`; see live docs `projects/architecture-model`).

Automatically combines:
- **Semantic search** (vector similarity)
- **Full-text search** (FTS)
- **The project model** — in any project whose model is not empty, whether
  its backfill is completed or it began with its model: the documents,
  decisions and epics of the entities and scenarios the query matches, and of
  the entities one and two relations away. Removed and replaced entities give
  no records unless `include_removed` is true; a failure of this source names
  `arch` in `failed_sources`. A project without a model is searched by vector
  and full text alone

Results are merged via **Reciprocal Rank Fusion (RRF)**.

```
mcp__conport__search({
  project: <project>,
  query: "caching performance",
  types: ["decision", "task"],
  limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| query | string | yes | Search query |
| project | string | no | Scope to one project, by handle or name; the search runs in that project's team. Omit to search every project of one team (`team`, or your Private Team) — handy when you don't know where a fact lives |
| types | array | no | Filter by item type. **Singular vocabulary**: `decision`, `task`, `pattern`, `document`, `progress_entry`, `context`, `custom_data`; the cross-reference short forms `progress` and `doc` are accepted as aliases. Values outside it are dropped, so a typo (`tasks`, `docs`) silently narrows the search to nothing |
| limit | integer | no | Max results, capped at 100 (default: 20) |
| team | string | no | Team to act in — `"pers"` or a shared team's ID. Omitted: your Private Team. Working in a project of a shared team: pass the `team.handle` that `init` returned for that project |
| include_removed | boolean | no | Also find the records of removed or replaced parts of the project model — e.g. "what replaced X" (default: false) |

**Returns:** `results` (ranked) and `total`, plus a rendered `_summary`,
`projects_without_model` — the handles of the projects of the search's scope
that hold documents or decisions but no model, except a project whose
backfill is `completed` with no portion (one portion makes the model required
again): they are searched without it, filling it is required, and `_summary`
says so — and
`team` — the team the search ran in (`pers` for your Private Team, otherwise
the shared team's ID). A search never crosses teams: an empty result is about
that team only, so before concluding the knowledge is missing, repeat the
search with the `team` of the project you work in. A `project` that is not a
project of the team the call names is an error (`Project '<project>' not
found`), the same for a project of another team and for one that does not
exist.
Each hit carries:
- `item_type`, `item_id` — the per-project ID, so pair it with `project`;
  a `context` hit has none (`null`) and names its version by
  `content.context_type` and `content.version`; a `custom_data` hit has
  none (`null`) and names its entry by `content.category` and `content.key`
- `project` (the handle) / `project_name` — which project the hit came from
- `content` — the item blob. A hit reached through the project model carries
  `via_arch_entity` (`id`, `name`, `stage`) or `via_arch_scenario` (`id`,
  `name`, `kind`) — the entity or the scenario it came through; decision
  hits are annotated with `currency` (current \| superseded \| deprecated),
  `superseded_by`, `superseded_by_patterns` and `age_days`, by the rule of
  `get_decision`
- `score` — RRF score, `created_at`
- `_source` — only on pattern/decision hits related through a `derived_from`
  edge: `aggregated_pattern` (with `_aggregated_from`) or
  `covered_by_pattern` (with `_pattern_id`)

An empty result set adds `_hint: "knowledge_gap_detected"` with a
`_hint_message` that names the team searched and gives one next step. When
nothing named the team — no `project`, no `team`, and a connection that is
not a team's own address — the search ran in your Private Team by default:
repeat it with the `team` of the project you work in if that project belongs
to another team. Otherwise — save the answer once you have it. Only when the
search itself was healthy.

**Incomplete searches.** Search fuses several sources; if one of them cannot
run, the rest still answer and the reply says so:

- `degraded: true` and `failed_sources` (e.g. `["fts:document"]`) name the
  sources that failed;
- `_summary` ends with `WARNING: search is incomplete — ...`;
- `_hint` is `search_degraded`, not `knowledge_gap_detected`, whether the
  result set is empty or not.

A degraded result set is missing whatever those sources hold, so **a missing
answer does not prove the knowledge base lacks it**. Retry the search; do not
record a new decision or document on the strength of what a degraded search
failed to return.

---

## History & Activity

### recent_activity

Recent activity in the project

```
mcp__conport__recent_activity({
  project: <project>,
  hours: 24,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| hours | integer | no | Over the last N hours (default: 24) |
| limit | integer | no | Max rows **per entity type** (default: 10) — the merged list can be longer |

**Returns:** `activity` — decisions, progress entries, patterns and custom data
merged and sorted by `timestamp` descending, each row `type` + `timestamp` +
a rendered `description`; a custom data row also names its entry by
`category` + `key`. Tasks and documents are not part of this feed.

### item_history

Version history of a specific item. Name the item the way its type is
addressed, and pass nothing else: a decision, progress entry or pattern by
`item_id`; a context version by `context_type` and `version`; a custom data
entry by `category` and `key`.

```
mcp__conport__item_history({
  project: <project>,
  item_type: "decision",
  item_id: 5
})

mcp__conport__item_history({
  project: <project>,
  item_type: "context",
  context_type: "product",
  version: 3
})

mcp__conport__item_history({
  project: <project>,
  item_type: "custom_data",
  category: "ProjectGlossary",
  key: "RAG"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| item_type | string | yes | decision \| progress \| pattern \| custom_data \| context |
| item_id | integer | decision, progress, pattern | The item's number in the project |
| context_type | string | context | product \| active |
| version | integer | context | The context version |
| category | string | custom_data | The entry's category |
| key | string | custom_data | The entry's key |

Any other combination is refused with the arguments to pass for that type.

**Returns:** `item_type`, the item's address as it was passed (`item_id`, or
`context_type` + `version`, or `category` + `key`; a context version or a
custom data entry has no `item_id`) and `history`. Only the current version is
tracked for these types, so `history` holds a single entry (`version` — for a
context, its version — `timestamp`, `changes`, `changed_by`). Real version
chains of contexts live in `context_history`.

---

## Context assembly

Deterministic graph traversals that build a ready-to-read package instead of
making you stitch several reads together.

### assemble_context

Run a registered recipe from a start node.

```
mcp__conport__assemble_context({
  project: <project>,
  recipe: "task_briefing",
  start_id: "task-<id>"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| recipe | string | yes | Registered recipe name — `task_briefing` (starts from a task) or `spec_implementation_status` (starts from a document). `list_context_recipes` is the live list |
| start_id | integer/string | yes | Start node. Prefer the prefix form `"<type>-<id>"` (`"task-<id>"`, `"doc-<id>"`); the wikilink form `"[[task-<id>]]"` works too. A bare integer is the legacy fallback and is resolved as the recipe's own type. Prefixes: `task`, `doc`, `decision`, `pattern`, `progress` |
| format | string | no | `markdown` (default) or `json` |
| depth | integer | no | Override the recipe's own traversal depth. Omit for the recipe default |

**Returns:** `recipe`, `recipe_version`, `start_id`, `format`, `content` (the
rendered markdown, or the structured payload with `format: "json"`) and
`generated_at`.

`task_briefing` also gives the project model of the epic: when the top of the
task's parent chain is an epic (an epic is the top of its own chain, so the
briefing of an epic reads its own documents) and documents linked to the epic
by `clarifies` (in either direction) have their portions in the model, the
payload carries `model_entities` (`id`, `name`, `type`, `stage`, `state`,
`anchors`) — the entities their portions claim, taken together, the active
ones first, then by name, at most 50 — and the markdown a section *Model
entities of the epic's source document*. An empty list means their portions
claim no entity. `model_entities_total` gives how many there are in all, only
when the list is cut past 50. A task without an epic above it, or an epic
without such a document, gets neither key.

**Errors:** an unknown `recipe` name, a `start_id` whose declared type does
not match the recipe (the message names the recipe to use instead), and a
start node that exists in another table (the message names the prefix form to
retry with) or nowhere at all.

### list_context_recipes

List the registered recipes — use it to discover valid `recipe` values.

```
mcp__conport__list_context_recipes()
```

No parameters.

**Returns:** `recipes` — per recipe `name`, `version`, `start_node_type`,
`description`.

### audit_doc_l1_coverage

Check whether a document's claims are already captured in L1 records (decisions,
patterns, authored specs) before archiving it. Read-only — you decide what to
promote.

```
mcp__conport__audit_doc_l1_coverage({
  project: <project>,
  doc_id: 7,
  threshold: 0.7
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| doc_id | integer | yes | Per-project document ID to audit |
| threshold | number | no | Cosine-similarity cutoff for "covered", in [0, 1] (default: 0.7) |
| top_k | integer | no | Matches surfaced per block (default: 3, max 20) |

**Returns:** `doc`, `threshold`, `top_k`, `block_count`, `covered_count`,
`uncovered_count`, `blocks`, plus `recommendation`
(`ready_to_archive` \| `promote_capture_gaps` \| `no_blocks`) and `reason`.

---

## Knowledge-base gaps

Gaps are detected and resolved server-side. A daily pass fixes what the server
can fix on its own and closes what has lost its cause; a gap only a person can
decide reaches the agent as a question in `init`, answered with
`answer_question`. These tools read the gaps and answer the questions — there is
no manual review queue.

### gap_list

List gaps. Defaults to the open ones (`detected`).

```
mcp__conport__gap_list({
  project: <project>,
  category: "coverage"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| category | string | no | structural \| temporal \| coverage \| dependency \| doc_drift \| routine |
| state | string | no | detected \| acknowledged \| dismissed \| resolved. Comma-separated for several (default: `detected`). No gap is in `acknowledged` any more: every acknowledged gap was reopened as `detected`, or closed when its type was retired |
| limit | integer | no | Max results (default: 50) |

**Returns:** `gaps` (`hash`, `category`, `gap_type`, `subject` — `type` and
`id`, the id null for the subject types `project` and `active_context` —
`state`, `details`, `first_detected_at`, `last_detected_at`,
`dismissed_reason`), `total` and `summary`.

### gap_stats

Aggregated counts by state × category plus what was resolved recently.

```
mcp__conport__gap_stats({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `breakdown` (state → category → count), `resolved_last_30d`,
`summary`.

### answer_question

Answer a question from `init`: pass its `id` and the `key` of the option the
user chose. Ask the user first — silence is not an answer, and no call is made
without one.

```
mcp__conport__answer_question({
  project: <project>,
  question_id: "a1b2c3d4e5f6a7b8",
  option: "keep"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| question_id | string | yes | The `id` of a question `init` returned |
| option | string | yes | The `key` of the chosen option |

**Returns:** `question_id`, `option`, `outcome` (`resolved` — the server did
what the option says; `dismissed` — left as it is; `deferred` — asked again
later; `cleared` — what the question was about is gone, nothing was done),
`instruction` (one line to carry out now, for an option you perform yourself)
and `action` (what was recorded).

**Refusals:** `question_closed` — the question is already answered or closed,
go on; `question_not_found`; `unknown_option` — `context.options` lists the
valid keys: ask the user again with them, never pick one yourself;
`epic_not_ready` — the epic gained an open task while it was being closed. An
option that closes a task can also return a refusal of the task cycle (such as
`done_needs_review`); follow its `message`.

---

## Routine cycle

Per-project policy and journal for periodic agent cycles, plus the single-call
briefing a cycle starts from.

### get_agenda

One call that opens a cycle: what woke up, what is ready, what needs
housekeeping, what changed. Pure read. Empty sections are omitted entirely.

```
mcp__conport__get_agenda({
  project: <project>,
  ready_limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| ready_limit | integer | no | Max tasks in `ready_top` (default: 10) |
| delta_hours | integer | no | Window for `activity_delta`, in hours (default: 24) |

**Returns:** `woken_tasks`, `roadmap` (current / next milestone), `epic_tails`
(epics near closing), `ready_top`, `housekeeping` (`stale_in_progress`,
`stale_review` — tasks in REVIEW untouched for over 24 hours, each with `id`,
`title`, `hours_in_review` (hours since the task in REVIEW was last touched, by a journal entry or an edit) — `blocked_too_long`),
`activity_delta` and a one-line `summary` (which counts
"N stale in review"). In a shared team `ready_top`, `epic_tails`,
`woken_tasks`, `stale_in_progress` and `stale_review` hold only the caller's
own and free tasks (an epic another person leads drops out with its
children), and every `blocked_too_long` row carries `assignee`
(`{handle, email, former_member}` or `null`).

### get_routine_config

Read the project's routine policy.

```
mcp__conport__get_routine_config({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** the stored policy, or the defaults with `is_default: true` when the
project has none yet (`enabled` true, `cadence` daily, `max_tasks_per_run` 2,
`priority_threshold` 3, `autonomy_level` 1, `selection` threshold).

### set_routine_config

Set the policy. Partial — omitted fields keep their current value (on the first
call they take the defaults).

```
mcp__conport__set_routine_config({
  project: <project>,
  cadence: "weekly",
  autonomy_level: 2
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| enabled | boolean | no | Whether the periodic cycle runs at all |
| cadence | string | no | `daily` or `weekly` |
| max_tasks_per_run | integer | no | Backlog tasks one run may execute (1-20) |
| priority_threshold | integer | no | The run picks tasks with priority ≤ this (1-5, smaller = more important) |
| autonomy_level | integer | no | `0` agenda + report only, `1` plus housekeeping and briefings, `2` plus executing backlog tasks up to `priority_threshold` |
| selection | string | no | `threshold` (default — any ready task within the priority threshold) or `tagged` (only tasks marked `routine_eligible`, still within the threshold) |

**Returns:** `project` (the handle) plus an echo of exactly the fields you passed — the
post-write verification channel.

### routine_run_start

Open the run journal entry — once, at the start of every cycle, right before
`get_agenda`.

```
mcp__conport__routine_run_start({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `id` (pass it to `routine_run_finish`), `started_at` and
`already_open`. An open run from a crashed cycle is returned with
`already_open: true` instead of an error — finish it (`outcome: "aborted"`) or
keep working under it.

### routine_run_finish

Close the run journal entry — once, at the end of the cycle. Also logs a
progress entry, so do **not** call `log_progress` separately for the finish.

```
mcp__conport__routine_run_finish({
  project: <project>,
  run_id: 7,
  outcome: "completed",
  summary: "Closed two tail epics, returned one stale task to TODO",
  task_ids: [12, 14]
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| run_id | integer | yes | Run id from `routine_run_start` |
| outcome | string | yes | `completed` (did work) \| `empty` (nothing to do) \| `aborted` (stopped early / recovered crash) |
| summary | string | no | One-paragraph summary of the run |
| task_ids | array | no | Per-project IDs of the tasks the run picked up |

**Returns:** `run_id`, `outcome`, `task_ids`. Finishing an already-finished or
unknown run is an error — do not retry it blindly.

### list_routine_runs

The run journal, newest first. An open (running or crashed) run has
`finished_at: null` and no outcome.

```
mcp__conport__list_routine_runs({
  project: <project>,
  limit: 10
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max runs (default: 10) |

**Returns:** `runs` (`id`, `started_at`, `finished_at`, `outcome`, `summary`,
`task_ids`) and `count`.

### get_estimation_stats

Plan/actual calibration — call it **before** estimating new tasks and scale your
gut estimate by the project's historical drift.

```
mcp__conport__get_estimation_stats({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Closed tasks in the sample, freshest first (default: 50) |

**Returns:** `sample_size`, `median_ratio` (actual/plan), `p50_actual_seconds`,
`p90_actual_seconds`, `by_priority` (only priorities with 3+ samples), `recent`
(the sampled tasks with their own ratios) and a readable `summary`.
`sample_size: 0` means no history yet — the ratios come back `null`, so start
setting `estimated_seconds` when creating tasks.

---

## Guardrails

Command conventions and known error solutions. Both are stored as tagged
decisions, so they also show up in `list_decisions` and search.

### add_convention

Record a deny-list rule: this command shape is wrong, use that one instead.

```
mcp__conport__add_convention({
  project: <project>,
  pattern: "^pytest",
  replacement: "uv run pytest",
  reason: "The project runs Python through uv"
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| pattern | string | yes | Regex matched against commands |
| replacement | string | yes | The command to use instead |
| reason | string | yes | Why the convention exists |

**Returns:** `id`, `summary` (`Convention: <reason>`) and `status` (`created`).
Stored as a decision tagged `convention` + `deny-list`, with the rule itself as
JSON in the rationale.

### add_error_solution

Record a known fix for a recurring error signature.

```
mcp__conport__add_error_solution({
  project: <project>,
  error_signature: "ModuleNotFoundError pytest",
  solution: "Run the suite through uv run pytest",
  confidence: 0.9
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| error_signature | string | yes | Normalized error signature |
| solution | string | yes | How to fix it |
| confidence | number | no | How sure the fix is, from 0 to 1 (default: 0.8). Stored with the solution; `list_error_solutions` returns it |

**Returns:** `id`, `summary` (`Error solution: <signature>`) and `status`
(`created`). Stored as a decision tagged `error-solution`, with the solution as
its rationale and the confidence as JSON (`{"confidence": 0.9}`) in its
implementation details. `update_decision(implementation_details=…)` on that
decision overwrites the value, which then reads as `null`.

**Errors:** a `confidence` below 0 or above 1 is refused — pass a number from
0 to 1 — and nothing is stored.

### list_conventions

List the project's conventions.

```
mcp__conport__list_conventions({
  project: <project>
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |

**Returns:** `conventions` (`pattern`, `replacement`, `reason`, `decision_id`)
and `total`.

### list_error_solutions

List the known error solutions, newest first.

```
mcp__conport__list_error_solutions({
  project: <project>,
  limit: 20
})
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| project | string | yes | Project handle or name |
| limit | integer | no | Max results (default: 20) |

**Returns:** `solutions` (`id`, `error_signature`, `solution`, `confidence`,
`tags`) and `total`. A solution added without `confidence` stores 0.8; `null`
marks a solution that stores no value — one recorded before the value was
kept, or a decision tagged `error-solution` by hand.

---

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
| Project model | `arch_submit`, `arch_withdraw`, `arch_source`, `arch_sources`, `arch_names`, `arch_get`, `arch_entity`, `arch_lookup`, `arch_status`, `arch_scenarios`, `arch_scenario`, `arch_backfill`, `project_onboarding` |
| Gaps | `gap_list`, `gap_stats`, `answer_question` |
| Routine cycle | `get_agenda`, `get_routine_config`, `set_routine_config`, `routine_run_start`, `routine_run_finish`, `list_routine_runs`, `get_estimation_stats` |
| Guardrails | `add_convention`, `add_error_solution`, `list_conventions`, `list_error_solutions` |

**Prefix:** `mcp__conport__` (CLI) or `mcp__claude_ai_conport__` (Chat)

---

*Version: ConPort MCP v7.0*
*API: ConPort REST API v2.2*
