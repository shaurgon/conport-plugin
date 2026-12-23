---
name: conport
description: "Use when a repository has .conport.json, a request mentions task-N or asks about a project, you plan tasks, record progress, manage documents or search project information, or project context was compacted, cleared or lost. With MCP, call ConPort init at session start and after context loss. With the CLI alone, read project onboarding first."
metadata:
  version: 28.6.0
---

# ConPort — Start work on a project

> **ConPort stores everything about the project:** tasks, documents, decisions, infrastructure.
> With MCP, load project context with `init`. With the CLI alone, read project onboarding first.
> Search before answering a question about the project.

For `task-N` in a repository with `.conport.json`, open **conport** first,
then **conport-roadmap** for task or release work.

These rules apply every session. Before acting on a topic, use the
**Live docs** table below to find its detailed instructions. Read the
installed file in `references/` first. If it is missing, open the
published copy linked in the table.

### MCP Prefix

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

---

## FIRST ACTION OF THE SESSION

### Step 1: Determine the project name

Resolve the project address by this step before the first call and again
after context loss. Stop if you cannot determine the project.

- **MCP** — Call ConPort `init` at session start (Step 2).
  After context compaction or clearing, or if you cannot see the result of init for this project, call ConPort init before responding.
  A summary of an earlier result does not replace the call. If the hints
  from SessionStart and UserPromptSubmit
  cannot be linked without a `session_id`, call `init` only once for this
  project in the same context.
- **CLI alone** — At session start and after context loss (including compaction
  or clearing), first read `conport api arch onboarding --project <project>`.
  Without a global install, run
  `npx -y conport@^0.17.0 api arch onboarding --project <project>`.
  Skip `init` and its response steps. If `offer` is true and a person is
  present, follow the offer in `references/project-onboarding.md`.

  Repeat this first read if its result is missing. Check `conport api __schema`
  and resource help before other operations. Use the exact name with
  `--project`, e.g. `conport api tasks list --project <project>`.
  Do not simulate MCP or assume the bridge or routine is installed.

With either transport, stop on a failed first call. Show the failure and
follow its prescribed action before continuing. With no shell or no access
to the repository, prepare the required local command for the user and
say you have not run it. Do not claim a local check or a service call succeeded.

The project name is written down explicitly, in this order and nowhere else:

1. a project the user names for this work;
2. `project_name` of the project's settings files — `.conport.local.json` over
   `.conport.json`, both at the root of the project;
3. `CONPORT_PROJECT_NAME` of the agent's process — only when neither file sets
   `project_name`.

Never derive the name from the repository, the working directory or a guess.
The folder `~/.config/conport/` holds only API keys and never names the
project: it belongs to every repository of the user.

`.conport.json` is committed and shared by the team; `.conport.local.json` is
the personal override, kept in `.gitignore`:

```json
{
  "$schema": "https://conport.app/schema/conport.json",
  "project_name": "<project>"
}
```

For a repository that a team works on, `project_name` carries the team ID:
`k7m2qx9d/<project>` (the team ID is on the team's settings page). A bare
`<project>` is a project of the user's own `Private Team` — see `references/teams.md`.
The project's handle (`prk7m2qx9d`) works in any team and survives renames and
moves — prefer it.

**The hook's line — look for it first, in any client.** The plugin's
session-start hook runs in Claude Code and, once the user has trusted it in
`/hooks`, in Codex. It reads the files and prints the
line `ConPort project: <X> (from <.conport.json | .conport.local.json | CONPORT_PROJECT_NAME>)`.
Unless the user named another project for this work, take the
name and its source from that line and pass the name to `init` exactly
as printed. Do not read the files again. In Codex the hook says nothing of
Superpowers: make that check of step 8 below yourself.

Without the line the client decides:

- **Claude Code with the plugin** —
  **No such line — stop.** Do not call `init`. If the hook printed a
  line about the settings (`… — fix it`, `git failed (…)`), show it to the user;
  otherwise ask the user to write `project_name` into `.conport.json` at the root
  of the project (the block above) and to restart the session.
- **Any other client** — Codex whose hook is not trusted yet, Cursor, another
  agent, Claude Code without the plugin. Apply *Without the hook's line* below
  in full and go on. Never wait for the hook to be trusted.

Read `references/settings.md` before acting on any hook diagnostic, old
settings, `CONPORT_PROJECT_ID`, a tool setup prompt or a misplaced root.
Show the line and act only with consent. Do the settings move with the
user before their task. Never repeat the retired variable warning.

**The root line.** When `.conport.json` sets `root` — in a project with one
root as with several — the hook prints a second line, `ConPort root: <root> (from .conport.json)` —
`ConPort root: <handle>:<root> (from .conport.json)` when `project_name` is
the handle. The root is the name after `<handle>:`; pass it to `init` as
`root` (*Step 2*). No `ConPort root:` line — call `init` without `root`. The
root is read from `.conport.json` alone (see `references/roots.md`).

**Without the hook's line** (not in Claude Code with the plugin) — apply the
file rule yourself before the first call. Read `references/settings.md` for the
complete checks and diagnostics.

1. **The root.** Ask git in English, with `LC_ALL=C` before every git command
   of this rule, so its answers read the same under any locale. Run
   `LC_ALL=C git rev-parse --show-toplevel` in the working directory; its answer
   is the root. When git answers `not a git repository`, the root is the
   working directory itself. Any other failure of git — stop: no project is
   set, tell the user what git said. The root of the main worktree is the
   parent of `LC_ALL=C git rev-parse --git-common-dir` when the last part of
   that path is `.git`; otherwise there is none.
2. **The files.** Read `.conport.json` at the root. Read `.conport.local.json`
   at the root; when the root has none, read `.conport.local.json` at the root
   of the main worktree. Look nowhere above the root.
3. **A broken file.** A file that cannot be read, is not valid JSON, holds
   no JSON object, or whose `project_name` is set but is not a non-empty
   string (or carries an API key) means no project: stop, tell the user which
   file to fix — the variable is not read either.
4. **No API key from the files.** A key named `api_key`, `apiKey` or
   `CONPORT_API_KEY` (any case, any level) and any string starting with
   `cport_` are never read and never printed. Tell the user
   `<file> holds an API key: revoke it at https://me.conport.app/dashboard/connect, create a new one and keep it in ~/.config/conport/conport.key`.
5. **The name.** `project_name` of `.conport.local.json` over `.conport.json`,
   trimmed. `CONPORT_PROJECT_NAME` of your process (trimmed; blank is unset) is
   read only when neither file sets `project_name`. From the personal file only
   `project_name`, `plugins.superpowers`, `plugins.codegraph` and `roots` are
   read; `arch`, `units` and `root` are read from `.conport.json` only. No ConPort component
   acts on `units`; a project's own release tools may read it.
6. **Old places.** The old overlay flag is no longer read; every old place only
   sends you to the document. Look at the root for `env.CONPORT_PROJECT_NAME` in
   `.claude/settings.local.json` or `.claude/settings.json` and the key
   `conport` in `.superpowers/config.json` (also at the root of the main
   worktree). Without `.conport.json` and with any of them or with
   `CONPORT_PROJECT_NAME` in your environment — or with `.conport.json` and
   one of them left — read `references/settings.md` and carry out the
   move with the user before the user's task.
7. **No name** — stop, do not call `init`, and ask the user to write
   `project_name` into `.conport.json` (the block above) and restart the agent.
8. **The tools.** Follow the setup checks in `references/settings.md` for
   Superpowers and CodeGraph. Respect a refusal (`false`), otherwise flag
   each missing connection and ask before making changes.
9. **The root of the session.** `root` of `.conport.json` names this
   repository among the roots of the project (see `references/roots.md`):
   pass it to `init` as `root`. Without it, call `init` without `root`. A
   value that is not a root name is a line to the user,
   `.conport.json: root must be a root name: lower-case letters, digits and -, up to 32 characters, not none — fix it`,
   and `init` goes without `root`. A `root` in `.conport.local.json` is not
   read: tell the user
   `remove root from .conport.local.json — the root is set by .conport.json`.
   `roots` of `.conport.local.json` — `{"<root>": "<path>"}`, a path absolute
   or relative to the folder of that file — holds the paths of the other roots
   on this machine, which `npx -y conport@^0.17.0 root path <root>` reads;
   `roots` in `.conport.json` is not read: tell the user
   `roots is read from .conport.local.json only`.

**Claude.ai Chat** — with no local files, use the project named in the
conversation (its handle, `<project>` or `k7m2qx9d/<project>`). If missing, stop and ask for it. Never guess or create one.
Omit unknown local metadata, including `root` and the installed version.

**Superpowers overlay.** Check `plugins.superpowers` at session start
(personal over shared, see `references/overlay-settings.md`). When true,
print `[CONPORT] Superpowers overlay: on` and read the **whole**
`references/superpowers-overlay.md` before brainstorming, writing a spec
or plan, executing a plan or dispatching a subagent. Keep specs and plans
in ConPort. When off, use the bridge for Superpowers imports and finish.

### Step 2: Call init

With MCP, choose `init` by name as described in [MCP Prefix](#mcp-prefix).
This example uses a separate server. Omit unknown optional fields.

```
mcp__conport__init({
  name: "<project_name>",  // the name of step 1 exactly as set, team ID included
  skill_id: "conport",
  skill_version: "<metadata.version from this SKILL.md frontmatter>",  // substitute the real value; never send this placeholder
  client_type: "claude-code",  // or claude-ai / cursor / codex
  root: "<root>",  // the root of step 1; leave it out when step 1 gives none
})
```

`skill_id` / `skill_version` / `client_type` are optional but strongly recommended — they let the server tell you when SKILL.md has been updated upstream so manual installs (Claude.ai project files, hand-copied skills) don't silently drift. Pick `client_type` from the list above; fall back to omitting it if running somewhere else.

**No person at the session → `init(questions=false)`.** A subagent, a scheduled
routine run or any other run nobody answers passes `questions: false`: the
response then carries no questions and none is marked as asked. Ordinary gap
questions can expire. A model vacancy is offered only once per person and
never expires by default. When you dispatch a subagent that works
with ConPort, tell it to call `init(questions=false)`.

Pass the returned handle as `project` on all subsequent project calls,
even if you called with a name.
For multiple repositories read `references/roots.md`. The answer lists
`roots` and selects the named or only `root`. If several exist and none was
set, tell the user to set `root` in this repository's `.conport.json` before
a CLI code call. A selected root puts its debts first and limits
`backlog.top` to that root and tasks with no root.

`init` only finds a project — it never creates one. Each refusal
(`project_not_found`, `project_name_in_other_team`, `team_not_found`,
`invalid_project_name`, `root_not_found`) has one prescribed action — see *Refusals* in `references/teams.md`. Do not answer a refusal by
trying another name.

Stop on refusal. On `project_not_found`, tell the user and call
`create_project` only on their word, then repeat `init`. On
`project_name_in_other_team`, show `candidates` and ask the user to set the
chosen name in `.conport.json`. Never choose or create a second project.
For a missing team ask them to check the team ID and membership. For a bad
name show it and ask them to correct it. Add a missing root from its own
repository only on their word, then repeat `init` with that root.

### After init — MANDATORY:

1. **Print summary:** `[CONPORT] {summary from response}`
2. **Execute instructions** subject to the safeguards below,
   including when an older server tells you to work through all debts.
   `active_context.current_focus` shows your own unsnoozed IN_PROGRESS task
   if any. Still take a task IN_PROGRESS before work. Task changes never
   write shared context. `active_context.project_focus` shows the shared
   direction. Never copy either key back from `init`. Write `current_focus`
   manually only for an agreed change of project direction, including at release.

3. For each present section use the formats in `references/output.md`.
   Read it before reporting. If
   `skill_update_available` is present, put its notice immediately after the
   summary, once per session. Use the security warning when indicated.
   Never compare versions by hand. For a nonzero TODO, IN_PROGRESS or
   REVIEW count show the backlog. In a shared team show `backlog.mine`
   first. In every team print the counts and `backlog.top` with effective
   priorities. Show `in_progress_by_others` with assignees for information
   only. Show `review_tasks` when present and arrange review before new work.
   For `reconciliation.stale_tasks` read `references/backlog-discipline.md`
   and reconcile interrupted work at session start.
4. Print `roadmap` and `epic_tails` when present, omitting missing sections.

5. **If the response carries `questions`** — ask them before starting the user's work. Read `references/questions.md` first. Ask one at a time, show the options and effects, then call `answer_question` for the user's choice. Skip unanswered questions and never answer for the user, even with the default.

   For `model_lead_vacant` there is no default or timeout. `decline` applies
   only to this person. `lead` assigns them in one `answer_question` call,
   without starting backfill. If onboarding is offered too, handle that
   offer first. After acceptance reread `arch_status` and skip a stale
   vacancy. Carry out any returned instruction in this session.
6. For `onboarding` (`state`, `offer`, `lead_is_caller`) read
   `references/project-onboarding.md`. With a person and `onboarding.offer`
   true, offer once. Only after a decline call
   `project_onboarding(project, state='declined')`. Step 0 chooses history
   or the first fill in `references/bootstrap.md`. For `in_progress` the
   lead resumes from the draft. Others must not start another procedure
   and may take over only on the user's word. With `questions=false`
   never start onboarding.
7. Show `routine_suggestion` when present. Offer to accept the suggested
   configuration or dismiss permanently with `set_routine_config`.
   Read `references/routines.md` before configuring a cycle.
8. For `model_lead` report only `debts_total` and the lead's email or handle
   when available. Never fetch assignments from the count, even above five.
   For `arch` print `arch.debts`. Follow `references/model-debts.md` before any
   repair. Only the model lead may reserve a revision with `arch_debt`.
   For an explicit request to lead, check `arch_status` and read
   `references/tools-model.md` before `arch_model_lead`. Confirm a takeover
   for that exact handle. If the holder changes, ask again.
   Without a revision or lease support, report only. Never infer a milestone
   action from readiness. For `arch.backfill.required` read
   `references/model-backfill.md`. Leave approval to a person. While
   onboarding runs, step 8 of that procedure handles the backfill. A run
   without a person leaves required backfill to an interactive session
   and never claims the role. Without confirmed leadership support defer
   backfill. Consent for a task, epic or onboarding takeover never authorizes
   a model takeover or filling the model.
9. Only then start the user's work.

**Save-first.** Save decisions (`sync_decision`) and progress (`log_progress`)
as they happen, not in a batch at the end of the session. The moment a choice is
made or a step is finished, persist it — saving at the end loses rationale and
an interrupted session leaves nothing behind. (Live docs → `core/save-first`.)

Before answering project questions or working with tasks, complete `init` with
MCP or read project onboarding with the CLI alone.
**Ignoring instructions is FORBIDDEN.**

---

## WORKFLOW — When to call which tool

Read the **conport-roadmap** skill and call `list_milestones` first when
taking or handing out work, filing or moving tasks or epics, saying a task
is waiting, closing epics or milestones, discussing release, bump or deploy,
or reporting open work. Read `references/roadmap.md` before choosing a
milestone. Work the current one. Starting later work requires the owner's
explicit decision naming the milestone. For plans, dependencies and the
idea → spec → epic sequence read `references/planning.md` before writing.

### Taking a task and review

Read `references/task-review.md` before taking a task or writing a journal
entry. Take your own work first (`backlog.mine`), then free work. Move it
to IN_PROGRESS before the first ConPort write. A `brief` may come first
while TODO. On a task another person leads, write without taking it unless
your person explicitly directs a takeover. Never settle someone else's work.

For work that needs checking, the implementer writes a `report` or, after
fixes, a `fix` with `add_task_journal_entry`. The entry moves the task to
REVIEW itself. Have someone else read the whole current round
(`list_task_journal` with `include_body=true`, follow every `next_offset`)
and sign the `review` with a different author. A verdict of
`changes_requested` returns the task to IN_PROGRESS for the next round.
Fix the findings together, write a `fix` and get a new review. An
implementer's addendum in REVIEW stays in that round and requires a fresh
`approve` after the latest work. Never rely on an earlier verdict.
On `move_refused`, check the saved entry by ID and follow the move's
refusal before any retry. Do not duplicate the entry.

Close checked work with `update_task` to DONE only after that `approve`.
Work without review can go from IN_PROGRESS to DONE. A `brief` alone
does not bind a task to review. After a `report`, `fix` or `review`, the
review gate still applies on reopening. An epic takes no new journal entries. Give a `resolution` for
DONE or CANCELLED. The close logs progress itself, so never call
`log_progress` separately for it. For `epic_progress` read the `[EPIC]` row
of `references/output.md`, avoid duplicate output and close a ready epic
with its resolution now.

### Epic in its own branch

Read the first two paragraphs of `references/epic.md` before starting or
resuming an epic, and its **Release** item before handoff or merge.
On resume use `npx -y conport@^0.23.0 epic show N -p P` and check unfinished
dispatches before reissuing work. Read `references/dispatch.md` before a
dispatch, review or recovery. For Superpowers use the overlay switch of Step 1.
Before closing an epic and before a release run
`npx -y conport@^0.25.0 task branches -p P` in each root of the epic and go
through its `Needs attention` and `Unclear` rows. Before a release no
`Waiting for a merge` row may name an epic of the milestone being released.

In a terminal of Orca, `npx -y conport@^0.24.0 orca idea|proposal|spec|epic|task`
starts an agent on a row as the ConPort SDD panel does, and `orca taken` shows
what is taken. Repeat a refused start with `--again` only on the person's word.

## BACKLOG DISCIPLINE

Read `references/backlog-discipline.md` before acting on a finding,
assigning work, growing an epic or reporting progress. A finding inside the epic's goal
goes to its fix round immediately. Send work outside the goal to the release's
tails epic. Check the `assignee` before any take or reassignment.
A new task in a planned epic requires work no plan task or fix round can
hold, the person's explicit approval and a description starting with
`Why not a fix round:`. On `epic_growth_ceiling`, take one action: execute the call in `suggestions[].call`.

File a Bug (`kind='bug'`) only for a confirmed behaviour defect found outside the fix rounds of an epic that has a plan; new work is `kind='task'`.
An open Bug goes first among the children of its epic and nowhere else.
For parent changes, promotions or refusals read `references/task-hierarchy.md`.
A change to behaviour a spec describes changes that spec in the same task.

## CHECKLIST

- [ ] No project → stopped and asked for `project_name` in `.conport.json`?
- [ ] Loaded the project for this context and asked outstanding questions before work?
- [ ] Checked ownership, milestone order and the latest journal round before writing?
- [ ] Before handoff and again before merge, checked the separate branch and every earlier release point in each root? Read `references/checklist.md` and **Release** in **conport-roadmap** before either action.
- [ ] Verified every write and recorded decisions and progress?

## Common actions

Use `search` before answering a project question. Scope it to the project.
Read `references/knowledge.md` before recording knowledge or selecting a
search mode. Save each decision with `sync_decision` and each step with
`log_progress` as it happens. For design decisions or model hits read
`references/model-search.md`. After each write compare the returned fields
with those you sent. For a slim echo, mismatch or contamination read
`references/verification.md` before retrying. Restate a missing field on
retry. If it is lost again, flag the mismatch to the user.

Read `references/documents.md` before editing a document. Edit narrowly
with block tools and never rewrite a spec's claims. On plan import and
document changes read **PROJECT MODEL** in `references/project-model.md`
before submitting or updating the portion. For behaviour read
`references/scenarios.md`, for document review `references/model-review.md`.

## CROSS-REFERENCE FORMAT (canonical grammar)

Every reference to another ConPort item — in `summary`, `rationale`,
`description`, document body, commit messages — uses the canonical form
`<type>-<number>`. In the examples below `<id>` stands for the item's own
number — write the digits, without the angle brackets.

**Type vocabulary (lowercase):** `decision`, `task`, `doc`, `pattern`,
`progress`. No aliases (no `document`, no `tasks`, no `dec`).

**Forms accepted by the parser:**
- Plain prose: `decision-<id>`, `task-<id>`, `doc-<id>`.
- Wikilink: `[[decision-<id>]]`, `[[task-<id>]]`, `[[doc-<id>]]` — preferred inside
  document bodies; the autolinker reifies them as item-graph edges.
- Block anchor (documents only): `[[doc-<id>#<block_ulid>]]` — link to a
  specific block (Wave 6).

**Anti-patterns** (silently break tag/graph navigation):

| ❌ Don't write | ✅ Write |
|---|---|
| `decision #<id>` (typed legacy with `#`) | `decision-<id>` |
| `Task #<a>, #<b>, #<c>` (untyped continuation) | `task-<a>, task-<b>, task-<c>` |
| `#<id>` (untyped, ambiguous) | `decision-<id>` (or the correct type) |
| `decision #<old id>` (pre-migration global id) | drop — autolinker can't resolve; cite the new per-project id |

**Microcheck (extends POST-WRITE VERIFICATION):**
Before the write call, scan your `summary` / `rationale` / `description`
payload for `#\d+`. If you find one:
1. Replace with `<type>-<number>` if you know the type.
2. Untyped or pre-migration id → either drop, or flag explicitly ("legacy id
   #N, not resolvable") so a reader knows it's intentional, not an oversight.

The parser currently accepts both legacy `#N` and canonical `<type>-N` so
older corpus stays linked; emit canonical-only in new writes.

---

## MCP ERROR HANDLING

On an `Invalid arguments for tool` error:

1. **READ `path`** — the name of the broken parameter
2. **READ `expected`** — the required type
3. **FIX ONLY THAT PARAMETER**
4. **DO NOT TOUCH OTHER PARAMETERS**

| `path` | Fix |
|--------|-----|
| `task_id` | `"4"` → `4` |
| `tags` | `"tag"` → `["tag"]` |
| `priority` | `"3"` → `3` |

A refusal that does not say what to do, or whose action did not help after you
took it → file a report: *REPORTING TO THE SERVICE DEVELOPERS*.

---

Follow one prescribed action for each error, keeping all other parameters.
When there are alternatives, apply their conditions before choosing. Never
invent a workaround. Read `references/service-reports.md` before reporting
an unresolved refusal. Remove project data and secrets. Show the title and
body and get the user's consent before posting or commenting. With no
person present, record it only in the run's summary and never post.

## Live docs

Read the installed reference for the topic. Without that file, open its published copy.

Do this **before acting**, reading only that page and its required
dependencies. Prefer the installed text when editions differ. The action
of the current refusal takes priority. If you cannot carry it out, stop the
dependent operation and name the discrepancy. If neither source is available,
ask for the page and defer the dependent write. Local files work offline.
They do not give access to a disconnected service.

Public index: **https://conport.app/llms.txt**. Resolve its paths from
https://conport.app. Without web fetch use `conport docs <topic>` online.
Run `conport docs` for the index,
`npx -y conport@^0.24.0 docs --search backfill` to search it, or
`conport docs projects/skills/conport/references/model-backfill` for one page. For a missing tool group follow the connection's profile
instruction and see the **Tool profiles** row in the Topic table below.
For a tool's parameters use `references/command_list.md` and open only
the group containing its section. For a procedure read its topic first,
e.g. read the refusal page for `portion_rejected` before retrying.

Use the local path from this skill directory. For the published address,
append the last column to **https://conport.app/docs/projects/skills/conport/**.

| Signal | Before the operation | Local path | Published path |
|---|---|---|---|
| The release epic is frozen at the version bump, reconciliation.stale_tasks, task_assigned_to_other, assignee_not_member, BACKLOG DISCIPLINE, epic growth, finding, epic_growth_ceiling, release boundary, another person’s task | Read Backlog discipline in full | `references/backlog-discipline.md` | `references/backlog-discipline.md` |
| the first fill of the conport skill, bootstrap, first fill | Read Bootstrapping a fresh ConPort project | `references/bootstrap.md` | `references/bootstrap.md` |
| CHECKLIST | Read ConPort session checks | `references/checklist.md` | `references/checklist.md` |
| Call format, Quick Reference, tool_profile, MCP tools | Read ConPort MCP Tools Reference | `references/command_list.md` | `references/command_list.md` |
| start_id, gap_list, recipe, gaps | Read Choosing a recipe or inspecting gaps | `references/context-recipes.md` | `references/context-recipes.md` |
| dispatch, Orca, handoff | Read Dispatch from the journal | `references/dispatch.md` | `references/dispatch.md` |
| callout | Read Documentation Graph — agent reference | `references/documentation_graph.md` | `references/documentation_graph.md` |
| update_block, block_joins_list, block_edit_changes_blocks, change_kind, narrow edit, spec amendment, similar_documents | Read Documentation | `references/documents.md` | `references/documents.md` |
| Epic in its own branch, Release, epic show | Read Epic in its own branch | `references/epic.md` | `references/epic.md` |
| include_removed, sync_decision, log_progress, Save-first, patterns | Read Project knowledge | `references/knowledge.md` | `references/knowledge.md` |
| arch.backfill.required, projects_without_model, arch.backfill.state, backfill_not_started, backfill_not_ready, backfill_required | Read Filling the model of an existing project | `references/model-backfill.md` | `references/model-backfill.md` |
| code:, arch check | Read Code portions and anchor checks | `references/model-code.md` | `references/model-code.md` |
| arch.debts, model_lead, model_debt_lease_lost, model_debt_changed, model_debt_busy | Read Acting on model debts | `references/model-debts.md` | `references/model-debts.md` |
| portion_rejected, portion_invalid | Read When a portion is refused | `references/model-refusals.md` | `references/model-refusals.md` |
| arch review-input | Read Reviewing a document portion | `references/model-review.md` | `references/model-review.md` |
| via_arch_entity, unknown_entities, via_arch_scenario, entities_error, too_many_entities | Read Decisions and model search | `references/model-search.md` | `references/model-search.md` |
| [EPIC], skill_update_available, backlog.top, backlog.mine, in_progress_by_others, roadmap, epic_tails, epic_progress, OUTPUT FORMAT, citation_check | Read Reporting results | `references/output.md` | `references/output.md` |
| Superpowers overlay | Read Superpowers overlay | `references/overlay-settings.md` | `references/overlay-settings.md` |
| Planning, plan import | Read Planning tasks and milestones | `references/planning.md` | `references/planning.md` |
| PROJECT MODEL, import spec, change document, model_portion | Read PROJECT MODEL | `references/project-model.md` | `references/project-model.md` |
| onboarding.offer, onboarding in_progress, lead_is_caller, onboarding_in_progress_elsewhere, backfill_not_completed, onboarding_not_ready, onboarding_transition_refused, product_context_empty, offer, CLI onboarding, Step 0, onboarding history, onboarding REST, Several repositories | Read Onboarding an existing project | `references/project-onboarding.md` | `references/project-onboarding.md` |
| questions, question_closed, unknown_option, question_not_found, Questions in init, answer_question refusal, cancelled_epic_portion, model_lead_vacant | Read Questions for the user | `references/questions.md` | `references/questions.md` |
| Roadmap discipline, milestone, milestone_not_ready | Read Roadmap discipline | `references/roadmap.md` | `references/roadmap.md` |
| root, root_not_found, root_required, code_address_needs_root, anchor_root_missing, anchor_root_foreign, root_in_use, root_exists, invalid_root_name, root_on_epic, root_repo_mismatch, root_adopt_required, invalid_fingerprint | Read Choosing the repository | `references/roots.md` | `references/roots.md` |
| get_agenda, routine_suggestion, routine | Read Periodic backlog cycles | `references/routines.md` | `references/routines.md` |
| behaviour, change behaviour, scenario | Read Behaviour in a portion | `references/scenarios.md` | `references/scenarios.md` |
| REPORTING TO THE SERVICE DEVELOPERS, unresolved refusal, service report | Read Reporting a service problem | `references/service-reports.md` | `references/service-reports.md` |
| settings, project-settings, old settings, Remove the old places, Roll back settings, tool setup, CONPORT_PROJECT_ID, .conport.json | Read Project Settings in .conport.json | `references/settings.md` | `references/settings.md` |
| overlay, plugins.superpowers, [CONPORT] Superpowers overlay: on | Read ConPort Superpowers overlay | `references/superpowers-overlay.md` | `references/superpowers-overlay.md` |
| spec_required, parent_not_epic, epic_not_ready | Read Task Hierarchy (2 Levels, Schema-Enforced) | `references/task-hierarchy.md` | `references/task-hierarchy.md` |
| review_tasks, move_refused, journal_on_epic, journal_task_closed, journal_kind_not_allowed, invalid_verdict, reviewer_is_author, addendum_by_reviewer, review_from_in_progress_only, review_on_epic, review_needs_report, done_needs_review, done_needs_approval, done_needs_resolution, return_needs_review, review_exit_not_allowed, taking a task, assignee, take_over, addendum, changes_requested, review, report, fix | Read Task review and journal | `references/task-review.md` | `references/task-review.md` |
| project_not_found, project_name_in_other_team, teams, transfer, team_not_found, invalid_project_name, invalid_team_id, team_context_conflict, cross_team_link_not_supported, team refusals, TEAMS | Read Team addresses and membership | `references/teams.md` | `references/teams.md` |
| get_block_backlinks, add_document, update_document, list_blocks, get_block, insert_block, delete_block, list_documents, get_document, get_semantically_related_blocks, delete_document, conport history, update_block parameters | Read Documents and Git history | `references/tools-documents.md` | `references/tools-documents.md` |
| log_pattern, update_pattern, list_patterns, link_items, get_linked, link_project, get_project_links, unlink_project, search, recent_activity, item_history, conport item-history, assemble_context, list_context_recipes, audit_doc_l1_coverage, gap_stats, answer_question, get_routine_config, set_routine_config, routine_run_start, routine_run_finish, list_routine_runs, get_estimation_stats, add_convention, add_error_solution, list_conventions, list_error_solutions, gap_list parameters, get_agenda parameters | Read Patterns, links, search, history, context assembly, gaps, routines and guardrails | `references/tools-knowledge.md` | `references/tools-knowledge.md` |
| source_malformed, portion_not_found, arch_submit, arch_withdraw, arch_source, arch_sources, arch_names, arch_get, arch_entity, arch_lookup, arch_status, arch_scenarios, arch_scenario, arch_model_lead, arch_debt, arch_backfill, project_onboarding, Project model | Read Project model tools | `references/tools-model.md` | `references/tools-model.md` |
| init, create_project, list_projects, project_roots, add_project_root, rename_project_root, rebind_project_root, remove_project_root, update_product_context, update_active_context, context_history, update_decision, deprecate_decision, reactivate_decision, list_decisions, get_decision, delete_decision, update_progress, list_progress, delete_progress, sync_decision parameters, log_progress parameters | Read Sessions, roots, context, decisions and progress | `references/tools-session.md` | `references/tools-session.md` |
| add_task, update_task, list_tasks, get_task, add_task_dep, delete_task, add_linked_task, list_team_members, add_task_journal_entry, list_task_journal, get_task_journal_entry, add_milestone, update_milestone, list_milestones | Read Tasks and milestones | `references/tools-tasks.md` | `references/tools-tasks.md` |
| POST-WRITE VERIFICATION, mcp_payload_contaminated, slim echo | Read Checking the result of a write | `references/verification.md` | `references/verification.md` |

Open the installed skill for its procedure, or its published start page.

- Tasks and releases — **conport-roadmap**, https://conport.app/docs/projects/skills/conport-roadmap/start.md
- Superpowers import and finish — **superpowers-conport**, https://conport.app/docs/projects/skills/superpowers-conport/start.md
- Before a periodic cycle — **conport-routine**, https://conport.app/docs/projects/skills/conport-routine/start.md

The following index paths also work with the docs command.

| Topic | Page |
|---|---|
| Save-first discipline | `core/save-first` |
| Knowledge-graph model (item links + the project model) | `core/graph-model` |
| Cross-reference grammar | `core/cross-references` |
| Documentation-graph callouts (full reference) | `core/documentation-callouts` |
| Post-write verification / slim responses | `core/post-write-verification` |
| `assemble_context` recipes | `projects/context-recipes` |
| Knowledge-base gaps | `projects/gaps` |
| Spec append-only invariant | `projects/spec-append-only` |
| Block-level document model | `projects/block-model` |
| Task hierarchy, the review cycle and the task journal | `projects/task-hierarchy` |
| Roadmap milestones | `projects/roadmap` |
| Full per-tool parameter reference | `projects/tool-reference` |
| Tool profiles — a connection that lists only some tool groups | `projects/tool-profiles` |
| The project model — portions, reviews, views, debts | `projects/architecture-model` |
| Connecting an existing project — its state, `conport history` and the routes | `projects/project-onboarding` |

**Local references** (shipped with the skill): `references/command_list.md`
(full MCP tool API), `references/documentation_graph.md` (long-form callout
reference), `references/project-onboarding.md` (onboarding a project with a
history of git), `references/bootstrap.md` (the first fill of a project
without one), `references/backlog-discipline.md` (the backlog rules in full).
