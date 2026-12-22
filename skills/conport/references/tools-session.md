# Sessions, roots, context, decisions and progress

See [Call format](command_list.md#call-format) for the tool prefix and the difference between **Refusals** and **Errors**.

## Session

The full project-tool surface, grouped by domain. Most items are addressed by
their **per-project sequential ID** (`task_id`, `decision_id`, `document_id`,
`pattern_id`, `progress_id`). The project is named by one parameter, `project`:
the project's **handle** (`pr` and 8 characters, e.g. `prk7m2qx9d` — fixed for
the project's life, through renames and moves between teams) or its address by
name (`<team handle>/<name>`, `pers/<name>`, or a bare name — looked up in
your Private Team, or in the team the call names). When the call names a team,
the project is looked up only inside it. When it names none, a handle runs in
the team that owns the project if you are a member of it, and is not found
otherwise. A string of digits addresses nothing: it is answered like a project
that does not exist. Every row a tool returns names its project by `project`,
the handle.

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
| client_type | string | no | Calling environment: `claude-code` \| `claude-ai` \| `codex` \| `cursor` \| `openclaw` \| `mcporter` \| `paperclip`. Picks the install-guide URL of an update notice |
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
(`current_focus`, `project_focus`, `open_questions` when present), `recent_progress` (last 5 `log_progress`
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
reviewed before taking new work". `backlog.top` rows carry `milestone_id` and the
current milestone's rows float up.

**Personal focus.** `active_context.current_focus` shows `task-N — title`
for the caller's most recently started or assigned unsnoozed IN_PROGRESS
task across all roots and levels. A private owner also sees unassigned work.
A takeover counts even without a status change. Edits and renewals do not.
Only this personal value can appear in the summary. Without a task, user
or successful lookup, omit it. `active_context.project_focus` holds the
saved shared `current_focus` when present. Never copy either key back.

**Model.** The model lead receives `arch` with `backfill`, `total` and
up to five free `debts` (`kind`, `subject`, `root`, `revision`, `detail`,
`action`). Shared leads also see `lead` and `lead_is_caller=true`.
The private owner leads implicitly. The count includes busy rows after
folding, so the list can be empty. Reserve with [arch_debt](tools-model.md#arch_debt)
before acting. `arch.backfill.required` flags documents or decisions
without a model, except after an empty completed backfill. Prompt only
with a person and supported tools outside ongoing onboarding or backfill.

Other members receive `model_lead` with `debts_total` and `lead` (a card
with `handle`, `email`, `former_member` or null for a vacancy). Report
the count and email or handle only, even above five. A service caller
gets only the count. Both sections can be absent, including on read failure.
`onboarding` independently gives `state`, `offer` and `lead_is_caller`
when offered or started. With a person, all clients except Claude.ai can
get an onboarding line in `instructions` with an offer, a resume prompt
or notice that someone else leads onboarding.

**Milestones.** Everyone can see `roadmap.current.ready_to_close`.
Only the lead gets `roadmap.current.close_action` when ready. An ordinary
milestone requires [protected closure](tools-tasks.md#update_milestone).
For a release only interactive `init` can prompt the agent to ask the owner
whether it shipped. `questions=false` suppresses human prompts.

**Backlog.** Top-5 excludes subtasks of active epics so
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

The five most recent decisions in `recent_decisions.decisions[]` carry the
brief `citation_check` described under `get_decision`, even with
`questions=false`. The check leaves the order and total unchanged.

**`questions`.** Knowledge-base gaps are resolved by the server's daily pass; a gap only a person can decide becomes a question.
Each one carries `id`, `gap_type`, `text` (English, with the names filled in),
`options` (2–3, each `key`, `label` and `effect` — what the server does on that
answer) and `default`. For `model_lead_vacant` ignore that field. The offer
is personal, once per vacancy, without a timer or automatic answer.
Ask the user each
one, in their language, before the work starts, and pass the choice to
`answer_question`; a question left unanswered gets no call. An ordinary gap handed
out twice without an answer is settled by its default. For a stale open
question, see *answer_question* before asking about removal.

For `gap_type=cancelled_epic_portion`, `questions[]` groups cancelled epics
into one question per spec with a model portion. Specs already marked
`history` or `none` are excluded. A linked DONE or IN_PROGRESS epic protects
the portion, as does a TODO, BLOCKED or PARKED epic linked after the last
cancellation or with uncertain timing. Cancellation alone changes nothing.
Explain the effects under `answer_question` before asking. Onboarding
inventory and `questions=false` suppress this question.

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

| Tool | Required params | Notes |
|---|---|---|
| `init` | `name` | Load a project by handle or name. The caller sees personal `current_focus`, shared `project_focus` and, when applicable, either `arch` for the lead or informational `model_lead`. `onboarding` has its own `state`, `offer` and `lead_is_caller`. Use `questions=false` unattended. See the fields and filters above for backlog, roots, review and roadmap. |

See [gaps](https://conport.app/docs/projects/gaps.md), [roadmap](https://conport.app/docs/projects/roadmap.md), [project model](https://conport.app/docs/projects/architecture-model.md), [project onboarding](./project-onboarding.md) and [task hierarchy](https://conport.app/docs/projects/task-hierarchy.md) for the corresponding parts of the `init` response.

Follow **`questions`** in this section. Call [answer_question](tools-knowledge.md#answer_question) only for a choice the user made.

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

| Tool | Required params | Notes |
|---|---|---|
| `list_projects` | — | The projects of your active teams, or of the team specified by `team`, each with its `handle`; `limit`/`offset`. How an agent discovers project handles |

## Roots

The roots of a project whose product lives in several repositories, one root
per repository (see *Roots* on the architecture-model page and the
project-settings page). A project has no root, one root or several; a root is
named by its name, and `id` is its number inside the project. A refusal
answers `{error, message, context}` with its one action. The tools belong to
the group `projects` of the tool profiles; the CLI runs them as
`npx -y conport@^0.17.0 root list | add | rename | remove` and
`npx -y conport@^0.18.0 root rebind`, and
`npx -y conport@^0.17.0 root path <name>` finds a root on this machine.

See [Roots](https://conport.app/docs/projects/architecture-model.md#roots) and [project settings](https://conport.app/docs/projects/project-settings.md) for repository configuration.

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

| Tool | Required params | Notes |
|---|---|---|
| `project_roots` | — | The roots of the project, each with `id` and `name`; an empty list for a project without roots |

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

| Tool | Required params | Notes |
|---|---|---|
| `add_project_root` | `name` | A root: lower-case letters, digits and `-`, up to 32 characters, not `none` (else `invalid_root_name`); a taken name is `root_exists`. `fingerprint` — the hash of the root commit of its repository, bound to the root (a repository already bound to another root is `root_repo_mismatch`; an empty one or one longer than 64 characters is `invalid_fingerprint`); `no_fingerprint=true` adds it unbound. The first root of a project with `code` portions takes over every code source, anchor check and `path`/`symbol` anchor, and only with `adopt=true` — else `root_adopt_required` with `{labels, anchors}` in `context`. The second and later roots come empty |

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

| Tool | Required params | Notes |
|---|---|---|
| `rename_project_root` | `name`, `new_name` | The addresses `code:<root>:…` follow the new name; sources, anchors and tasks keep the root by its number: nothing else changes. `root_not_found`, `root_exists`, `invalid_root_name`. The `.conport.json` of the repository is edited by a person |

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

| Tool | Required params | Notes |
|---|---|---|
| `rebind_project_root` | `name`, `fingerprint` | Binds the root to `fingerprint` — the hash of the root commit of another repository — and turns its check on, a root added with `no_fingerprint=true` too; `fingerprint: null` unbinds the root, and the next call from a full clone of its repository binds it. Sources, checks, anchors and tasks keep the root: only the binding changes. A fingerprint another root holds is `root_repo_mismatch` naming that root; `root_not_found`, `invalid_fingerprint`. From the repository: `npx -y conport@^0.18.0 root rebind <name>` (`--clear` unbinds) |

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

| Tool | Required params | Notes |
|---|---|---|
| `remove_project_root` | `name` | The only root: its name is taken off the code sources, checks, anchors and tasks, and the project has no roots again. One of several: refused `root_in_use` while code sources, tasks or anchors of document portions name it; its anchor checks go with it |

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

| Tool | Required params | Notes |
|---|---|---|
| `update_product_context` | `field`, `value` | `field`: vision \| goals \| features \| architecture \| tech_stack \| constraints |

### update_active_context

Manually change one shared field. Write `current_focus` only for an agreed
change in project direction, including at release. Task status and assignment
never write this field. Context history and REST retain its stored name.
Never write either focus key back from `init`.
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

| Tool | Required params | Notes |
|---|---|---|
| `update_active_context` | `field`, `value` | Manual shared `current_focus` or `open_questions`. |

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

| Tool | Required params | Notes |
|---|---|---|
| `context_history` | `context_type` | "product" or "active"; `limit` optional |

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

| Tool | Required params | Notes |
|---|---|---|
| `sync_decision` | `summary` | `rationale` (≤2000 chars, string or object), `tags` optional. `entities` optional — the names of the project-model entities the decision is about, at most 50 (over that: `too_many_entities`, nothing written); each name or alias links the decision to its entity, and the answer adds `linked_entities` and `unknown_entities` (names the model does not have — they refuse nothing). Triggers background pattern-emergence check. |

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

| Tool | Required params | Notes |
|---|---|---|
| `update_decision` | `decision_id` | Amend / re-tag — partial update, but `tags` replaces the existing list wholesale. `entities` links the decision to more entities of the project model, as in `sync_decision`; it adds links and removes none |

### deprecate_decision

Retire a decision whose premise no longer holds and that has **no**
replacement — sets `currency` to `deprecated`. When there *is* a replacement,
create the new decision instead and connect the two with
`link_items` using `relationship: "supersedes"`. That path annotates the old one
as `superseded` and keeps the trail readable.

**Consent for a current decision**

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
(`deprecated`), `previous_currency`, `deprecated_at`, `deprecation_reason`,
`author`, `author_state` and `author_is_caller`.

**Refusals:** `not_found` for an unknown decision, `invalid_request` when
`reason` is empty.

| Tool | Required params | Notes |
|---|---|---|
| `deprecate_decision` | `decision_id`, `reason` | Check consent above. Retire a decision with no replacement. Returns `previous_currency`, `currency` (`deprecated`) and creator fields. If there IS a replacement, link the new one with `link_items(relationship="supersedes")` instead |

For a replacement, pass `relationship: "supersedes"` to [link_items](tools-knowledge.md#link_items). The returned edge calls this field `link_type`.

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
`currency`, `deprecated_at` (now `null`), `author`, `author_state` and
`author_is_caller`. Name the affected creator. Check consent again before
retiring or superseding a reactivated decision.

**Refusals:** `not_found` for an unknown decision.

| Tool | Required params | Notes |
|---|---|---|
| `reactivate_decision` | `decision_id` | Clear the deprecation marker. Returns the recomputed `currency` and creator fields |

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
| only_current | boolean | no | Drop superseded and deprecated decisions (default: false) |

**Returns:** `decisions` (newest first — `id`, `summary`, `rationale`,
`implementation_details`, `tags`, `source`, `extracted_from_progress_id`,
`deprecated_at`, `deprecation_reason`, timestamps, plus the lifecycle
annotation `currency` / `superseded_by` / `superseded_by_patterns` /
`age_days`) and `total`. Decisions absorbed into a pattern are left out;
`only_current` filters after the count, so `total` still reports the
pre-filter number. Each row in `decisions[]` includes the brief `citation_check`
described under `get_decision`. The check leaves pagination unchanged.

**Refusals:** `invalid_source` for a `source` value outside the vocabulary.

| Tool | Required params | Notes |
|---|---|---|
| `list_decisions` | — | `tags`, `limit`, `offset`, `source` (`manual` \| `progress_extraction`), `only_current` (drop superseded/deprecated) optional |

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

**Before citing.** Read the full `citation_check` at the root of `get_decision`.
The check also appears on retired decisions. Follow explicit replacements
first and read the reason for retirement. A `derived_from` link alone leaves
`currency` unchanged. Even a current decision can contain a dated observation.

Each entry in `candidates` gives a `kind`, project-local `ref`, short `reason`,
UTC time `at` and its `date_basis`. Check which event the date describes.
For example, `anchor_checked` dates a check and `task_completed` dates work.
Neither establishes a release date. A null date is unknown.
`source` and `block` locate the evidence when available. Resolve an entity
reference with `arch_entity`. Its `epic_state` describes the source document
(`done`, `open`, `cancelled`, `unknown`, or null for code alone). Check for a
successor in `replaced_by` or a checked snapshot in `root` and `commit` where
applicable. A semantic match includes `similarity`.

| Evidence | Values of `kind` |
|---|---|
| Later decision | `decision_mention`, `decision_similar` |
| Model or anchor check | `entity_removed`, `entity_replaced`, `entity_changed`, `entity_built` |
| Closed task or progress | `task_closed`, `progress_mention`, `task_similar`, `progress_similar` |

By default the check selects up to eleven candidates from explicit mentions,
entity changes and similar records. It reserves up to three similar decisions
within 180 days and four later completed tasks or progress entries combined.
Read the evidence behind each relevant reference for the exact claim.
Removal may implement the decision. An open or cancelled epic shows intent.
Even for a completed epic, verify implementation and release separately.

- `message` says `Verify before citing` with candidates or `No evidence found`
  without them. An incomplete check appends ` · Check incomplete` to the first
  message or replaces the second with `Check incomplete`.
- `unavailable` lists `decision_time` (unknown decision date), `budget` (time
  ran out), `lookup` (a source failed) or `disabled` (checking is off, no
  candidates). Any of these or a limit on the calculation (`truncated=true`
  in the full check) makes the check incomplete.
- `info` lists missing context only. The codes are `model_link` (entity link),
  `embedding` (usable vector), `anchor_history` (comparable checks) and
  `source_block` (original block). These alone leave the message unchanged.

The brief `citation_check` keeps `message`, `unavailable` and `info`.
`count` gives the number of selected candidates. `refs` lists at most the
first three without reasons. Shortening this list sets `truncated=true` without
changing the message. Open `get_decision` in the result's project for the
reasons and remaining links. If evidence is missing or incomplete, search for
the claim in later decisions, tasks and progress. Qualify or omit any claim
you cannot verify.

| Tool | Required params | Notes |
|---|---|---|
| `get_decision` | `decision_id` | Full body, tags, currency and creator. Read before editing, retiring or replacing |

`author` is the creator's current card (`handle`, `email`, `former_member`).
`author_is_caller` compares people across keys. Both are null when
`author_state` is not `user`. Before retiring or replacing this decision
apply the consent table under `deprecate_decision`. Use `item_history` for
later edits, renewed currency or deletions. Follow pages or assemble parts.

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

| Tool | Required params | Notes |
|---|---|---|
| `delete_decision` | `decision_id` | — |

---

## Progress (Activity Log)

Progress entries are a pure activity log without workflow statuses.
For tasks with statuses, use **Tasks**.

For task status changes, see [update_task](tools-tasks.md#update_task).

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

| Tool | Required params | Notes |
|---|---|---|
| `log_progress` | `description` | `title`, `parent_id` (threading), `linked_item_type`/`linked_item_id` optional — given together or not at all, the type one of `task`, `decision`, `pattern`, `progress`, `doc` (or `document`), `routine_run`, and the pair naming an existing item of this project; anything else is refused. Do **not** call separately when closing a task — that's auto-logged from `resolution`. |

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

| Tool | Required params | Notes |
|---|---|---|
| `update_progress` | `progress_id` | `title`, `description` |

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

| Tool | Required params | Notes |
|---|---|---|
| `list_progress` | — | `limit`, `offset` |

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

| Tool | Required params | Notes |
|---|---|---|
| `delete_progress` | `progress_id` | — |

---

[Call format and tool index](command_list.md#call-format)
