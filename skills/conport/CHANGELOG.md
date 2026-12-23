# conport changelog

## 28.6.0

- `conport task branches` compares the statuses of tasks with the local git
  branches named after them and shows what needs a look, what is unclear, what
  waits for a merge, with its epic and milestone, and which working copies belong
  to closed tasks. It only reads. The skill runs it before closing an epic and
  before a release, and there checks that no epic of the milestone still waits.
- The skill searches the docs with `npx -y conport@^0.24.0 docs --search`: an
  older CLI looks for the whole phrase and misses pages that hold every word.

## 28.5.0

- Cursor and Codex now use only `plugins.superpowers` for overlay setup.
  The old `conport.superpowers` switch in `.superpowers/config.json` only prompts migration.
- Codex installs ConPort as a plugin: `codex plugin marketplace add shaurgon/conport-plugin`,
  `codex plugin add conport@conport-plugin`, then `codex mcp login conport`. It brings
  the skills, the MCP server and one session-start hook that names the project.
  Codex runs the hook after you review it in `/hooks`; without it the skill reads
  `.conport.json` itself. Remove skill copies you installed by hand.
- Step 1 of the skill goes by the `ConPort project:` line, not by the name of the
  client. Without the line only Claude Code with the plugin stops; any other
  client applies the file rule.
- The Cursor manifest sets empty hooks, so Cursor no longer picks up the hooks of
  Claude Code. The install guide names the client's new name, Grok Build.
- A project transfer refused with `project_busy` says what to do: wait 5 seconds
  and repeat the same request with the same `Idempotency-Key`. The interval is in
  `context.retry_after_seconds` and the `Retry-After` header.
- The skill names `conport orca`: from a terminal of Orca it starts an agent on an
  idea, a proposal, a spec, an epic or a task, and `orca taken` shows what is
  taken. The ConPort SDD panel starts its agents with the same commands.

## 28.4.0

- Agents distinguish personal task focus from the project's manual focus,
  ask separately about model leadership and backfill, and reserve debt repairs
  through review and recovery. Milestone automation follows a fresh lead action.

- The tool reference now covers model leadership, debt leases and the backfill flags for inventory work.
- The project status page shows your own focus and the project's focus as two separate blocks.
- `conport item-history` reads knowledge history, including source instances,
  older pages and large snapshots in parts. `conport history` stays local to Git.
- `item_history` shows creators, editors and surviving snapshots of deleted
  knowledge. It supports documents, blocks, model sources, paging and large
  events in parts. Custom data keeps its single current version.
- Before retiring or replacing a current decision, agents check its creator
  and ask for consent when required. Unattended runs report skipped actions.
  Decision reads and writes show the creator, and a superseding link reports
  the target's previous and resulting currency.
- `arch_sources` returns the latest submitter's current card in `submitted_by`
  and its state in `submitted_by_state`. The submitter can differ from the
  creator. `author` now carries only `user`, `system` or `unknown`.
- The commit guard hints, README and overlay recipes now use `conport@^0.23.0`
  for document and plan commands.
- Document and block edits now use the source `document_hash` as
  `expected_hash`. The skill guards whole-document deletion too and shows
  the exact section before asking whether to remove it. During rollout
  `expected_hash_missing` signals an unprotected success and stops edits.
- Slim body writes return the resulting hash and any model hint. Block
  deletion returns the ULID and hash (REST 200 with JSON). Whole-document
  deletion still returns a confirmation only.
- The guides cover recovery after conflicts and lost replies, including
  partial `plan import` runs. For `superpowers migrate`, preview and apply
  accept repeatable `--expected_hash doc-N=<hash>` confirmations for
  replacements without a verified local base.
- Every subagent role (the SDD implementer, fixer, task reviewer, final
  reviewer and gap hunter, and the model reviewer) states that it may use the
  `REPL` tool of Claude Code in code mode; the read-only roles keep their ban
  on editing inside it.

## 28.3.1

- Release notes: the entry on citation checks no longer names a CLI version.

## 28.3.0

- Before citing a decision, the skill follows the evidence in `citation_check`,
  dates observations and verifies implementation and release separately.
  It explains which choices remove scenarios after an epic is cancelled.
  The overlay restores the role of a reused spec and calls for rebuilding,
  reviewing and resubmitting its portion with its scenarios.
- The skill asks agents to read similar documents before linking them.
  `conport plan import` reports `similar_documents`, `similar_documents_status`
  and `similar_documents_truncated` beside `plan_doc`. In
  `conport superpowers migrate --apply`, each written plan or spec carries
  these fields in `files[]`. Missing advice never requires a repeat import.
- Commands now run the conport CLI release that reports similar documents.

## 28.2.0

- Start with the session rules and open the installed topic before acting.
  Each skill points to the published copy when a local page is missing.
  The tool index now leads to five smaller references.
- The public index lists all four skill entry pages first and marks moved
  topics. Dashboard links open the model backfill procedure directly.
  Codex update notices link to the installation guide for other agents.
- Session and prompt hooks remind agents to restore project context after
  clearing or compaction. The skills also cover clients without hooks and
  the first onboarding read for CLI sessions.
- The Superpowers bridge links to import, execution and finish procedures.
  The roadmap checks every earlier release point before handoff and merge.
- If you limited `conport-roadmap` to `tasks,milestones`, change its profile
  to `tasks,milestones,agenda` so it can call `get_agenda`.

## 28.1.0

- The overlay and commit guard now use a CLI that verifies a spec before
  every plan import. The bridge preserves the project and team when handing
  off to the CLI. Without the overlay it verifies the design and anchors
  before importing the epic and tasks, keeping the plan in git.
- The command reference covers retries, historical plans and duplicate
  files. Onboarding and model backfill record plans without a verified spec
  link after checking every page of links.
- The skill and Superpowers overlay explain how to dispatch one role through
  Orca, resume the implementer for fixes, verify journal entries after a
  restart and review only the relevant commits. The agents and project
  status guides show the handoff and how to read `conport epic show N`.

## 28.0.3

- When ConPort creates or reuses a pattern automatically, its `derived_from` links cite the source decisions without changing their currency. Current sources stay in `list_decisions` and count toward the total in `init`. Existing absorption marks require separate review.

## 28.0.2

**The gap hunt of a spec checks it against the user's problem and every
approved artifact.** The overlay's step 2 and the `sdd-gap-hunter` agent now
say that the gap hunt of a draft takes as its goal the user's request, the
points agreed while brainstorming and every artifact the user approved for the
design (a prototype, a mockup, an example), never the draft's own account of
its goal. Each element of an approved artifact is covered by a line of the
draft or dropped with the user's recorded word; one with neither is a Blocker.
A design with an approved prototype names it in the draft as the reference the
build is accepted against.

## 28.0.1

**`removed_but_present` no longer counts a shared or migration file.** The
anchor check sees only that a file exists, so a found `path` anchor of a
removed entity now counts only when no active entity holds the same anchor (in
the same root); a `symbol` and the other kinds count as before. The action of
the debt covers the case the rule cannot see: the code of the removed entity at
the anchors found is deleted, and an anchor that names a file kept for other
reasons, such as an applied migration, is replaced with an anchor that names
the entity itself (`table:<name>` for a table) in every portion that claims
it, and those portions are submitted again; then the check runs. The skill, its
references and the live docs say that a table is anchored as `table:<name>`,
never by the path of the migration that created it, and that a `table` anchor
is not checked: an entity whose only anchor is one stays declared.

## 28.0.0

**Breaking: the old overlay switch is no longer read.** The Superpowers
overlay is on only when `plugins.superpowers` is `true` in `.conport.json` or
`.conport.local.json`: the old switch `conport.superpowers` in
`.superpowers/config.json` no longer turns it on — not for the session-start
notice, not for the commit guard — and no longer stands in for
`plugins.superpowers` in the session-start line about Superpowers. The file
stays an old place of the session-start line: without `.conport.json` it asks
for the move, beside it it is named by
`Old ConPort settings left (<list>): remove them — https://conport.app/docs/projects/project-settings.md`.
Before updating, a project that still turns the overlay on by the old switch
sets `plugins.superpowers` in `.conport.json` — by the section "Move settings
to .conport.json" of <https://conport.app/docs/projects/project-settings.md>
when it has no `.conport.json` yet, by the section "Remove the old places" when
it has one; otherwise the overlay is off from the next session.
`CONPORT_PROJECT_NAME` stays a source of the project. Step 1 of the skill, its
overlay block and rules, the `superpowers-conport` bridge and the install pages
say so.

**A spec and a plan name no version number.** The section *Release* of the
roadmap skill, steps 1 and 5 of the Superpowers overlay and the bridge
`superpowers-conport` now say it: a spec or a plan names no version number of
a unit; it says which units the release of this epic raises. The release step
picks the number after the merge into the main branch, from the versions the
main branch has then, and the released version of every unit goes into the
resolution of the release milestone. A version range in a text the epic ships
is the range of the next release counted from the main branch as it is now,
and the release step brings it to the number it picks. Specs that waited side
by side each claimed the same next number.

**The MCP server speaks protocol revision 2026-07-28 and lets clients keep its
tool list for 10 minutes.** A client of that revision may keep the tool list,
for its own key, for up to 10 minutes: a new tool, or a profile widened on the
same key, shows within 10 minutes. The install pages for Claude Code and for
tool profiles say so, and to reconnect (`/mcp reconnect conport`) only when a
tool has not shown after that. The note on `Missing session ID` right after
install is gone from the Claude Code install page.

## 27.4.0

**A root rebinds its repository.** A root bound to the wrong repository —
the first call with it from another clone bound that one — is rebound: the MCP
server adds `rebind_project_root` to the profile group `projects` and lists 89
tools, and the CLI runs it as `npx -y conport@^0.18.0 root rebind <root>` in
the repository of the root (`--clear` unbinds it — `fingerprint: null`, a
required argument of the tool — and the next call from a full clone binds its
repository; a shallow clone is refused with `git fetch --unshallow`). Sources, anchors and tasks keep the root, and a
fingerprint another root holds is refused `root_repo_mismatch`. The skill's
*Roots* and the tool trigger of the roots name it.

## 27.3.0

**A project of several repositories.** A project may now be made of several
git repositories — its roots. The session-start hook prints the root of the
repository beside the project, `ConPort root: <root> (from .conport.json)`
(`ConPort root: <handle>:<root> (from .conport.json)` when `project_name` is
the handle), from `root` of `.conport.json` alone; `roots` of
`.conport.local.json` holds the paths of the other roots on this machine. The
conport skill passes that root to `init`: `init` takes `root`, answers
`roots` and the `root` of the session, lists the debts of that root first,
keeps `backlog.top` to its tasks and the tasks without a root, and refuses a
root the project does not have with `root_not_found`. The new part *Roots* of
the skill's *PROJECT MODEL* teaches the three states of a project, the code
address `code:<root>:<label>`, anchors with `root`, `arch check` in every root
— its repository found with `npx -y conport@^0.17.0 root path <root>` — the
debts of a root and the refusals of the roots, each with its one action —
`invalid_fingerprint` among them, for a `fingerprint` of `add_project_root`
empty or longer than 64 characters. The MCP server adds the root tools
`project_roots`, `add_project_root`, `rename_project_root` and
`remove_project_root` to the profile group `projects`, and lists 88 tools. The backlog rules name
`npx -y conport@^0.17.0 task list --in-root <root>|none`.

**An anchor names its root.** In a project of several roots a path or a
symbol anchor of a document portion carries `root` — the root of the project
it lies in — and is refused `anchor_root_missing` without one; an anchor of a
code portion takes the root of its source, and one naming another root is
refused `anchor_root_foreign`. A root the project does not have is refused
`root_not_found`. `arch_source`, `arch_names`, `arch_entity` and
`arch_lookup` name the root of each path and symbol anchor, and
`arch_lookup` takes `root` to look in one root.

**An epic across the roots of a project.** In a project of several roots, the
conport skill (*Epic in its own branch*) and the Superpowers overlay make the
branch `epic-<id>` and its worktree in every root that holds tasks of the epic,
the base of every other root being its default branch; a task works in the
worktree of its root, and its reviewer compares `BASE` and `HEAD` of that
repository. The final reviewer and the gap hunter take the list
`(root, worktree, base)`; the release merges with `--no-ff`, pushes, runs
`arch check` and removes the branch and its worktree in each root. The
`superpowers-conport` bridge reads the `**Root:**` line of every task
section, sends it as the task's `root`, refuses what `plan import` refuses,
and writes the roots into the execution contract as `plan pull` does; it reads
the roots with `project_roots`, so its tool profile is now
`core,projects,tasks,milestones,links`. The `sdd-*` agents say the same.

**The `conport` CLI keeps its key in a file of its own.** The CLI reads its
API key from `CONPORT_API_KEY`, else from `~/.config/conport/conport.key`
(`$XDG_CONFIG_HOME/conport/conport.key` when that is set) — a file that holds
the key alone, one line; a file with more, or with a line that is not a key,
is refused in one line that says to leave only the key there. The key of the
`conport-agent` CLI is no longer read. `~/.config/conport/.env` is no longer
read either: `CONPORT_BASE_URL`, `CONPORT_DOCS_BASE_URL` and
`CONPORT_OPENAPI_CACHE` come from the environment only. A command run with no
key of its own while `.env` is there moves the key out of it: it checks the
key with `GET /api/v1/me`, writes `conport.key` with mode 600, removes
`.env` and says so in one line on stderr. When `.env` holds other variables
or two different keys, cannot be read, when the service refuses the key (`401`, `403`) or cannot be reached, nothing
moves and the command refuses in one line naming what to do. With no key
anywhere the refusal is
`CONPORT_API_KEY is not set and ~/.config/conport/conport.key does not exist: put your API key, and only it, in ~/.config/conport/conport.key (issue one at https://me.conport.app/dashboard/connect).`
The Superpowers overlay, the onboarding, the install guides and the connect
page of the dashboard say where the key lives.

**Every command runs the CLI with roots.** The skills, the commit guard of
`check-command.js`, the install guides and the docs now run
`npx -y conport@^0.17.0` in every command they give: an older CLI sends no
root, and a project of several roots refuses it with `root_required`.

**The settings read nothing of `~/.config/conport/`.** That folder holds only
API keys. The session-start hook, the `conport` CLI, the Orca plugin and the
Herdr mod no longer read `~/.config/conport/.env` to look for
`CONPORT_PROJECT_NAME`, and the line
`CONPORT_PROJECT_NAME in ~/.config/conport/.env is not read: it would apply to every repository — remove it`
is gone. A settings file that holds an API key now says to keep the new key in
`~/.config/conport/conport.key`:
`<file> holds an API key: revoke it at https://me.conport.app/dashboard/connect, create a new one and keep it in ~/.config/conport/conport.key`.
The conport skill says the same in step 1, and the refusal `no_api_key` of
Orca and Herdr names `~/.config/conport/conport.key`.

## 27.2.0

**A task has an assignee.** In a project of a shared team a task, a Bug and an
epic may have an assignee: the person whose agents lead it. `add_task`,
`add_linked_task` and `update_task` take `assignee` — a handle, an email or
`"me"`; `"none"` removes it, an omitted field changes nothing, `null` is
refused. `list_tasks` filters by `assignee` (`me`, `none`, a handle or an
email). Every task answer carries `assignee` (`{handle, email,
former_member}` or `null`) and nothing more about assignment: every change is
recorded, and the project export carries each task's whole history
(`assignment_history`). A value that names no active member of the project's
team is refused `assignee_not_member`. A Private Team shows no assignee and
adds no key.

**Agents take only their own and free work.** Every way into IN_PROGRESS — a
status write, a repeat of it, a `report` on a TODO or BLOCKED task, a task
created in IN_PROGRESS without `assignee` — is a take (created with
`assignee`, it is assigned to that member): a free task gets the caller as its
assignee, and of two simultaneous takes one passes. A take or an assignee
change of a task another person leads is refused `task_assigned_to_other`
with that person in `context.assignee`; `update_task` passes it only with
`take_over=true`, which an agent sends only on its person's word, never on its
own. The `update_task` summary names a change: `— assigned to <handle>` or
`— taken over from <handle>`.

**`init` and `get_agenda` show your own and free work.** `init` gives `me`
(the caller with its `role`), `backlog.mine` (the caller's open tasks, up to
10, taken before `backlog.top`), `backlog.total_others` and
`in_progress_by_others` (others' tasks in IN_PROGRESS, the newest up to 10, for
information only).
`backlog.top`, `ready_top`, `reconciliation.stale_tasks`, `review_tasks`,
`epic_tails`, `stale_in_progress`, `stale_review` and `woken_tasks` leave out
what another person leads; `blocked_too_long` names each task's assignee. The
prompt hook's epic tails are filtered the same way.

**An epic tail does not send you to a child another person leads.** Inside a
tail each open child carries its `assignee`, and `suggested_action` covers
your own and free children only: a child another person leads is named
`task-N is led by <email or handle>`. The Stop hook lists such a child with
`led by …, not yours to dispatch` and holds no turn when every open child of
the session's epics is led by someone else.

**`list_team_members` is in the `core` profile.** It lists the active members
of the project's team (`handle`, `email`, `former_member`, `role`, `me`): the
action an `assignee_not_member` refusal prescribes.

**Questions of `init` go to the person they concern.** A question about a task
— an epic near its close, an open child under a closed parent, a task blocked
too long — goes to the task's assignee first, and a question closes by its
default when one person skipped it twice, not two different people once each.

**The skills follow the assignee.** The skill takes `backlog.mine` first and
only its own or free tasks, writes to another's task without moving it to
IN_PROGRESS, answers `task_assigned_to_other` by taking another task or asking
its person, and at session start reconciles only `reconciliation.stale_tasks`
— never `in_progress_by_others`. The rules of a team are a new section of
`references/backlog-discipline.md`; the routine reconciles and unblocks only
its own and free tasks, the roadmap report and the project status name the
assignee of others' tasks, the overlay's lead session tells its person who
leads an epic it cannot take, and `finish` names the assignee of open
children without prescribing to take them.

## 27.1.0

**A code portion introduces exactly one unit.** `arch_submit` refuses a
`code:<label>` portion, `code:root` too, that introduces no entity of the type
unit or more than one, with the new code `code_portion_unit`. A part portion
`code:<unit>.<part>`, whose `code:<unit>` exists, introduces none and takes the
unit of `code:<unit>`; a nested part takes the unit of its nearest ancestor that
is no part itself. When that portion does not introduce exactly one unit, the
refusal asks to submit it first; a part portion that introduces a unit itself is
refused too. Portions already accepted stay as they are.

**The server infers the owners of the parts of a code portion.** For each
component, interface, data or setting a `code:` portion introduces, the server
writes the `contains` from its owner — the deepest entity of the portion whose
`path` anchor contains the part's (`by` `path`), else the unit of the portion
(`by` `unit`) — as a claim of the same portion. The answer of `arch_submit`
lists them in `inferred_owners` (`[{part, owner, by}]`), and `arch_source`
gives them back among the relations with `inferred: true` and `by`; a relation
sent with `inferred: true` is dropped and inferred anew. An owner a document or
the portion claims ranks above the inferred one, which comes back when that
owner is withdrawn. The skill, its tool reference, the backfill procedure and
the Superpowers overlay say so.

**A document portion that introduces a part without an owner is refused.** A
portion of a document whose role is not `history` that introduces a
component, an interface, data or a setting with no active owner once the model
with it is folded is refused `part_without_owner`: claim `contains` to it from
the entity that holds it, or leave it out. The debt of the same name stays for
the parts that lost their owner.

**The debt `orphan_entity` is gone.** An entity with no anchor, no relation
and no scenario that no living source holds is folded `removed` by the server
itself; its card in `arch_entity` carries `state_reason: "no_living_source"`,
and `arch_status` counts such entities in `no_living_source`, a count beside
the debts. The backfill procedure has no step for them any more and no
further result documents. The skill warns that a callout
`[!supersedes] [[doc-N]]` without a block, or a `supersedes` link to the
whole document, takes out of the model every entity only that document holds
that has no anchor, no active relation and no scenario — entities that relate
to each other hold each other and stay: a document replaced in part is
replaced by its block, `doc-N#<block>`.

**A document portion goes stale by its blocks.** `portion_stale` comes when a
block the portion claims changed or is gone, or the document has a new block;
its `detail` names them by ULID, and `stale` of `arch_sources` follows the
same rule. An edit of a block no claim names owes nothing: instead, the answer
of `update_document`, `update_block`, `insert_block` and `delete_block` on a
document with a portion carries `model_portion` — `blocks` of a portion now
stale, or `unclaimed_blocks` an edit changed — with its one action.

## 27.0.1

**The install pages match the product again.** Every command the plugin
prescribes runs `npx -y conport@^0.15.0`, a range the published CLI 0.15.x is
in (`^0.14.0` took 0.14.x only): the skills, the install pages, the hooks'
hints and the server's own hints. The Claude Code page counts 6 hooks on 5
events — the epic-growth guard was missing — and names the script of each. The
Cursor page and the README say the server lists 83 tools instead of guessing.
The Claude.ai page drops its caveat that the connector cannot sign in: the
connector signs in with OAuth. Its paths follow the current Claude.ai settings:
the connector under **Customize → Connectors**, the skills uploaded under
**Customize → Skills**, and code execution turned on under
**Settings → Capabilities** — on Team and Enterprise by an owner, under
**Organization settings → Plugins & skills → Policy**. The Cursor page finds
the server under **Customize** in Cursor's sidebar.

## 27.0.0

**Breaking: the former tool groups are refused, and `render_current_architecture`
is gone.** A tool profile that names `diagrams`, `graphrag` or `semantic` is no
longer accepted as an empty group: every request of such a connection answers
HTTP 400 `unknown_tool_group` with the list of valid groups. Remove those names
from the profile (`X-Conport-Profile` or `?profile=`) and reconnect. The tool
`render_current_architecture` and the REST route
`POST /api/v1/projects/{project}/recipes/current-architecture` are removed: the
tool answers like a tool the server does not have and the route answers 404.
The current architecture is the project model: read it with `arch_get`. The
`recipes` group now holds three tools.

**Breaking: the entity graph is gone, and the data of the entity graph is
deleted.** The server no longer extracts entities from the text of decisions,
patterns, tasks, progress entries or blocks, keeps no communities and runs no
semantic pass: its proposals are closed, and knowledge-base gaps are what the
daily pass resolves. The answers of decisions, patterns, tasks and progress
entries on REST and MCP no longer carry the field `extraction_status`. The
project export is `schema_version` 6: its rows carry no `extraction_status`,
and it carries the project model — its entities, relations, sources, claims,
reviews, anchor checks and scenarios with their nodes and steps, one section
each — in rows without a project number or a vector. `search` fuses vector
and full-text search, and in any project whose model is not empty — its
backfill completed or begun with its model — the branch of the project model;
a project without a model is searched by vector and full text alone, and a
query is no longer enriched or narrowed through entities. The routes of the
entity graph and the semantic pass that were left are removed and answer 404:
`/api/v1/admin/retry-*-extractions` and the other service routes of the graph
under `/api/v1/admin`; `/api/v1/admin/regenerate-embeddings` stays and
re-embeds the entities and scenarios of the model. `/api/v1/health` no longer
answers the six fields of the graph (`graph_loaded`, `graph_nodes`,
`graph_edges`, `communities_count`, `communities_loaded`,
`last_community_update`). The answer and the receipt of a project transfer
carry no `graph_state`, and no call answers `graph_rebuilding` any more.
`sync_decision` drafts a pattern from a cluster of similar decisions whenever
the server has its LLM key. What replaced each tool of the entity graph and
the semantic pass is the project model: `entities`, `entity`,
`entity_related`, `communities`, `community` and `graph_stats` — `arch_names`,
`arch_entity`, `arch_lookup`; `semantic_pass_run`, `semantic_pass_stats` and
`semantic_cleanup` — nothing to call, the checks of the model keep it clean;
`render_current_architecture` — `arch_get`. `conport api graph …` and
`conport api semantic …` answer like any resource the API does not have;
embedding regeneration stays at `/api/v1/admin/regenerate-embeddings`, for
the admin token only and unpublished, so the CLI has no command for it. The
skill, its references and the docs say so; the docs page on the semantic pass
is removed.

**Filling the project model is required; the backfill can no longer be
declined.** A project that has documents or decisions but no model is searched
without it. `init` marks such a project with `arch.backfill.required`, whatever
the state of its backfill — a decline made before is no exception — except a
project whose backfill is `completed` with no portion; one portion makes the
model required again. A session with a person gets the line
`Model required: …` in `instructions` in place of the old offer — except while
the backfill runs, which one session leads. `arch_backfill` with `declined` (and REST
`PUT /api/v1/projects/{project}/arch/backfill`) is refused in every state with
`backfill_required` (409 on REST), whose action is to start the backfill;
`backfill_already_started` is gone. `search` names the projects of its scope
without a model in `projects_without_model` (MCP and REST alike), and the MCP
`_summary` says filling them is required. `arch_status` carries `required` in
`backfill`. The dashboard shows a strip on every page of such a project, with
a link to the instructions. The skill, the backfill procedure and the
reference say the model is required.

## 26.0.0

**The implementer's work in REVIEW is written in the journal.** A task in
REVIEW now takes a `report` or `fix` entry of its implementer: the Minor
findings of an `approve` fixed in the same pass (`fix`), or a branch moved
onto a fresh epic branch before the review (`report`). The entry moves
nothing: the task stays in REVIEW in the same round and waits for a new
`review`, because a review written before the addendum no longer opens DONE
(`done_needs_approval`) or a return (`return_needs_review`). An addendum
signed `reviewer`, `reviewer:<agent>` or like a review of the round is refused
with `addendum_by_reviewer`. The `journal` summary of `get_task` agrees: while
an addendum waits for a new review, `last_verdict` and `last_verdict_round`
are `null`. The skill, its references and the
`sdd-implementer` agent say so; before, such an entry was refused with
`journal_kind_not_allowed`, and a return to IN_PROGRESS with
`return_needs_review`.

**Breaking: a document is created only with its type.** `doc_type` has no
default any more on every path that creates a document: REST
`POST /api/v1/projects/{project}/documents` and
`POST /api/v1/projects/{project}/documents/upload` answer 422, MCP
`add_document` fails, and the CLI `documents upload` refuses before any
request without `--doc-type` — each with the action `name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other`.
Pass the type in every call that created a document without one (the upload
used to take `spec`, `add_document` used to take `other`). The upload form
takes `created_at` (a past date with its offset, written as the date of
creation and of the last update) and `title` (in place of the first `#`
heading or the file name); the CLI sends them as `--created-at` and `--title`,
and finds an upload repeated after a lost answer by the `--title` it was given.
An empty `--doc-type`, `--title` or `--created-at` is refused before any
request. A title the project holds with another body is refused with the
renewal of that document first —
`conport api documents replace --document_id <N> --content …`, a spec with
`--change_kind amend --reason …` — and a title of its own for another file
second: a changed file is renewed in place, never uploaded again.

**Onboarding an existing project.** A project that lived without ConPort — no
documents at all, only code and the history of git — is connected by the new
procedure `references/project-onboarding.md` of the skill: two interviews of
the user, the documents of the repository uploaded with the dates of their
first commits, the skeleton of the code, a chronicle of the history stage by
stage, the decisions that can be recovered, an overview approved by the user,
and the backfill of the model. Only a retelling of the history goes into
ConPort: no raw commit message and no author.

- New MCP tool `project_onboarding` (`project`, `state`, `history`,
  `take_over`) in the group `arch`, and `GET /api/v1/projects/{project}/onboarding` and
  `PUT /api/v1/projects/{project}/onboarding` on REST, with the refusals
  `onboarding_in_progress_elsewhere`, `onboarding_transition_refused` and
  `onboarding_not_ready`. `ProjectResponse` carries `onboarding_state`.
- `init` carries the key `onboarding` (`state`, `offer`, `lead_is_caller`) and,
  in a session with a person, a line that offers the onboarding, resumes it for
  its lead or tells another member not to start a second one. While it runs,
  `init` gives no line offering the backfill of the model and asks no question
  about an unlinked document; `GET /api/v1/projects/{project}/questions` leaves
  such a question out too, and an answer to one — over REST or MCP
  `answer_question` — is `question_not_found`.
- The dashboard's form *New document* chooses no type for the person: Create
  waits until a type is picked.
- The first fill (`references/bootstrap.md`) now follows `onboarding.offer`
  instead of zero decisions and patterns, sends a repository with history to
  the onboarding, and writes the product context with one
  `PATCH /api/v1/projects/{project}/context/product`.
- New local command conport history of the CLI,
  `npx -y conport@^0.15.0 history`: the stages of the first-parent line of the
  main branch, read on the machine; nothing is sent to ConPort. The procedure
  runs `npx -y conport@^0.15.0` for it.
- A new live docs page, `projects/project-onboarding` (connecting an existing
  project: its state, the command history of the CLI, the routes and the
  fields of the upload form), and its row in the table *Live docs* of the
  skill.
- `docs/install/cursor.md`: an update of the skill by hand replaces the whole
  `skills/conport/` folder, `references/` included.

**Order and rollback.** The server ships before the CLI that sends
`--created-at` and `--title`. Rolling the server back keeps the new columns of
the database and serves the old image; the old upload form ignores
`created_at` and `title` without a word, so while the server is rolled back
steps 2 and 7 of the onboarding are not run.

**The session start no longer passes Superpowers and codegraph over in silence.** In a project with a ConPort project, while `plugins.superpowers` or `plugins.codegraph` is not set in `.conport.json`, or is `true` with its tool missing or turned off, the session-start hook says one line per tool with the one step that connects it: install Superpowers (`/plugin install superpowers@claude-plugins-official`), turn it on (`claude plugin enable superpowers@<its marketplace> --scope <user | project | local>`, the scope of the settings whose `false` wins; for `project` the line says it changes the team's shared `.claude/settings.json` and offers `--scope local`), install codegraph (`npm install -g @colbymchenry/codegraph`), build the index (`codegraph init` at the root of the working tree) or set the key to `true`. A key set to `false` is the user's refusal and silences the line — in `.conport.local.json` for one person, in `.conport.json` for the team; the old flag of `.superpowers/config.json` counts only when its `conport.superpowers` is `true` or `false`. The hook knows Superpowers from Claude Code's registry of installed plugins and its `enabledPlugins` (the user's, the project's and the personal settings), codegraph from the PATH and the index from `.codegraph/` at the root. Step 1 of the skill gives agents without hooks the same check.

**`arch_entity` names a gone end of a relation.** Each relation of the card (`incoming`, `outgoing`) carries `count_active` — 1 when it is active between two active entities, else 0 — and `entity.state`, the state of the entity at its other end. A later removal of an end leaves the relation active, so `count_active` 0 with `entity.state` `removed` or `replaced` tells that end is gone.

**The model owes `orphan_entity`.** An active entity with no anchor, no
active relation to another active entity and no scenario, that no living
source introduces or changes, is a debt: what a document with the role
`history` left behind once its relations folded `removed`, or what outlived
the withdrawal of the portion that introduced it. A document with the role
`history`, archived, or replaced by another (`supersedes`) is history, and a
mention introduces nothing. At most 12 are listed, the last one counting the rest. Its action: Claim it `removed`, or `replaced` by what replaced it, in the portion of a living document that names it and was created after the document the detail names, if it names one, else of a document `Model backfill: result` created after it (create the next one, `Model backfill: result N`, with the type `other` and the role `structure` when the project has none), or introduce it there if it exists or is still planned, then submit that portion.

**The model owes `part_without_owner`.** An active component, interface, data
or setting that no active entity contains by an active relation. With nothing
containing it, the composition draws it nowhere, and the boxes of its
neighbours now count its relations; under a removed owner it is drawn at the
top level marked owner removed. At most 12 are listed, the part with the most
relations first, the last one counting the rest. Its action:
Claim the relation `contains` to it from the entity that holds it, or claim it `removed` if it is gone, in the portion of a living source that names it, then submit that portion.

**A portion may no longer mention an entity the model does not have.** A
mention introduces nothing: without an anchor, `mentioned` of a new entity is
refused `entity_without_ground` with the action: Introduce the entity with the
action `introduced` and the block that introduces it, or name it as
`arch_names` lists it.

The server no longer keeps the transition refusals of the addresses by row number that 21.0.0 retired: `unlink_project` called with `link_id` gets the schema error of any argument it does not take, and the REST paths `DELETE /projects/{project}/project-links/{link_id}` and `GET /projects/{project}/items/{item_type}/{item_id}/history` answer 404 like any path the service does not have. `references/command_list.md` says `unlink_project` takes no `link_id`. Nothing changes for a client of 21.0.0 or later.

The server no longer keeps the transition refusals of the removed tools and routes either. A call of a removed tool — the manual review of gaps and proposals, `list_diagrams`, the tools of the entity graph and the semantic pass — gets the error of any tool the server does not have, not a hint on what replaced it; a tool call passing `project_id`, `project_ids`, `source_project_id` or `target_project_id` gets the schema error of any argument the tool does not take; the removed REST routes of the entity graph (`/graph/…`, `/projects/{project}/graph`), of the semantic pass (`/projects/{project}/semantic/…`) and the session reflection (`POST /hooks/reflect-session`) answer 404 instead of 410. Nothing changes for a client that does not call them.

## 25.1.1

The hooks keep their time budgets on a busy machine in tests: every budget goes through one place, and `CONPORT_HOOK_TIME_SCALE` can only shorten them outside the plugin's own test run. Nothing changes for a user who does not set it.

## 25.1.0

**Every command the plugin prescribes runs `npx -y conport@^0.14.0`.** The skills, the install pages, the hooks' hints and the server's own hints name the release that brings `plan import --spec --milestone`, `sdd list`, `prompt idea|spec` and `proposal`; an older cached CLI is not taken.

The design no longer creates an epic: the approved spec is uploaded with the tag `awaiting-plan`, linked to its idea task with `clarifies`, and the idea is closed; `plan import --spec doc-N --milestone <id>` creates the epic with the plan. The Orca panel is now ConPort SDD, by stage; update Orca's conport plugin and the Herdr mod together with this release.

The lead session of an epic, wherever it started, sets the epic `IN_PROGRESS` first and renews that lease with an edit of the epic after every closed task (the step *Execution* of the Superpowers overlay), so every panel and client sees the epic taken.

The refusals of `plan import` in `references/command_list.md` now name `spec_has_epic` (a spec that already clarifies an open epic: import again with the `--epic <id>` it names) and `milestone_required` (a new epic without `--milestone`: ask the person for the milestone and pass `--milestone <id>`).

**`arch_get` gives the full slice of `composition`, the source of each entity
and the active count of a relation.** `full` shows every entity of the model
of any state with its `parent_id` and every relation of any state, none
raised; with `expand` it is refused `full_with_expand`, with another view
`full_only_composition`. Each entity of `composition` carries
`introduced_by` (`source`, `document_id`, `title` of its earliest
`introduced` claim, or null), and each relation `count_active` — of the
relations it stands for, those active between two active entities.

## 25.0.0

`/conport:task`, `/conport:epic` and their helper are removed; lead an epic by
subagent-driven development with the plugin's agents (`docs/agents.md`).
Update Orca's conport plugin to 0.8.0 and the Herdr mod to 0.3.0 together with
this release.

**The person gives the consent to grow an epic in their own words.** The
`UserPromptSubmit` hook records a one-time consent when the person's message is,
as a whole, `allow epic <N> in <project>` — or `allow epic <N>` in a session
with a project; the short form in a session without one is answered with the
full form to say. The project is kept by its handle: a name or `team/project`
is looked up on the server, and without an answer it is kept as named; a
project the server does not know records nothing and names the form with the
handle to say instead. The
consent lives in `epic-growth-allow.json` in the plugin's data folder, and the
person's message is the only way to give it. A start text that only contains
the phrase gives no consent, and the Bash hook refuses any command that names
the consent file: `BLOCKED: only the person gives this consent; ask them to
reply: allow epic <N> in <project>.`

**A plan ends with a Final review section; the bridge refuses a plan without one.**
The section holds the final whole-branch review, the end gap hunt and the one
fix round of their findings, led by the session itself and ready only when
every other task of the plan is closed. The execution contract and the finish
mode of `superpowers-conport` make a finding a fix round instead of a new task,
and the Superpowers overlay files an approved new task through `add_task`
before its section is imported. Pull your open plans again.

**A hook holds a new task in an epic that has a plan.** A new `PreToolUse`
hook on `add_task` and `update_task` of the ConPort server holds a new task in
an epic whose plan has started or that a plan document clarifies, and an
`update_task` that attaches a task with no epic to one; an epic without a plan,
the tails epic of a release and a move between epics pass. Without
`Why not a fix round:` at the start of the description it says a finding is a
fix round; with it, it asks for the person's reply `allow epic <N> in
<project>` and lets one call through per reply; a subagent is told to hand the
task to the session that dispatched it; when ConPort does not say whether the
epic has a plan, it says to call again in a minute and writes why to
`epic-growth-guard.log` in the plugin's data folder. A hook that does not answer
refuses the call on Claude Code 2.1.295 or later.
`CONPORT_EPIC_GROWTH_GUARD=off` in the environment of Claude Code turns it off.

**The spec review comes before the gap hunt.** Step 2 of the Superpowers
overlay no longer runs the spec reviewer and the gap hunter together. The
reviewer checks what the draft says against the code first, its findings go
into the draft, and only then does the gap hunter look for the gaps of the
design on the corrected draft.

**Document references keep their historical state.** Relations and every
entity reference of a document scenario use the source position `(created_at,
id)` with the ordinary entity fold and undated code basis. Later retirement
preserves valid earlier claims and scenarios, without reviving current
entities or creating false participant debts. Mutations atomically recheck
affected document dependencies; code admission, ownership, names and types
keep their existing guards.

**Ownership refusals follow document chronology.** The skill's `second_owner`
condition and action match the server: later documents may replace earlier
owners, while equal-precedence conflicts are refused, including when an empty
resubmission, withdrawal or document change would expose them. Correct or
withdraw the conflicting claims; an old document need not invent `removed`.

`.conport/units.json` is no longer named as an old place to move; the `units` key stays valid.

**`epic_progress` says whether the plan started and has a plan document.**
The command list names two more fields of `epic_progress`: `plan_started`
(`true` once the epic's plan has started) and `plan_document` (`true` when a
document of type `plan` clarifies the epic).

**`plan import` names its two new refusals.** The command list describes
`plan_missing_final_review` (a first import whose last section is not `Final
review`) and `plan_section_needs_task` (a new section without a task marker
once the plan has started), each with its one action; step 7 of the
Superpowers overlay names the second one.

**A finding is fixed, not filed.** BACKLOG DISCIPLINE, its reference, the
roadmap skill and the final reviewer and gap hunter agents now route every
finding to a fix round: a task review's to a fix round of that task, a final
review's or end gap hunt's to one fix round of the epic's final-review task, a
gap hunt of the spec to an edit of the spec, one outside the epic's goal to the
tails epic of the release. A new task in an epic that has a plan is the
exception: only new work the goal needs, its description starting with
`Why not a fix round:`, and the person's reply `allow epic <N> in <project>`
for each one; in Claude Code the plugin's hook holds it, elsewhere the agent
asks in one line and waits for an explicit yes.
`CONPORT_EPIC_GROWTH_GUARD=off` turns the hook off; the rule and the server
ceiling stay. A Bug is now a confirmed behaviour defect found outside the fix
rounds of an epic that has a plan; the server's growth ceiling is unchanged
and bounds the approved exceptions.

**The execution contract makes a finding a fix round.** The contract the
bridge and `conport plan pull` write into a plan says one text: a finding is
fixed, not filed; the plan ends with a Final review section the controller
leads itself by its task journal; a new task in an epic that has a plan is an
exception the person approves, filed with `add_task` and then given its
section with its marker. The lead text `conport prompt epic` prints for Orca
and Herdr says the same.

**Every command the plugin prescribes runs `npx -y conport@^0.13.0`.** The
skills, the install pages, the hooks' hints and the server's own hints name the
CLI that brings the plan section check and the lead text above.

## 24.0.2

**The backfill walks the project's path of development.** The pass of
`references/model-backfill.md` now says that today's code differs from what
the first documents discussed, and that each document is read as the project
stood on its date: an early document's thing the code no longer has is
submitted as the document states it, and a later document or the result marks
what replaced it — never rewritten to fit the current code.

## 24.0.1

**The Superpowers overlay reaches the agent again.** Claude Code shows the
agent only the first 2 KB of a hook's start context and saves the rest to a
file, so the overlay rules the session-start hook used to carry (about 13 KB)
were cut off. The hook now gives a short notice instead: the overlay is on,
which switch turned it on (`plugins.superpowers` in `.conport.json` or
`.conport.local.json`, or the old `conport.superpowers` in
`.superpowers/config.json` — no longer `.conport.json` when there is none),
that specs and plans never go under `docs/superpowers/`, the line to print,
and the full path of `skills/conport/references/superpowers-overlay.md`, which
the agent reads before any spec or plan work. The rules themselves are
unchanged and stay in that file; the project line and the settings lines still
come first, and the agent's start context stays within 1800 bytes: when the
settings lines do not fit, those past the budget are replaced by one line that
counts them, while the user is still shown them all. The rules file names both
switches too.

## 24.0.0

**Breaking: the project's settings live in `.conport.json`.** The ConPort
settings of a project are one file at the root of the repository,
`.conport.json`, committed and shared by the team: `project_name` (any name
`init` takes; the project's handle survives renames and moves),
`plugins.superpowers`, `plugins.codegraph`, `arch.ignore`, `arch.git` and
`units`. Its JSON schema is `https://conport.app/schema/conport.json`. A
personal `.conport.local.json`, kept in `.gitignore`, lies over it key by key
(objects merged, values whole) and may set only `project_name`,
`plugins.superpowers` and `plugins.codegraph`; `arch` and `units` there are
not read. The personal file is looked up at the root of the current worktree,
else at the root of the main worktree; outside git both files are looked up
in the working directory only, and never above the root.

The project name is taken in one order: a name passed explicitly, then
`project_name` of the merged files, then `CONPORT_PROJECT_NAME` of the process
— the variable only when no file sets `project_name`. The file now wins over
the variable: a session whose environment names another project works with
the project of the file after the update. A file that cannot be read, is not
valid JSON, holds no object or carries a wrong `project_name` sets no project,
and the variable does not stand in for it. `CONPORT_PROJECT_NAME` in
`~/.config/conport/.env` is never read: it would apply to every repository.
`CONPORT_PROJECT_ID` is no longer read at all: a command that has no project
from the files or `CONPORT_PROJECT_NAME` and finds it set is refused with one
line, `CONPORT_PROJECT_ID is no longer read — set project_name in
.conport.json to the project's handle or name`.

The session-start hook prints the chosen project to the agent and to the user
as `ConPort project: <X> (from <.conport.json | .conport.local.json | CONPORT_PROJECT_NAME>)`,
and each problem of the settings as one line with one action: a file that is
not valid JSON (line and column only, never its text), a key of a wrong type,
a key the personal file may not set, an API key found in a file (it is never
read and never printed; revoke it), `.conport.local.json` not ignored by git,
a personal name over the shared one, a variable the file overrides, the
variable in `~/.config/conport/.env`, and a failure of git. The hook works the
settings out once per session and keeps them in the plugin's data folder; the
other hooks of the session read that cache, so a `cd` in Bash does not change
the project of the session, and a torn cache is worked out again. Git is
asked in English (`LC_ALL=C`, empty `LANGUAGE`), so a folder outside git is
read as one under any locale, not told as a failure of git.

The Superpowers overlay is switched by `plugins.superpowers`: on for the team
in `.conport.json`, off for one user in `.conport.local.json`. The release
manifest of the workflows is `units` of `.conport.json`.

Settings in the old places — `env.CONPORT_PROJECT_NAME` in
`.claude/settings.local.json` or `.claude/settings.json`, the key `conport`
of `.superpowers/config.json`, `.conport/units.json` — give a line at the
session start that sends the agent to the move document,
https://conport.app/docs/projects/project-settings.md: it moves them into
`.conport.json` with the project's handle, removes the moved personal ones,
keeps `.conport/units.json`, and says how to roll back. For this release the
old places still work while `.conport.json` does not set the key:
`.superpowers/config.json` for the overlay and `.conport/units.json` for the
units. `CONPORT_PROJECT_NAME` in the environment stays a source for good.

Step 1 of the skill follows suit: an agent with hooks takes the project from
the `ConPort project:` line; Codex, Cursor and other agents without hooks read
the two files by the whole rule themselves, asking git in English
(`LC_ALL=C`) so that a folder outside git is told under any locale, never read
an API key from them, and carry out the move document when they find the old
places. The refusals
of `init`, the overlay rules and the tool reference name `project_name` in
`.conport.json`. Every CLI recipe of the skill, the overlay rules, the tool
reference and the model backfill runs `npx -y conport@^0.11.0`, the first CLI
that reads `.conport.json`; the actions of the model debts `check_stale` and
`removed_but_present` and of the refusal `review_not_for_code` name the same
range.

`/conport:task` and `/conport:epic` take the project by the same rule. A
settings file that cannot be read, is not valid JSON, holds no object or
carries a wrong `project_name`, or a failure of git, stops the run with
`ABORTED_NO_PROJECT` and the lines of the settings that say what to fix; the
scout no longer falls back to `CONPORT_PROJECT_NAME` for it. With no project
anywhere the run stops with `no ConPort project: set project_name in .conport.json`.

On Windows, the plan's checks in `/conport:task` and `/conport:epic` run
through Git Bash, not `cmd.exe`, which misread their `sh` syntax and reported
a sound branch red: `CLAUDE_CODE_GIT_BASH_PATH` when it names a file, else the
first `bash.exe` on `PATH`. Without one the gate is refused with
`Git Bash not found: install Git for Windows or set CLAUDE_CODE_GIT_BASH_PATH to bash.exe`.

The project model learns from git. On `main` or `master`,
`npx -y conport@^0.11.0 arch check` also sends the facts of git with the
outcome of the anchors: the activity of each anchored entity, the files added,
deleted and renamed under the anchors since the oldest `code` portion, and
the hot directories of each unit. No code, no commit message and no author
leaves the machine; what does is listed in the skill's part *The anchor
check* — the name of the branch, the dates of commits, the paths under the
anchors, the paths of the hot directories and of the units, the patterns of
`arch.ignore`, the numbers of commits and of index nodes. `--no-git` or
`arch.git: false` in `.conport.json` sends none of it; `plugins.codegraph`
and `arch.ignore` are read from the same file. The facts bring two debts,
`code_portion_stale` (resubmit the `code` portion whose anchors saw files
added, deleted or renamed) and `area_uncovered` (describe a hot directory or
ignore it; the debt carries `area` with the unit, the path, the commits, the
share, the index nodes and the `unit` entity on the root of the unit; the
root `.`, which no pattern of `arch.ignore` reaches, asks for an anchor
alone), and three more reasons for `check_stale`, one of them a check from a
shallow clone. A check that sends its git block without facts — a refusal
(`--no-git`, `arch.git: false`, no main branch) or a shallow clone — replaces
the earlier facts and clears their debts; a check off the main branch sends no
block and changes nothing; the shallow clone owes `check_stale` until
`git fetch --unshallow` and a new check. `arch_status` gains
`git_pass`, and the slice `graph` of `arch_get` and the card of `arch_entity`
gain `activity`. The step *Skeleton* of the backfill names the version files
of a unit and runs `npx -y conport@^0.11.0 arch suggest --json`, which
proposes the units and their parts from git history and, with a `codegraph`
index, the imports between the parts. The overlay's step *Finish* and the procedure's *After the backfill*
merge with `--no-ff`, run the check on the main branch and resubmit the
portions `code_portion_stale` names; `/conport:epic` reports every line of
the check, joined with `; `. Every text that runs `arch check` asks for
`^0.11.0`.

The slice `graph` of `arch_get` shows up to 1000 nodes: past 1000 nodes with
the decisions it leaves the decisions out first (`decisions_omitted` true and
a `hint` that the card of an entity lists them), and only past 1000 entities
does it show the units alone. Each unit of the slice carries `progress` — the
open epics of its documents and the counts of their tasks and bugs (`done`,
`in_progress`, `blocked`, `waiting`, `live`), or null without an open epic.

## 23.1.0

Search reaches records through the project model. In a project whose model is
filled, a query that names an entity or a scenario finds the documents, the
decisions and the epics of the entity and of those one and two relations
away; such a hit carries `content.via_arch_entity` (`id`, `name`, `stage`) or
`content.via_arch_scenario` (`id`, `name`, `kind`). Removed and replaced
entities give no records unless `search` passes the new `include_removed=true`.
The skill's section PROJECT MODEL gains *Search through the model*, and the
table Search a row for "what replaced X".

A decision about the structure of the system names its entities:
`sync_decision` and `update_decision` take `entities` (at most 50 names) and
answer `linked_entities` and `unknown_entities`; more than 50 names are
refused with `too_many_entities`. The skill's new part *A decision names its
entities* says what to do with each answer: an unknown name is checked against
`arch_names` or `arch_lookup` and sent again with `update_decision`, or its
entity is added to the portion of its document first — never invented.

`arch_get` has a fifth view, `graph`: every active entity and relation and the
current decisions bound to the entities, past 500 nodes the units only with
`truncated` and a `hint`. The Graph section of the dashboard draws it.
`arch_status` gains `vectors` — the entities and scenarios still without a
search vector. The tool reference and the docs pages of the project model and
of the tools say the same.

The recipe `task_briefing` of `assemble_context` gives the entities of the
epic's source documents — those linked to the epic by `clarifies` with their
portions in the model, taken together — under `model_entities` (`id`, `name`,
`type`, `stage`, `state`, `anchors`; at most 50), and `model_entities_total`
when the list is cut. The tool reference and the docs page of context recipes say so.

The `search` texts name the project-model branch that replaces GraphRAG in a
project whose model is filled.

The briefing of an epic names the model entities of its own source
documents: `assemble_context` with `task_briefing` on an epic counts the epic
as the top of its own chain and gives `model_entities` from the documents that
clarify it, as it does for a task under that epic.

A Bug lives in its epic like an ordinary task: an open Bug goes first among
the children of its epic and has no precedence outside it. `list_tasks` with
`parent_task_id` and `order='priority'`, the subtasks of an epic and the
`open_tasks` of an epic tail list the epic's open Bugs first. Among roots in
`order='priority'`, in `backlog.top` of `init`, in `ready_top` of the agenda
and in the order of `epic_tails`, an open Bug lifts neither itself nor its
epic: they rank by `effective_priority` and the roadmap buckets like any other
row, and a Bug without an epic ranks by its priority. The field
`has_open_bug` is gone from every response (`list_tasks`, `backlog.top`,
`ready_top`, `epic_tails`, the REST task list): it ranked nothing any more.
The conport-roadmap skill drops the exception that let an open Bug jump the
milestone order; the conport and conport-routine skills and the tool reference
say the same. The growth ceiling is unchanged: a Bug still never counts.

## 23.0.0

**Breaking: a document portion is reviewed on your side before it is
submitted; the server no longer checks portions in the background.** A new
read-only role, `model-reviewer` (`conport:model-reviewer` in Claude Code,
`npx -y conport@^0.9.0 agent model-reviewer` for a client without subagents),
compares a draft portion with its document and answers `missing` and
`invented` findings, each with its evidence. `npx -y conport@^0.9.0 arch review-input doc-N --portion <draft> -o <dir> [--findings <file>]`
writes its input directory outside the working tree. The author resolves
every finding as `fixed` or `dismissed` with a reason, reruns the reviewer
once on the fixed findings when there are any, and submits the portion with
the report in `review` (`reviewer`, `model`, `findings`, `recheck`). When the
reviewer fails twice, the portion goes without `review` and the user is told;
a report is never invented. The section PROJECT MODEL of the skill gives the
order, the ready commands `claude -p`, `codex exec --sandbox read-only
--output-last-message` and `cursor-agent -p`, the fields of `review` and
their limits; the Superpowers overlay and the backfill procedure review every
document portion before `arch_submit`. Both commands need the `conport` CLI
0.9.0, the first release with the role and `arch review-input`, and so do
`arch source` and `arch submit`, now named as `npx -y conport@^0.9.0`:
`arch source -o` of 0.9.0 leaves out the `review` the read answers beside the
portion, while 0.8 writes it into the file and that file submitted back is
refused. The other commands stay on `^0.8.0`.

As its last step before the answer, the reviewer checks every finding against
the `dismissed` findings of `previous-review.json` (in the recheck mode, of
`findings.json`) and drops each repeat — the same `subject`, `kind` and `name`
or the same thing under another name, a relation or a scenario as well as an
entity — while its evidence still stands. A ULID stands as evidence when
`blocks.json` holds it as the `ulid` of a block or of an item of a block
(`attrs.items[].ulid`).

The reviewer checks a document whose role in `meta.json` is `null` (no role
in the inventory) as `structure`, its scenarios included.

`arch_submit` takes `review` on a document portion and answers `review_id`,
the number of the stored report, instead of `check_id`. Four refusals are
new: `review_not_for_code` (a `code:` portion takes no `review`),
`dismissal_moved` (a `missing` or `invented` finding in `dismissed`: move it
into `review.findings` with `resolution: dismissed`), `review_reused` (the
report `arch_source` gave back, sent again: run the reviewer again, or submit
the portion without `review`) and `review_malformed` (a field of `review` left
out or off its rule). `dismissed` now carries only the
dismissal of the debt `step_without_relation`. A report belongs to one
submission: every later submission, even of a portion read back and sent
unchanged, is reviewed again. `arch_source` gives the current report beside
the portion under `review`; `arch_sources` and the source of `arch_scenario`
carry its summary under `review` instead of `check`.

The section PROJECT MODEL of the skill, the command list and the docs page of
the project model now say that `arch source` printed gives `review` as
`arch_source` does, while the file of `arch source -o` holds the portion
without `review`: that file submitted back without a new review is accepted,
and the portion owes `unchecked_portion`. They also name the required fields of
`review` — `reviewer` and `model`, and `kind`, `name`, `evidence` and
`resolution` of a finding — whose absence is `review_malformed`, and the
defaults of the others: `findings` empty, `recheck` `false`, `subject`
`entity`, `where` and `reason` empty.

The debt `mismatch` is gone, and a document portion submitted without a
review owes the debt `unchecked_portion` until it is reviewed and submitted
again. `arch_status` has no `checks` and no `retries`; the backfill blocker
`unchecked_portion`, with its `retry_at`, `action` and the exception for long
documents, is gone too — such a portion blocks the completion as a debt.

## 22.0.0

**Breaking: the server refuses ordinary growth past the epic ceiling; update
the plugin and the `conport` CLI together.** Older plugins file defects as
ordinary tasks and fail with `409 epic_growth_ceiling` when the ceiling is
reached; older CLI versions do not know Bug or the `kind: bug` plan label.
Every `conport` CLI command the plugin, its docs and the server's model debts
tell an agent to run now names `npx -y conport@^0.8.0`, up from `^0.7.3`: CLI
0.8.0 is the first release that knows Bug and the `kind: bug` plan label.

Plan sections labelled `kind: bug` create defects; the execution contract files defects with `kind='bug'` and follows the server prescription when an ordinary finding exceeds the epic growth ceiling.

Skills file confirmed defects as `kind='bug'` and polish or new work as
`kind='task'`. The server counts the epic growth ceiling; on
`epic_growth_ceiling`, execute the call in `suggestions[].call` for the tails
epic it names. Read `epic_progress.plan_tasks`, `ordinary_added`, `bugs` and
`growth_ceiling`; `growth_ceiling: null` means no ceiling. With a ceiling, the
server summary reads "ordinary after plan N of C, bugs B". The workflow run
summary reads "ordinary tasks added N of ceiling C; bug fixes B", or
"ordinary tasks added N (no ceiling); bug fixes B" outside that scope.
The Stop hook reads the epic’s `epic_progress` and marks growth only when
`ordinary_added > 0` and `growth_ceiling` is not null. Bugs stay visible as
open work without contributing to the growth marker.
Open Bugs and their epics lead `backlog.top` across milestones, ahead of
ordinary work of the current milestone; routine selection keeps that order
and its eligibility, readiness and review gates.

Workflows file confirmed defects as bugs and read the epic growth counters from the server. Ordinary findings refused by the ceiling go to the release tails epic, including the task workflow's Minor umbrella.

Bug is now a task kind across MCP, REST, the CLI, the dashboard and the Orca
panel. It follows the same review journal, time accounting, estimates and
hierarchy as an ordinary leaf. `has_open_bug` puts open Bugs and their epics
first without changing `effective_priority`. `conport task list` lists open
`task` and `bug` leaves outside epics in server order and marks Bugs; the Orca
panel preserves that order with a Bug label. `conport plan import` creates Bugs
from sections labelled `kind: bug`.
For all projects, the server enforces the growth ceiling on release epics
whose plan started after rollout. `epic_progress` exposes `plan_tasks`,
`ordinary_added`, `bugs` and `growth_ceiling` (null outside that scope), in
write echoes and epic reads; clients use these counters instead of recounting.
The refusal's ordered suggestions create a missing tails epic with `priority=1`
and file the work there. Its next milestone must be a release milestone;
otherwise `next_milestone` is null. Whenever the target tails epic has no
milestone, whether found or created, `ask_user_milestone` asks where it belongs.
The skills, the plan contract and the epic task of the Orca plugin file the
tails epic of the release one way. It is filed with priority 1. Inspect the next open milestone after the release: if it is a release, find the oldest open tails epic with the exact title in that milestone, or create it there; otherwise find or create it without a milestone, file the work, and ask the user which milestone it goes to. A defect task is no longer marked
by `The gap: ` at the start of its description: its kind `bug` says so, and
the epic workflow no longer counts growth itself.

The rest of the refusals of the link tools carry a code, the same on REST and on MCP, in front of one sentence that names the one thing to do. A link type outside its list — `relationship` of `link_items` and `get_linked`, `link_type` of `link_project` and `unlink_project`, and the REST `link_type` of `POST`/`PUT /links` and `POST`/`DELETE /project-links` — is `invalid_relationship`, instead of an argument validation dump on MCP and a generic 422 on REST. A `direction` of `get_linked` or `get_project_links` outside outgoing, incoming, both is `invalid_direction`. A project linked to itself is `same_project`, and a deletion of a project link that does not exist is `project_link_not_found`. On MCP each refusal reads `<code>: <sentence>`.

Breaking for REST clients: `GET /project-links` answers a `direction` outside its list with 422 `invalid_direction` instead of 400 with a string, and `POST /project-links` (400 `same_project`) and `DELETE /project-links` (404 `project_link_not_found`) give `detail` as an object with `error` and `message` instead of a string.

The background check of a portion drops a finding you dismissed under another spelling too, of the same `subject` and `kind`: arrows and colons aside (`FACT :Entity → :Entity` is `FACT Entity → Entity`), and an entity written `X (y)` with `y` as code (it holds `_`, `/`, `.` or `{}`) taken for the whole `X` or the whole `y` — `agent_event` goes with `Agent event (agent_event)`. A plain word in brackets makes another thing (`API_HOST (agent)` is not `API_HOST`), as do two wrapped names sharing only a part, a word more or less and another end of a relation; a relation — `Source type Target` or `Source → Target` — is never unwrapped, and such a finding stays. `X (y)` is unwrapped, on either side, for a `missing` finding only: an `invented` finding and its dismissal both name entities the portion holds and are compared by their whole names, so `cli/conport` and `Точка входа (cli/conport)` never take each other there. The `mismatch` debt and the refit of stored findings read dismissals the same way. The conport skill says that a finding about a relation is dismissed as an entity named `Source type Target`: `relation` is no subject.

## 21.0.0
Breaking: the nine tools of the entity graph and the semantic pass are retired — `entities`, `entity`, `entity_related`, `communities`, `community`, `graph_stats`, `semantic_pass_run`, `semantic_pass_stats` and `semantic_cleanup`. A call answers one hint: use the project model instead (`arch_names`, `arch_entity`, `arch_lookup`); the server keeps running the semantic pass itself. The tool-profile groups `graphrag` and `semantic` are accepted and list nothing until the next major release. Their REST routes (`/api/v1/graph/*`, `/api/v1/projects/{project}/graph`, `/api/v1/projects/{project}/semantic/*`) answer 410 with the same action, the dashboard has no graph page, the project export carries no graph sections (`schema_version` 5), and `conport api graph|semantic` answers with the hint. Every number of the entity graph came from a counter shared by the whole service, which is the reason they go.

No surface answers or takes a row number drawn from a counter shared by the whole service any more; every item is addressed inside its project. A context version is named by `context_type` and `version`, a custom-data entry by `category` and `key`: `item_history` takes `item_type='context'` with `context_type` and `version`, or `item_type='custom_data'` with `category` and `key`, and refuses `item_id` for them with one action; context answers and `context_history` carry no `id`. A link between items keeps a number inside its project, so `get_linked` shows small numbers that restart in every project; a number handed out before this release no longer finds its link. A cross-project link is named by its two projects and its type: `unlink_project(project, target_project, link_type)` replaces `link_id`, which is refused with one action, and `get_project_links` lists links by those three. `add_linked_task` and `get_block_backlinks` answer without `link_id`; `gap_list` carries no `context_id`. The command list in `references/command_list.md` shows the new addresses.

Every command the skills, their references, the docs, the commit guard and the `/conport:epic` workflow tell an agent to run now names the `conport` CLI as `npx -y conport@^0.7.3`. With the range `^0.7` npx took a cached 0.7.0, which has no `arch` command and answered `arch check` and `arch submit` with `unknown command 'arch'`; 0.7.3 is the first release with `arch`. The actions of the model debts `check_stale` and `removed_but_present` in the server's answers, and their mirror in the skill, name `npx -y conport@^0.7.3 arch check` too. The CLI 0.7.4 also exits 1, not 0, when it shows its help because a command group was run without its subcommand or the CLI without a command.

The Kind field of the Agent report form is a text input, so the form link fills it. The output format of `add_milestone` and `update_milestone` names a milestone as `milestone-<id>` and never by its position in the roadmap.

`render_current_architecture` shows only the decisions in force: a decision absorbed into a pattern, deprecated or superseded stays out of the render, as `list_decisions(only_current=true)` leaves it out.

A decision absorbed into a pattern is no longer `current`: `get_decision`, `list_decisions`, `search` and the decisions of an `arch_entity` card (and of the REST card of an entity) give it `superseded`. The read surfaces name the patterns that absorbed it in the new field `superseded_by_patterns`, and each decision of the card now names what replaced it, as `get_decision` does: `superseded_by` lists the decisions that supersede it and `superseded_by_patterns` the patterns it was absorbed into, each null when there is none. The conport skill's *Decision currency* follows `superseded_by` to a decision or `superseded_by_patterns` to a pattern.

`get_linked` pages by link number: `after` returns the links numbered above it, and the answer's `next_after` starts the next page, null on the last one. The REST `GET /links` pages the same way with `after` and `next_after`; `limit` and `offset` still work as before. While links are being written or deleted, a walk by `after` returns exactly once every link that existed at its first page and still exists; a link written meanwhile may come back or not.

The REST `GET /links` with `item_type` and no `item_id` gives the links with an end of that type; `item_id` without `item_type` is refused with 422 `item_id_without_item_type`, and a type outside the vocabulary of the link tools with 422.

The background check of a portion keeps only the findings that hold against the portion: a finding in both lists, an invented thing the portion does not have and a missing thing it has are dropped, names compared without case, extra spaces, outer quotes or one closing period, so the `mismatch` debt names fewer, real differences. `arch_status` counts under `unlinked_decisions` only the decisions in force: one absorbed into a pattern is not owed an entity.

The background check of a portion no longer cuts the model's answer about a long document mid-JSON: the answer gets room for 16 384 tokens instead of 4096, so the check stops counting such an answer as off the schema. A check whose attempt failed waits for the nightly retry with its reason: `arch_status` lists it under the new key `retries` (`source`, `reason`, `retry_at` — when the nightly run checks it again), and the `unchecked_portion` blocker of `arch_backfill` gives the same `retry_at`. An answer the LLM still cuts at its limit closes the check `failed` with the new reason `answer_truncated` at once, without a nightly retry; the check in `arch_status` and the blocker carry its one `action`, which splits the document.

The `conport` CLI reads the links of an epic or a document the same way, by `after`, in `plan import`, `plan pull`, `superpowers migrate`, `superpowers relink` and the `epic` commands: a link written or deleted while it reads no longer makes it list a link twice, miss one that was there when it began, or write a link the epic already has a second time.

The background check of a portion shows the model the findings you dismissed, grouped by their reason, and tells it to raise none of them under another name, nor another finding a reason covers just as well; the server still drops a finding only by the same name. A reason written as the class of the finding ("a function, smaller than the model") keeps away the other findings of that class. A request that would pass its size limit with the dismissals is sent without them rather than skipped.

`link_items` and the REST `POST /links` refuse a link to an item the project does not have with `item_not_found` (REST 404) and write nothing; the REST body takes an end type from the vocabulary of the link tools and `document`, which it writes as `doc`; any other word is refused with 422 `unknown_item_type`. The descriptions of `link_items` and `get_linked` say that their schema lists the canonical kinds and that `document` is taken too, as a synonym of `doc`, though the schema does not list it.

`link_items` and `get_linked` take an item type as the REST link routes do: `document` is accepted and read as `doc`, and a type outside the list is refused with `unknown_item_type` and the same sentence REST answers, naming the types to pass, instead of an argument validation dump. A missing end of `link_items`, and a missing entity of `get_linked`, is refused as `item_not_found: <sentence>` or `entity_not_found: <sentence>` — the code and the sentence the REST link routes answer — instead of the bare sentence. An `after` of `get_linked` outside 0 to 2147483647 is refused the same way, as `invalid_page: <sentence>`.

An epic does not bump a version. It writes its changes into the changelog of the unit under `## Unreleased`; the version is bumped once, at the release step, after every epic of the release milestone has merged, and that one bump is the freeze of the release. Parallel epics of one milestone that each bumped shipped diverging numbers. The freeze section of `references/backlog-discipline.md`, the *BACKLOG DISCIPLINE* line of the conport skill and the *Release* section of `conport-roadmap` say so. So do the execution contract `superpowers-conport` writes into a plan and the rules of the epic task of the Orca plugin, so an executor that reads no project instructions gets the rule with the plan.

A finding made after the release epic is frozen at the version bump, and work that can be done right after the push — a live check after the deploy, a dry run on an environment — no longer go to an epic of the next milestone: they go to the tails epic of the release — one per release, filed at the first such finding, attached to the milestone right after the release and taken into work first after the push, before any other milestone. It is filed with priority 1, and only when the open milestone right after the release is a release milestone itself: when it is a standing list (the waiting milestone, the backlog without a date) or there is none, ask the user which milestone the tails go to; the plan contract and the finish mode of `superpowers-conport`, the epic task of the Orca plugin — whose reasons to stop now include that question — and the roadmap page of the docs say so too. It holds no waiting work and is never closed as CANCELLED because it waits; work that waits on another party's service, a date or a measurement window still goes to the waiting milestone, and a defect in this release's code is still closed before the push. The *BACKLOG DISCIPLINE* lines of the conport skill, `references/backlog-discipline.md`, the rules and the *Release* section of `conport-roadmap` and the execution contract `superpowers-conport` writes into a plan say so; the contract no longer lets a finding that must wait be closed as CANCELLED. A filed finding goes to an executor as the next action: a report "after the epic I found N problems" as text, with no task numbers and no work started, is forbidden, and the epic is not ready while one of its findings is open. The red flags of the roadmap skill gain both thoughts. The epic workflow files every finding as a task of the current epic. The epic growth ceiling bounds that: an epic takes max(3, floor(0.3 × plan tasks)) ordinary tasks added after the plan. A defect never counts and always stays in this epic — a review's Critical and Important, a gap hunt's Blocker and Should-fix, a confirmed behaviour defect; polish from findings counts — a review's Minor left after the pass, a task from a Note's answer — and so does new scope. In short, a behaviour defect always stays in this epic; an ordinary finding past the growth ceiling goes to the tails epic of the release, and readiness does not wait for it. The tails epic of the release has one title, `Tails of release <title of the release milestone>`, looked up before one is filed, so a session and the epic workflow never start two. The same rule is carried by the plan contract `superpowers-conport` writes into a plan and by the review agents (`sdd-final-reviewer`, `sdd-gap-hunter`). The epic workflow counts toward the ceiling every child of the epic without a plan section — a task added by hand too — except a child the words of a defect mark; a defect task filed by hand starts its description with `The gap: `, or in an epic with a plan it counts as ordinary work (in an epic without a plan, as one of the tasks the ceiling is measured against). `/conport:task` files the review minors it leaves open as `Review minors left on task-<id>`: a task of the task's epic while its ceiling has room, else a task of the tails epic of the release; a task with no epic has no release milestone, so its minors wait in a progress entry and the person names the milestone; the "Workflow run tails" epic is no longer used.

The finish mode of `superpowers-conport` files a ledger finding under the same ceiling — past it into the tails epic of the release, a new one attached to the milestone right after the release, a defect always into the epic — counts a finding already filed in that tails epic as filed, and reminds in both its reports that the ledger covers neither the final review's findings nor the gap hunt's (Blocker, Should-fix, Note).

`/conport:epic` now needs the tool profile `core,tasks,milestones,documents,arch`, because the workflow calls `list_milestones`; a connection narrowed to the profile of the 20.6.0 entry (`core,tasks,documents,arch`) must add `milestones`. The `superpowers-conport` skill now needs `core,milestones,links`: its finish mode reads `list_milestones` to find the tails epic of the release. `/conport:task` now needs `core,tasks,milestones,documents,links`: its accounting reads `list_milestones` to find the tails epic of the release for the review minors it leaves open. The hooks now need `core,tasks,milestones`: they watch `delete_task`, a tool of the `tasks` group, to drop the cached `[TAILS]` rows, so a connection narrowed to their former profile `core,milestones` must add `tasks`.

The workflows hold the version rule mechanically. Before READY, `/conport:task` (before its merge) and `/conport:epic` (after its last merge) compare every version carrier of the units the project's manifest `.conport/units.json` lists with the base branch, through the helper's new `versions` command. The manifest is the project's, at its repository root, read as of the start of the run: a list of units, each with its carriers — a path, or a directory and a file name, and how its version is read (a field of a JSON file, the first group of a regular expression, or `metadata.version` of a skill). A project without the manifest has no comparison: the run passes and says so in one note; a manifest that cannot be read refuses READY with "Fix .conport/units.json, then run again: …". A difference refuses READY with one action, "Restore the version of <unit> as <base> has it; units are raised only at the release step.": a task run fails with `VERSION_RAISED` and merges nothing (a head a rebase made is checked again before its merge), an epic run files the action as an unmet criterion of its goal. The release step is not run through either workflow, and the roadmap skill says so: when the default branch is ahead of the published one at the start of a run and already differs from it — a release step not pushed yet — the action is "Push the release step first, then run again: …" (`RELEASE_NOT_PUSHED`), never a restore; when it is behind the published one or diverged from it — a release pushed from another checkout — the action is "Update the default branch from origin/<branch> first, then run again." (`BRANCH_BEHIND_ORIGIN`). In both cases an epic run asks you instead of filing a child. A check that does not answer, or a carrier whose version neither side can read, refuses READY too.

The Stop hook that holds a turn while an epic the session changed has open children no longer lets the turn end as planned: it says the epic is not done — dispatch the open children now, or name the reason each cannot start. A conport `add_task`, `update_task` or `delete_task` now drops the cached `[TAILS]` rows, so the next message no longer names a child closed or deleted a moment ago as open. Deleting a child of an epic now also marks that epic as changed in this session, so the Stop hook holds the turn while the epic has open children, as it does after `update_task`.

## 20.6.0
A project that lived before its model can now fill it. The conport skill ships the procedure `references/model-backfill.md`, six steps in order: the skeleton of the code, unit by unit, as `code:<unit-name>` sources (no tool of its own builds it); an inventory document "Model backfill: inventory" that gives every document a role; a pass over the documents with a role, oldest first; the things no longer in the code, marked by the portion of "Model backfill: result"; the active decisions attached to entities; and the debts cleared. The user of the project approves the inventory and reads the result; the rollback runs only on the user's word.

A document has a role in the model: `structure` (what exists now), `history` (what has been replaced) or `none` (no portion). `update_document` takes `model_role`, `get_document` and `list_documents` return it and `list_documents` filters by it. A document with the role `structure` or `history` submits a portion whatever its type; the role `none` withdraws the portion of a document, and `history` keeps it and deletes its scenarios. A history source sets no current state and carries no scenarios: a scenario in its portion is refused `scenario_malformed` by the rule `history_source`, and the background check raises no whole-scenario finding for it.

A new tool of the group `arch`, now twelve: `arch_backfill(project, state)` starts (`in_progress`), completes (`completed`) or declines (`declined`) the backfill, with the refusals `backfill_not_ready`, `backfill_not_started` and `backfill_already_started`, each with its action. While the backfill runs, a document with a role and no portion is the debt `no_portion`, and `init` folds those debts into one line, "Backfill: K of M documents submitted" — a notice for a session that does not run the backfill; `arch_status` gives the active decisions without an entity under `unlinked_decisions`, a page at a time with `unlinked_after`. `init` offers the backfill to a project with documents older than its model until it is started or declined: only a session with a person — `init` called with `questions=true` — gets the line that offers it; a routine or a subagent gets the key `offer` alone. The agent shows the offer to the user once; the offer is declined with `arch_backfill(project, state='declined')` after the user declines it. `npx -y conport@^0.7.3 arch withdraw --all` reports every source of the project, and with `--apply` withdraws them all — only on the user's word.

The Superpowers overlay's step *Finish* gains one action: in a project whose model has `code` sources, after an epic that changed the code is merged, submit the skeleton of the units it touched again and run `conport arch check`.

## 20.5.0
The project model gains behaviour. A portion now carries the **scenarios** of its source in `scenarios`, next to its entities and relations: a `sequence` (messages between participants, with `call`, `reply` and `async` steps, an interface `via` and `alt`, `opt` and `loop` bands), a `states` scenario (the life of one thing, with one initial state and the final ones) and an `activity` (a process with decisions, parallel paths and waits, each performer in its own lane). Participants, subjects and performers are entities of the model, named as in `arch_names`; a scenario is grounded in a block of its document or, in a `code:` portion, in a `path` or `symbol` anchor, and belongs to that one source. Without the field the scenarios of a source stay, an empty list deletes them, a list replaces them; a scenario keeps its number under the same name or with `renamed_from`, and `takes_over` moves a scenario of another source to the one that changes that behaviour. Two new tools of the group `arch`, now eleven: `arch_scenarios` lists the scenarios and `arch_scenario` reads one with its participants, states or nodes and steps. `arch_source` gives the scenarios back in the form of a submission, and the card of an entity (`arch_entity`) lists the scenarios it plays a role in.

The write-time check gains eight refusals, each with its one action — `unknown_scenario_kind`, `unknown_node_kind`, `scenario_participant_missing`, `scenario_participant_removed`, `scenario_ref_unknown`, `scenario_malformed`, `scenario_name_taken`, `scenario_too_large` — and the model two debts: `step_without_relation` (a step of a sequence between entities the model does not relate, dismissed with a reason by a one-off record in `dismissed`) and `scenario_participant_gone`; a debt of a scenario carries its `scenario_id`. The background check compares the scenarios of a document portion with the document, and a finding and a dismissal now have `subject` (`entity` or `scenario`) and `where` — the text of a step, or `whole_scenario` for a behaviour the portion has no scenario of. `conport arch check` (CLI 0.7.3, inside the `^0.7` range the skill names) checks the anchors of the scenarios of `code:` portions too.

The conport skill's section *PROJECT MODEL* gains the part *Scenarios*: which kind fits what a document shows, an enumeration against `states`, the fields, the rules of each kind and the limits with how to split a larger scenario, `takes_over` against leaving a repeated behaviour out, a portion with a scenario of each kind, the refusals and debts of scenarios, and a `code:` portion with a scenario and its anchor. When no kind fits, the agent submits no scenario, files a `missing` report as *REPORTING TO THE SERVICE DEVELOPERS* says and dismisses the whole-scenario finding for that reason. The Superpowers overlay submits the scenarios of a spec in the same portion, right after `plan import`. Scenarios need a server of this release: an earlier server refuses a portion with `scenarios` — `arch_submit` as `portion_invalid`, the REST submission and `conport arch submit` with a 422 body-validation error on `scenarios` (`extra_forbidden`).

## 20.4.0
An agent now tells the conport service developers about a problem of the service itself as a public GitHub issue in `shaurgon/conport-plugin`. The plugin repository gains the issue form *Agent report* (title prefix `[agent-report] `; the form also sets the label `agent-report`): the kind — `defect`, `missing` or `unclear-refusal` — what was called, what was expected and what came back are required, the refusal code and the skill version with the client are optional, and the form says the issue is public. The conport skill gains the section *REPORTING TO THE SERVICE DEVELOPERS*: it files when no scenario kind fits what the project needs to show, when an entity type or a link type the work needs does not exist, when a refusal does not say what to do or its action did not help, and when a tool behaves differently from its description; it describes only the service's behaviour and never puts project content, client or person names, or secrets into the issue; every report's title starts with `[agent-report] ` — the title, not a label, marks it, since GitHub drops labels an outside author sets; it shows you the title and the body and posts nothing until you agree, and a run with no person at it — a routine, a subagent, a scheduled run — never posts but puts the report into its summary; with `gh` it searches the open issues with that prefix, comments on a match instead of opening another, otherwise files the issue, and tells you its URL; when `gh` refuses — not logged in, no network or a sandbox block, `403`, a rate limit — it does not retry and takes the path without `gh`; without `gh` it first gives you (or opens itself) the search link of the open agent reports, so that a match gets your comment instead of a new issue — a match the agent found comes to you as its URL and the text to add there, and the agent never says the comment was posted — then a link to the form with every field filled, and says the report is not sent until you submit it; and if a secret got into an issue or a comment it tells you to revoke and rotate it at once and then to take it out of the text the way project content is taken out — by its place, since GitHub keeps an edited text's earlier version in its edit history and only its web page deletes a revision, which `gh` cannot: it tells you to delete a comment posted for the report, and to edit the content out of an issue filed for the report and delete the earlier revision in its edit history — or, when you cannot, it asks for the issue's deletion — and for someone else's issue it asks for the content's removal; to ask, it writes a comment that never repeats the content, shows it to you and posts it only after you agree with `gh issue comment` — without `gh`, or when `gh` refuses, it gives you the issue's URL and the text to post and never claims it was posted. The closed type sets of the project model and the error handling of the skill point at the section, and a new use-case page describes the channel.

A call that fails again on a database or server error after the one retry the error asks for is filed as a `defect`, and the use-case page lists the case. A session with you that finds a report in a subagent's or a run's summary takes it through the same steps, and the `conport-routine` skill puts such a report into the run's `summary` in full. The use-case page says the issue goes out with `gh`, or through the form when you submit it, and the live docs page of the project model points a type the closed sets lack at the reporting section. A report an agent of `/conport:task` or `/conport:epic` meets reaches you too: every judgement step of a run may answer `service_reports` with a title and a body for each report instead of filing it, the run returns them in its ledger as their own list `service_reports` — empty when no agent reported — and `service_reports_action` tells the session to take each one through the steps of the skill's section that a session with a person takes after writing a report, so it is shown to you and posted only after you agree.

## 20.3.0
The project model replaces the diagrams. A project now keeps a model of what its system is made of — entities of eight types (`person`, `external_system`, `unit`, `component`, `interface`, `store`, `data`, `setting`) and relations of eight (`contains`, `calls`, `starts`, `reads`, `writes`, `derived_from`, `replaces`, `references`) — built from portions: what one source says, a `spec` or `architecture` document (`doc-N`) or a part of the code (`code:<label>`). The new tool group `arch` holds nine tools: `arch_submit` and `arch_withdraw` write a portion, `arch_source` and `arch_sources` read the portions, `arch_names` lists the names of the model a page at a time, `arch_get` returns a slice of one of four views (`composition`, `neighbourhood`, `contribution`, `data`), `arch_entity` an entity's card, `arch_lookup` the entities at an anchor, and `arch_status` the debts of the model. A refused portion is answered with every error at once, each with its code and one action. The `conport` CLI (`npx -y conport@^0.7`) gains `arch submit`, `arch withdraw`, `arch source` and `arch check`, the local check of the model's anchors against the code, which sends only the outcome. `init` returns the section `arch` — up to five debts of the model, each with its action — when the model owes work. The conport skill gains the section PROJECT MODEL: when to submit a portion, which type a thing takes, the rules of the model, every refusal with its action, the debts of `init`, an example portion of the code for one unit and when to run `conport arch check`; the Superpowers overlay submits the portion of a spec right after `plan import`; a new live-docs page `projects/architecture-model` describes the model. The diagrams are gone: `list_diagrams` is removed and answers with a refusal that points to `arch_get`, documents of the type `diagram` are deleted with the type, and the gap `diagram_stale` is no longer raised. The tool-profile group `diagrams` stays accepted in 20.1.0 as a group that lists nothing, and goes away in 21.0.0. A number outside the 32-bit integer range is answered as a number the project does not have, never as a server error: `arch_entity` and `arch_get` with such an entity or document number refuse with `entity_not_found` and `document_has_no_portion`, a decision of a portion with such a number is `decision_not_found`, `link_items` refuses an end of any kind with such a number with `item_not_found` (an `entity` end with `entity_not_found`), and `get_linked` with such an `item_id` answers an empty list; `get_linked` with `item_id` 0 keeps to that item instead of listing every edge of the project.

A resubmission that drops an entity only its source held while a relation of the portion still names it is refused with `relation_endpoint_missing` and the action to return that entity to `entities` of the portion, which the skill repeats under its table of refusals; an end no source has keeps the action that names `arch_names`.

The `/conport:epic` workflow runs `conport arch check` itself after the last merge of a run, when the project has portions with anchors, and its report carries the outcome under `anchor_check` — the counts the CLI printed, or the command to run by hand when the check could not run; `/conport:epic` now runs on the tool profile `core,tasks,documents,arch`. A document portion over 150 entities is refused with an action the agent can take: move whole units with the entities they contain (or the components of a unit over 150 entities) into a new `architecture` document, submit its portion first with that document's blocks, then the document's portion without those entities but with all their relations and with them in `dismissed`. A `code:` portion over 400 entities is refused with its own action: split it into one label per unit or per component.

An epic is not declared ready while a finding of it is open. Every finding not fixed in the same pass — a gap hunt's Blocker, Should-fix and Note, a review's Critical, Important and Minor — becomes a task of the current epic and is done before the epic is ready; a Note only you can answer is asked at once and the answer becomes the task, and the report names the task numbers instead of listing the findings. The review of a task filed from a finding reports every severity, and its author fixes all of it, Minor included, before that task merges: nothing from it is filed anew or dropped, and only a behaviour defect outside that task's diff becomes a new task. The *BACKLOG DISCIPLINE* lines of the conport skill and `references/backlog-discipline.md` say so, and the release freeze keeps a finding made after the bump as a task of the next milestone's epic. `conport:sdd-gap-hunter` and `conport:sdd-final-reviewer` propose a task — a title and one or two sentences — for every finding, and a gap hunter's Note carries the question to put to you, a column of its findings table. `/conport:epic` gains a findings round before the acceptance: every finding still open becomes a child of the epic. A review minor its fix round left open (one child per task it came from) and each gap the verifier confirmed run the road of a plan task — brief, implementer, review, merge; a Note and a gap nobody could verify are filed with their question and held for you, never run, so the epic stays open until you answer. The reviewer of a finding task is told to report every severity, and a minor it cannot fix holds that task's merge. A finding the run could not give a child holds the epic open, is named under `unfiled_findings` with its brief and question, and is filed at the accounting as a child of the epic, one per finding; a closed child of the same title is never taken for it, and a finding titled like a task the run already knows is handed over under a title of its own. The run ledger lists the children under `findings`, the closing resolution counts the finding tasks and the findings held for you apart from the plan's tasks, and the gap hunter's answer gains `question` for a Note. A held finding's question reaches you through the session that leads the epic in Orca: it asks you each question at once, makes your answer a section of the plan bound to the held task by its marker — or cancels the task when you drop the work — and binds every `unfiled_findings` entry — already filed as a child of the epic — to a plan section the same way, with its brief as the requirement, so the next run executes them and nothing is filed twice; an entry the accounting could not file becomes a section without a marker, and the import creates its task. A held child waits for you on every later run too: by the words `Held for the person:` its description starts with, a run without a plan section for it — `allowNoPlan` included — never hands it to an implementer, and the run summary names it as waiting for the person. In `/conport:task` and `/conport:epic` alike, a review with any open finding, a minor too, is journalled `changes_requested`, and its fix round is a `fix` entry; a minor that round leaves open no longer reads as an approval — the run records it with a `fix` entry and an approving `review` of its own that list the open minors and where they went. No finding is left as a line any more: in `/conport:task` a minor its fix round leaves open is always filed as one follow-up task — a child of the task's own epic when it has one, under the "Workflow run tails" epic otherwise — and in `/conport:epic` it becomes a task of the epic; the `fileMinors` argument is no longer read.

## 20.2.0
A task that changes behaviour a spec describes — a text the spec quotes, an interface, the order of steps, a structure — now changes the spec in the same task, with the block tools (`update_block`, `insert_block`), before the task is closed. "The epic is closed" and "the code is the source of truth" are no reasons to skip it: a spec stays the description of the system until another spec replaces it. A task filed from a finding, after its epic is closed too, names in its acceptance the section of the spec it changes or says it does not touch the spec; work with no spec is not affected. The rule is one line of the conport skill's *BACKLOG DISCIPLINE* section with its full text in `references/backlog-discipline.md`, and the execution step of the Superpowers overlay says the same. `conport:sdd-implementer` and `conport:sdd-fixer` edit the spec by blocks when their change alters behaviour it describes and name the changed blocks in their report; an agent without the ConPort MCP tools makes the same edits with `conport api document-blocks update-blocks` and `conport api document-blocks blocks-post`. A spec edit never enters the git diff, so `conport:sdd-task-reviewer` reads the blocks the report names itself (`get_block`, or `conport api document-blocks get-blocks`) and reports a diff that changes described behaviour with no changed block behind it as an Important finding; `conport:sdd-final-reviewer` checks the branch against the spec both ways — described and not built, and built otherwise than described — and reports both as Important. The reviewers only find the miss; they still edit nothing. Under `/conport:task` and `/conport:epic` the brief names the spec document when the run knows it, the implementer answers with the blocks it changed (`spec_blocks`, written into its report entry), a fixer names the blocks of its fix in the finding's note, and the review — of a task and of a gap fix — reads those blocks; a run whose work has no spec document is unchanged. The workflows now name the block tools, so a connection narrowed by a tool profile needs the `documents` group for them: `/conport:task` runs on `core,tasks,documents,links` and `/conport:epic` on `core,tasks,documents`.

## 20.1.0
The plugin ships a fourth skill, `conport-roadmap`: the rules of the ConPort roadmap the agent reads before it takes a task into work, files or moves an epic or a task, calls a task waiting, closes an epic or a milestone, talks about a release, and reports open work to you. A release milestone holds the epics that ship in it; work that waits for a deploy, another project or a measurement lives in a standing waiting milestone, and undated work in a backlog milestone; an epic is either all before the deploy or all waiting; a task is closed when its code is ready, and a check after the deploy is a new task after the release; a waiting task names a reason checked with `get_task`; nothing is said about a version bump while the release milestone has open children; and a report to you comes as two lists, the release milestone and what waits. The conport skill gains a short *BACKLOG DISCIPLINE* section, with the full text in `references/backlog-discipline.md`: what to record and what not to, a decision with a list of work turns each item into a task at once, a question from you is answered before anything is filed, related tasks start with an epic, a finding becomes a task only after it is checked and only when it matters (Critical or Important in a review, a Blocker in a gap hunt, a confirmed defect of behaviour — each a task of the epic, done at once), a gap hunt's Should-fix is listed for you at the end of the run and becomes a task of the next piece of work on your word, a finding from a finding only when it is a behaviour defect, an epic that grows past 30% of its plan stops for your word, an epic's progress is counted by its open children, a release epic is frozen at the version bump, and a task left in IN_PROGRESS by an interrupted session is reported to you at the start of the next one. Its WORKFLOW table points at the roadmap skill, and its roadmap section now says a release milestone holds its epics instead of calling it an empty point, and that every epic is attached to a milestone; the roadmap page of the live docs and the descriptions of `add_milestone` and `update_milestone` say the same. A connection narrowed by a tool profile needs `tasks,milestones` for the roadmap skill. The install pages name the new skill: the Cursor command installs all four skills, the command for other agents installs `conport` with `conport-roadmap`, and Claude.ai gets a second zip, `conport-roadmap-skill.zip`, in the `skills-latest` release.

## 20.0.1
A piece of work now follows one cycle: a task before the design, an epic with the approved spec, the plan and its tasks in that epic. Work that comes before a design is tracked as one task, and no epic of design tasks is made before the spec. In the Superpowers overlay the step that uploads the spec creates the spec's epic right away — `add_task` with `kind='epic'`, the goal and the acceptance criterion of the spec as its description and a milestone by the project's roadmap rules — links the spec to it with `clarifies`, one spec per epic, and closes the task the design started from with a resolution naming the spec and the epic; an epic with no plan and no tasks is a normal state to pause in. The plan step imports into that epic, `npx -y conport@^0.7 plan import <draft> --spec doc-N --epic <id>`, which creates the `plan` document and the epic's tasks and no second epic; the form without `--epic` is left for a plan with no design behind it. The Planning table of the conport skill carries the three steps. The `superpowers-conport` bridge and the commit guard name the spec's epic in every `plan import` they prescribe for a plan with a spec, and with the overlay off the bridge takes the epic the spec already has instead of creating another.

## 20.0.0
**Breaking: the plugin's agents no longer serve the dispatcher run of the `conport` CLI (`conport epic run`), and CLI 0.7 has removed it: the command does nothing and refuses with `command_removed`.** A run of `conport@0.6.x epic run` with the agents of 20.0.0 does not reach its end: the gap hunter and the final reviewer no longer submit their findings to the run. Stop a run that is going with `npx -y conport@0.6.3 epic stop <N>` before you update the plugin. The order of handing findings over is gone: `conport:sdd-gap-hunter` and `conport:sdd-final-reviewer` run no `conport epic findings submit` and write no record — their findings go back in their answer to whoever started them, a workflow or the session that leads an epic by the subagent-driven development skill, and that session decides what each finding becomes. The final reviewer is started by that session once per epic, after every task and the tasks of the gap hunt have merged. `conport:sdd-implementer`, `conport:sdd-task-reviewer` and `conport:sdd-fixer` keep working the task journal through the ConPort MCP tools or the `conport journal` commands when the brief is in the journal, without the rules that held only for a dispatcher run: after `conport task block` the agent stops, and the answer comes with a new dispatch from whoever started it. `/conport:task` and `/conport:epic` work as before. Every `conport` CLI command the plugin writes — in the skills, the Superpowers overlay, the commit guard and the install guides — is now `npx -y conport@^0.7`, up from the `^0.6` range.

## 19.2.0
In the Superpowers overlay a spec is checked while it is still a draft. The spec review and the gap hunt (`conport:sdd-gap-hunter`) work on the draft file in `.superpowers/drafts/`, given the draft's path and the goal as the user stated it, and their findings go into the draft; the user then approves the draft with the findings in it, and it is uploaded to ConPort once. The step that hunted gaps in the uploaded ConPort document is gone, so an approved spec is no longer edited and uploaded again before the plan.

## 19.1.0
The plugin's agents also serve the dispatcher run of the `conport` CLI (`conport epic run`), where an agent of any kind is started in a role with only the task number, the project handle and the command that reads the brief. Each role works the task journal through whichever is available — the ConPort MCP tools or the shell commands `conport journal get` and `conport journal add` — and every command it runs carries `-p <handle>` of the run's project. The implementer and the fixer no longer stop on an ambiguity: they decide it by the spec, which outranks the plan, and record the decision in their report; `NEEDS_CONTEXT` is used only when the dispatch asks for questions. They stop the task with `conport task block` for two things only — an irreversible operation and a merge conflict that cannot be resolved without guessing. The implementer commits before its report, and in a reopened round reads the latest review from the journal — the run's own review asks for a rebase onto the epic branch or a green gate — and answers with one `fix` entry. The reviewer reads the brief, the report and the diff against the epic branch the same way and writes its verdict through MCP or `conport journal add`. The gap hunter submits its findings with `conport epic findings submit <N> --role gap-hunter` (severities `BLOCKER|SHOULD_FIX|NOTE`) as JSON on the standard input and still edits no file. A new read-only agent, `conport:sdd-final-reviewer`, reviews a whole epic branch against its spec after every task has merged and submits `CRITICAL|IMPORTANT|MINOR` findings with the same command and `--role final-reviewer`.

## 19.0.1
The `cycle` step of the task and epic workflows sends no status change after a journal entry the server has already moved. A journal entry written through the REST route now moves its task the way `add_task_journal_entry` does, and its answer says where (`status`) or why it did not (`move_refused`): the helper reports the move from that answer, and a refused move is reported as refused, the same as a refused status change was. An answer without `status` comes from a server whose entry moves nothing, and the helper moves the task itself as before. Starting a TODO or BLOCKED task before its report is unchanged.

## 19.0.0
Knowledge-base gaps and semantic-pass proposals are resolved by the server; there is no review queue left to work through. A daily pass over every project fixes what the server can fix on its own — a blocker whose blocking tasks are closed goes back to TODO, a dead routine run is finished as `aborted`, a task nested too deep moves up, an obsolete tag is removed, a non-canonical reference is rewritten, a dangling wikilink and a malformed callout are repaired — and settles every semantic-pass proposal by rule: applied at or above the confidence threshold, rejected below it. `semantic_pass_run` and `semantic_cleanup` settle their own proposals the same way. What only a person can decide comes to the agent as a question: `init` returns up to three in the new section `questions` — `id`, `gap_type`, `text`, `options` (`key`, `label`, `effect`) and `default` — and the new tool `answer_question(project, question_id, option)` passes the user's answer; its `outcome` is `resolved`, `dismissed`, `deferred` or `cleared`, some options return one `instruction` for the agent, and its refusals include `question_closed`, `question_not_found`, `unknown_option` and `epic_not_ready`, as well as the task-cycle refusals (such as `done_needs_review`) when an option closes a task. The `conport` skill asks the questions before the work starts, one at a time and in the user's language, and makes no call for a question left unanswered. A run with no person at it — a subagent, a routine cycle — calls `init(questions=false)`, and the `conport-routine` skill no longer triages gaps; the task and epic workflows pass `questions=false` too. **Breaking:** the tools `semantic_proposals_list`, `semantic_proposal_approve`, `semantic_proposal_reject`, `semantic_proposal_defer`, `semantic_proposals_apply`, `gap_ack`, `gap_dismiss`, `gap_dismiss_bulk` and `gap_undismiss` are removed and answer with one refusal that points to the questions in `init`; `init` no longer returns `gaps` or `cleanup_hint`, `get_agenda` no longer returns `housekeeping.fresh_gaps` or `cleanup_hint`, and `gap_list` lists the open (`detected`) gaps by default. Decisions are no longer extracted from progress entries. The session reflection hook is removed with its scripts, and the server answers its route with 410.

## 18.0.0
Documents keep no versions. An edit has always rewritten a document in place, so the history that `version`, `is_current` and `previous_version_id` promised was never written; the fields are gone and so is the tool `document_versions`. `add_document` and `update_document` answer with `id` and `tags`; `get_document`, `list_documents` and `list_diagrams` no longer carry a version, and `list_documents` lists every document that is not archived. Links and `doc-N` references that named an older version of a document now name the document itself. On REST the route `GET /projects/{project}/documents/{document_id}/versions` and the `current_only` filter of the document list are gone, and with them the CLI command `conport api documents versions`, which the CLI builds from the server's route table. An amendment of a spec is still logged with its reason. The `documents` tool group lists twelve tools.

## 17.1.0
The plugin ships four agents for subagent-driven development, listed among the agent types of Claude Code under the plugin's name: `conport:sdd-implementer` (one plan task end to end — test first, commits, a report), `conport:sdd-task-reviewer` (one task's diff, a spec-compliance and a code-quality verdict, read-only), `conport:sdd-fixer` (applies a review's findings to one task and nothing else) and `conport:sdd-gap-hunter` (what a plan or a finished slice is missing, read-only). None of them may start subagents of its own, and none pins a model: each runs on the model of your session. `/conport:task` and `/conport:epic` now dispatch their implementers, reviewers, fixers and the gap hunt as these types, so the standing procedure of each role travels with the agent while the run's prompt still names the task and the structured answer; the scout, the helper's steps, the rebase, the verification of the hunter's findings, the acceptance and the accounting run as general agents as before. Dispatched by hand, the agents take a brief and a report path, or a ConPort task whose journal holds the brief — the Superpowers overlay names them for SDD. `docs/workflows.md` lists which step runs as which agent. A type Claude Code does not know — the agents did not load, or the plugin is installed under another name — no longer stops a run: the same prompt goes once to a general agent, later dispatches of that type go there straight away, and the ledger notes `agent type missing: <type> — dispatched untyped`; any other refusal of a typed dispatch still stops the run. The implementer obeys a dispatch that forbids running tests and states the RED it would observe instead, and the gap hunter, which cannot write files, returns its full report in its answer.

## 17.0.0
**The update is required — plugin 16.x and CLI 0.4 do not work with the new server. Replace `CONPORT_PROJECT_ID` with `CONPORT_PROJECT_NAME=<handle>`; the handle is shown by `init`, `list_projects` and the projects page of the dashboard.** A project is now addressed by its handle — `pr` and 8 characters, e.g. `prk7m2qx9d`, fixed for the project's life and kept through a rename or a move to another team — or by its name as before (`<project>`, `pers/<project>`, `<team ID>/<project>`); the project's number is no longer accepted anywhere, and a string of digits answers like a project that does not exist. Every tool takes the project as `project` instead of `project_id` (`add_linked_task` included, in place of `source_project_id`), `init` returns `project` — the handle — and its summary reads `Project <name> (<handle>) loaded`, and rows, links and search hits name their project by its handle. The hooks read the project only from `CONPORT_PROJECT_NAME`, which takes a handle as well as a name: `CONPORT_PROJECT_ID` is no longer read, and while it is set every session starts with the line `CONPORT_PROJECT_ID is no longer read — set CONPORT_PROJECT_NAME to the project's handle or name` — without a name the hooks have no project. The session-start hook asks for the deny-list with `?project=`, the session reflection posts `project`, and the epic-tails tracker reads the `project` of a tool call; an epic recorded by 16.x in a session still open at the update answers 404 at Stop once, and the next session is clean. The task and epic workflows carry the project as a `project` string — the scout returns the handle, and the helper turns an address into the handle through `GET /projects/{project}` and addresses every path by it. The skills, references and install guides pass `project`, and every `npx -y conport@^0.4` the plugin writes is now `npx -y conport@^0.5`.

Work is handed to agents through the task journal. `/conport:task` and `/conport:epic` now need a ConPort API key — `CONPORT_API_KEY` or the api key option of the plugin — and without one refuse at their start with `ABORTED_NO_API_KEY`: set the key and run again; a workflow helper too old to say whether a key is set stops the run with `ABORTED_STALE_HELPER`: update the plugin. Every agent of a run gets the task number instead of the task's text: the run writes the brief into the task's journal first, and the agent reads it with `get_task_journal_entry` (`kind="brief"`) and the earlier entries with `list_task_journal`; in `/conport:task` a first brief that does not land stops the run with `ABORTED_NO_BRIEF` before any agent works, and a later brief of the run fails the task with `BRIEF_NOT_WRITTEN`; in `/conport:epic` a child whose brief does not land fails with `BRIEF_NOT_WRITTEN` and its agent is not dispatched, while the other children of the wave go on. The Superpowers overlay hands SDD subagents their work the same way, and nothing is written under `.superpowers/sdd/` any more. An entry written with the MCP tool `add_task_journal_entry` moves the task's status by itself, so no `update_task` goes around it: a `report` takes the task to REVIEW (a TODO or BLOCKED task is started first), a `fix` back to REVIEW, a `review` with `changes_requested` back to IN_PROGRESS for the next round; a `brief` and an approval move nothing, and the answer carries `status` when the task moved. An entry written through the REST route only writes the entry. `get_task_journal_entry` takes an `entry_id` or a `kind`, and with a `kind` answers the latest entry of that kind, and `list_task_journal` with `include_body` holds at most 200 000 characters of text per answer and names the next page in `next_offset`. `plan import` refuses a section that would create a task without a `**Goal:**` and an `**Acceptance:**` line, one line per section naming what to add, and a new task's description is its goal and its acceptance. A plan is tied to its spec and its tasks by graph links — plan `clarifies` task, plan `derived_from` spec — instead of `Spec:` and `Plan:` lines in task descriptions. The new command `npx -y conport@^0.5 superpowers relink` turns the `Spec:` and `Plan:` lines that earlier imports wrote into those links and removes the lines: without `--apply` it only reports what it would write and remove, with `--apply` it writes, and a line it cannot turn into a link stays in place with the reason in the report.

## 16.6.0
Specs and plans can live in ConPort instead of git. The Superpowers overlay is turned on per project by `.superpowers/config.json` holding `{"conport": {"superpowers": true}}`: the file at the root of the current worktree decides on its own, and the main worktree's file is read only when the current worktree has none, so the worktree of an epic branch follows the main checkout. With the overlay on, the session-start hook passes the overlay rules (`skills/conport/references/superpowers-overlay.md`) to the session — with or without `CONPORT_PROJECT_NAME` — and the agent prints `[CONPORT] Superpowers overlay: on`; an agent without hooks finds the same rules through the new **Superpowers overlay** block of the conport skill, which also offers the overlay on `create_project` when Superpowers skills are available. Under the rules a spec draft lives in `.superpowers/drafts/` until it is approved and uploaded as a `spec` document, a plan becomes a document of the new type `plan` with an epic and one task per section, and execution works on the plan pulled into `.superpowers/plans/doc-M.md`. The rules call the new commands of the `conport` CLI as `npx -y conport@^0.4`: `documents get doc-N`, `plan import <file> [--spec doc-N] [--epic N] [--milestone N]`, `plan pull <epic|doc-N> [-o <file>]` and `superpowers migrate [--apply]`, which moves the specs and plans the bridge had half-imported into ConPort documents and only reports without `--apply`; `documents get` and `plan pull` refuse to overwrite a local file edited since it was written unless given `--force`. The PreToolUse hook gains a commit guard: with the overlay on it refuses a `git commit` that adds a new file under `docs/superpowers/specs/` or `docs/superpowers/plans/` and names the command that moves the file into ConPort, while edits and deletions of existing files pass. The `superpowers-conport` bridge gains an overlay mode: its `import` writes nothing and names `plan import`, and its `finish` audits a pulled plan through the `.conport.json` file next to it. The conport skill gains the section **Epic in its own branch**: an integration branch `epic-<id>` with its own worktree, a branch per task merged into it after review and checks, and the release through the local main. `docs/workflows.md` says how to hand `/conport:task` and `/conport:epic` a plan kept in ConPort.

## 16.5.0
A task can be reviewed before it closes. The new status REVIEW sits between IN_PROGRESS and DONE, and every step of the review is an entry in the task's journal: `add_task_journal_entry` writes a `brief`, a `report`, a `review` with its verdict (`approve` or `changes_requested`) or a `fix`, and `list_task_journal` and `get_task_journal_entry` read them back by round. A task enters REVIEW from IN_PROGRESS after a report of the current round, closes as DONE after an approval with a resolution, and goes back to IN_PROGRESS — the next round — after changes are requested; a task with a report, fix or review entry closes only through REVIEW — cancelling and reopening it, promoting it to an epic without children or demoting it from a closed epic does not get around that, an epic never enters it, and each refused step names its one action (`review_needs_report`, `done_needs_approval`, `review_exit_not_allowed`, …). `get_task` shows the round and a summary of the journal, `init` counts and lists the tasks waiting in REVIEW, and `list_tasks` includes them by default. The `conport` and `conport-routine` skills describe the cycle, with the review always done by someone other than the executor, and the routine skill now needs the `tasks` group as well (`core,tasks,milestones,agenda,gaps,semantic,routine`). A `review` signed with the name of a `report` or `fix` of the same round is refused with `reviewer_is_author`. The task and epic workflows take every task they execute through the cycle and write its journal through the helper's new `cycle` command — a brief before the implementer starts, the report and REVIEW, the verdict, the return and the fix when changes are requested, then the close from REVIEW — signed `orchestrator`, `implementer` and `reviewer`. A task a run finds in REVIEW is reviewed on the branch an earlier run left instead of being implemented again, and without that branch the run stops with `ABORTED_IN_REVIEW_NO_BRANCH`; a task in REVIEW that a run wanted to block is reported as refused and left as it is.

## 16.4.0
`log_progress` refuses a link it cannot keep. `linked_item_type` and `linked_item_id` are given together or not at all, the type is one of `task`, `decision`, `pattern`, `progress`, `doc` (or `document`) and `routine_run`, and the pair names an existing item of the same project — anything else is refused, and the refusal says what to do: name an existing item, or send neither parameter. The REST routes that write a progress entry, the batch route included, hold the same rule. Entries written before it are still read and edited as they are.

## 16.3.0
A block edit no longer leaves a document whose blocks disagree with its text. `insert_block`, `update_block` and `delete_block` refuse an edit after which the body would read back as other blocks than the ones stored — a block set under a list that the list would take in, a block below an unclosed HTML comment — and the refusal names the one call to make instead: `update_block` on the list (`block_joins_list`) or `update_document` with the whole body (`block_edit_changes_blocks`). A code block a block edit sets under a list is stored as the fence it is written as, so writing the same body back no longer reports a change. The hint `init` gives a connection with a narrowed tool profile now tells the agent the one thing it can do — tell the user which group to add to the profile — names only the groups that hold a tool not listed, and is absent when the profile already lists every tool. The page on tool profiles lists the tools of every group and the profile each skill, workflow and hook of the plugin needs.

## 16.2.0
Tool profiles: a connection can name the groups of tools it wants listed — the header `X-Conport-Profile` or `?profile=` on the MCP address, for example `core` or `core,gaps` — and `tools/list` answers with those groups only. Nothing changes for a connection that names no profile, a tool outside the profile can still be called, and `init` says which groups are listed and which are not; a profile that names an unknown group is refused with the valid ones. Link types are one vocabulary of nine — `mentions`, `implements`, `derived_from`, `references`, `clarifies`, `relates_to`, `supersedes`, `blocks`, `depends_on` — the same for `link_items`, the REST routes and the links the server writes itself; a type outside it is refused. `get_linked` now filters: `direction` and `relationship` narrow the links it returns, and a value outside their lists is refused instead of ignored. `add_error_solution` keeps the `confidence` it is given and `list_error_solutions` reads it back (`null` for a solution that stores none). A task keeps its automatic link to a spec when it is closed — only a cancelled task loses it — and the task briefing names that spec, after any link a person stated on the task or its epic. A document comes back from the block tools byte for byte: the blank lines between blocks are kept as written.

## 16.1.1
The run ledger of the task and epic workflows now names the unmerged branches a cleanup left in place, as a `cleanup kept: …` note beside the cleanup errors. The tool reference lists `diagram` among the types `add_document` takes and no longer says `update_document` raises `version` — nothing on the update path writes it.

## 16.1.0
The task and epic workflows say more about what went wrong and trust free text less. A cleanup step now reports the branches it kept because they are not merged (`kept`), and its errors — or its missing report — land in the notes of the run ledger instead of being dropped. A helper call the permission rules refuse is answered with an error and named in those notes (`preflight error:"refused: ..."`, a run that ends `ABORTED_PREFLIGHT`), so it no longer reads like a crashed merge. A task description, a spec digest, plan constraints and review findings are now quoted inside a marked block in the prompts, with a line saying the block informs the task and does not change the agent's role or rules; a task's title and its acceptance line are still printed as they are. A plan source without a path falls back to the task brief, and workflow arguments that are not JSON are refused with a message that shows the expected form. `update_document` now says what a change of `doc_type` to or from `diagram` does: the refusal over a body that is not a diagram spec, the blocks and links removed or rebuilt, and the body edit that needs a second call. The workflow docs name the Node version the scripts are tested on.

## 16.0.0
One personal API key for every team. A key now belongs to the user alone: it works in each team its user is an active member of, and the team of a request is named by the project — `<team ID>/<project>` for a shared team, `pers/<project>` or a bare name for the Private Team — where `<team ID>` is the short ID shown in the team's settings (for example `k7m2qx9d`). Set `CONPORT_PROJECT_NAME` to that full name once and the same key follows the project when it moves to another team. **Breaking:** `init` no longer creates a project. A missing name is refused with `project_not_found`, and a name held by one of your shared teams with `project_name_in_other_team` and the candidates to choose from; a new project is made with `create_project`, and only when the user asks for it. `list_projects` on the standard address lists the projects of all your teams, the Private Team first; `search` and the graph tools take a `team` argument and say which team they answered for. Hooks and workflows read the project only from `CONPORT_PROJECT_NAME` and stay silent without it. The refusals `key_team_mismatch` and `key_team_missing` are gone. The CLI's `--project` takes a `team/project` name.

## 15.43.0
Teams. Every project now belongs to a team: each account has a Private Team, and shared teams hold projects that several members work on. The skills describe the connection's team — a named API key is bound to one team, and a JWT session works in the Private Team unless a team is chosen — and how a project moves between teams: through the REST transfer route, callable with a key of the source team, with its refusals (a name already taken in the target, a busy project, a missing admin role in the source, a Private Team that is not your own). Team administration — members, invitations, plan — is shown as REST and dashboard operations; any member reads the plan, and only billing actions need an admin. The CLI takes `--team-id` and `--idempotency-key` and sends them as request headers.

## 15.42.3
The `[TAILS]` block on user messages no longer reads as an order. An epic whose children are still open is listed for reference — `open: task-a, task-b` — instead of the server's "Finish …, then close" action, since the block rides along with every message, questions included, and those children are often not doable yet. Only an epic with nothing left open keeps its action line, "Close epic task-N with a resolution". The first message of a session no longer prints the block at all: `init` already reports the same tails.

## 15.42.2
The Stop hook for epic tails now lists only the epics the nearest release waits for: those attached to the open milestones up to and including the first open release milestone. Epics after the release, or on no milestone, no longer hold the turn. When the roadmap has no release milestone, every session tail is listed together with a reminder to create one (`add_milestone` with `is_release=true`). A child's status change (for example TODO → IN_PROGRESS) is no longer a new composition, so it does not hold the turn again.

## 15.42.1
The Stop hook for epic tails no longer holds every turn with the same list. It holds a turn once per composition of the open children of the session's epics — which epics, which children are open, and their statuses — and lets later turns end freely until that composition changes: a child closes or changes status, a new child appears, or another epic joins. It keeps its own per-session memory, separate from the `[TAILS]` block printed on user messages.

## 15.42.0
The epic-tails reminder now watches the epics your session actually touched. A new Stop hook records every epic the session changed — a task added under it, a child's status moved — and when the turn ends while any of those epics still has open children, it holds the turn once and lists them: if the turn reports the work as done, it is not, and the open children must be named to the user; otherwise the turn ends as planned. The "at most three open" threshold of the `[TAILS]` block no longer hides these session epics, and an epic that grew after work started is shown first. The `[TAILS]` block on each user message is now printed only when its composition changed since the previous message, instead of repeating the same text every time.

## 15.41.0
Architecture diagrams are now authored the way a person draws them: the spec places every box on a grid (`layout` plus `row`/`col`, or an absolute `pos`/`size`), declares zones as `boundaries` that wrap component ids, gives each box a `type` for its colour and a `sublabel` for its file or role, and may name which side a connection leaves and enters. The dashboard does the cell math, frames the zones, spreads ports along a side and routes every connection orthogonally around other boxes — it does not lay out for you, because no engine recovers the composition of a forty-box map. Half-placed specs are refused; specs without placement still draw as stacked bands. Keys the contract does not name are ignored, so a spec written for another renderer ports without editing. The conport skill and the `projects/architecture-diagrams` live-docs page carry the contract with a valid example.

## 15.40.0
Architecture diagrams are now drawn by the dashboard from the spec itself; the uploaded HTML render is gone. A diagram is a `diagram` document whose body follows a fixed contract — titled meta, named lanes, uniquely-identified components with notes, connections between them, and the ConPort block tying components to the decisions behind them — and the Architecture section renders exactly that as lanes of cards with clickable sources and a connections table. Nothing executable is stored and nothing is sandboxed. The authoring flow shrinks to four steps ending in `add_document`; the render PUT and its tools are removed, `list_diagrams` stays. `diagram_stale` now compares newer decisions against the moment the spec was last written, and renaming or retagging a diagram does not move that anchor. The conport skill and the `projects/architecture-diagrams` live-docs page carry the contract with a valid example.

## 15.39.0
A project can now hold architecture diagrams: a picture of a subsystem drawn from the decisions and specs the project already stores, kept as a document whose body is a JSON spec with its rendered HTML beside it, one row per upload, so the history shows what the architecture looked like at an earlier commit. The dashboard's Architecture section reads them — the list, the chosen render in a sandboxed frame, its history, and a Sources panel linking every block of the picture back to the decisions behind it — replacing the old markdown architecture render. A diagram whose scope has been touched by a newer decision or spec is flagged by the `diagram_stale` gap, so regeneration follows the project rather than a schedule. The conport skill carries the authoring flow and its discipline: canonical provenance per block, a spec snapshot taken server-side so a picture and its spec stay the same pair, self-contained HTML under the size limit, and the render PUT spelled out with its path, header and body. New live-docs page `projects/architecture-diagrams`.

## 15.38.0
The workflow runs became legible and installable. A run now says which path executed each mechanical step — the reports of the scout and the accounting carry `via` (`wf-helper` or `mcp`) and the run ledger carries it too, so a run that quietly falls back to the MCP tools no longer looks like one that went through the CLI. The helper answers `--version` and stamps it into the preflight, so a stale copy in the plugin cache is the first thing an aborted run points at instead of an unexplained schema failure. The key configured for the plugin is now accepted alongside `CONPORT_API_KEY`, every REST call carries a deadline (`CONPORT_TIMEOUT_MS`, ten seconds by default) and names its endpoint when it expires, an acceptance criterion is recognised in Russian as well as English, and the scout finds a plan the anchor lookup missed instead of dispatching an implementer without the project's constraints. `docs/workflows.md` gained a Permissions section for the case where the permission classifier refuses the helper's mutating commands — with the allow rule, its breadth spelled out, and what an honest refusal looks like in the report — plus the Node floor, the shape of `CONPORT_API_URL`, and a rollback path in the installation guide. Cleanup removes worktrees before deleting the branches they hold, which it previously could not do in one pass. The `/conport:task` section of the workflow guide now spells out the checks that abort a run before it spends anything, the BLOCKED outcome, and how to resume an interrupted one, and the feature list names the epic workflow.

## 15.37.0
Workflow runs became repeatable. The mechanical steps of `/conport:task` and `/conport:epic` — the checks before a run, the project gate, the merge batch, the cleanup of branches and worktrees, the write-back to ConPort and the raw material of the scout — are now executed by the bundled `wf-helper` CLI, one command per step, and the workflow returns its JSON verbatim: the same input gives the same result, and judgement is left to where it belongs (reading a plan, reviewing a change, accepting a goal). With a `CONPORT_API_KEY` in the environment the accounting and the scout go straight to ConPort over REST — `CONPORT_API_URL` points them at a self-hosted instance; without a key the run does the very same steps through the MCP tools, with identical behavior. The whole architecture, the helper's commands and its fallback sentinels are documented in `docs/workflows.md`.

## 15.36.0
A release milestone is now a point, not a container. Work is a process that runs before or after a release, so the work belongs to ordinary milestones on either side of the point: an empty release milestone is legal and closes with the resolution naming the shipped artifact, while closing it is refused while any earlier milestone is still open (`context.open_milestones` lists them — close those first, or move their remaining epics to a later milestone). Attaching epics to a release milestone stays legal as a compact form for small releases, and their closing rules are unchanged.

## 15.35.0
Workflows stop flooding the backlog. The fix round of `/conport:task` and `/conport:epic` now applies every review finding, minors included — a minor is fixed in the same run, not deferred. A minor still open after the round travels in the run ledger only; no task is created for it. The new `fileMinors` argument collects leftovers into one umbrella task under a tails epic — never scattered root tasks. Unresolved criticals and escalations of an epic run remain the only findings that always become tasks.

## 15.34.0
New `/conport:epic` workflow: deterministic execution of a whole epic from its plan — waves of isolated implementers, an independent review per task, strictly sequential merges behind the full gate, a single adversarially-verified gap hunt, acceptance of the goal by observation, and ConPort accounting that never grows the running epic (deferred findings land in a separate tails epic).

## 15.33.0
New `/conport:task` workflow: deterministic single-task execution — a worktree, an independent review, a gated merge and the ConPort close.

## 15.32.0
Controlled vocabularies now travel in the tool schema. Twenty-three parameters that named a controlled column — `doc_type`, `status`, `kind`, `dependency_type`, `change_kind`, `category`, `source` and their siblings — were declared as free-form strings, so an invented value reached the database and died on a CHECK constraint. They now carry their enum in the schema itself, drawn from the same definitions the REST surface uses, so a client sees the accepted values before it sends. Nothing that previously worked was narrowed. A surface-wide sweep keeps it that way: it walks every registered tool and requires an enum on any parameter named after a guarded column, with the filter expressions declared as explicit exceptions.

Search answers honestly when it is incomplete. A dead branch used to be indistinguishable from an empty result: the query failed, a broad catch swallowed it, and an empty list went out. Replies now carry `degraded` and `failed_sources` whenever a source could not run — at any result count, not only on an empty answer — and the hint `search_degraded` tells the caller what to do about it: retry, and do not record a decision on the strength of that emptiness. Full-text search also gained the two item types it never had statements for, progress entries and context, so both halves of the index now cover all seven types.

Shipped texts no longer name internal database objects, and three broken links in the plugin README now point at the public pages they meant.

## 15.31.0
Epic tails stay in the agent's attention. Every write that moves an epic's tail — `add_task` under an epic, `update_task` status change or re-parent, `delete_task` — now echoes `epic_progress` (`epic_id`, `epic_title`, `open_children`, `total_children`, `closable`, plus `grew_after_start` when a started epic gained a child), and the conport skill prints it as `[EPIC] task-N: K of M children open` or, when the epic is closable, as a prescription to close it with a `resolution` right then. Epic progress is counted from `epic_progress` / `list_tasks(parent_task_id=…)`, never from a plan file's task list. The `UserPromptSubmit` hook adds a `[TAILS]` reminder line per near-closing epic, read from the new `GET /api/v1/projects/{identifier}/epic-tails` — cached per project for 10 minutes — including a successful response with zero tails, the steady state for a caught-up project — dropping to 2 minutes only on an actual failure (non-200, timeout, thrown error) so a non-ConPort repo or an outage doesn't re-spend the budget on every prompt, the HTTP request itself capped at 500 ms, project-identifier resolution cached separately (env vars stay uncached and take priority; only the `git config` fallback is cached, and per working directory, so different projects never share a cached identifier) to keep it off the subprocess-spawning hot path, and the whole thing silent on any failure, so a prompt is never slowed by it.

Release note for REST clients: `DELETE /api/v1/projects/{identifier}/tasks/{task_id}` now answers **200 with a body** (`message` plus `epic_progress` when the delete shrank an epic's tail) instead of 204 No Content — a client asserting on 204 must be updated. The MCP `delete_task` response likewise gained `deleted` / `id` alongside its `message`, and MCP `add_task` now always returns a `summary` (it had none before).

## 15.30.1
Docs fix: the CLI examples in the other-agents install guide now use the real commands and flags — `npx conport api search create --query …` (not `search query --q`) and `--project_identifier` (not `--project-id`).

## 15.30.0
Roadmap milestones: three new MCP tools — `add_milestone`, `update_milestone`, `list_milestones` — plus `milestone_id` on `add_task` / `update_task` to attach an epic to a milestone (`0` detaches). `init` and `get_agenda` gained two sections, `roadmap` (current milestone with its epics and the next one) and `epic_tails` (epics near closing, each with a prescribed action), and the current milestone softly floats its rows to the top of `backlog.top` / `ready_top`. The conport skill carries the discipline: work the current milestone unless the owner decides otherwise, close a milestone only with a `resolution`, and close a release milestone only after the release actually shipped. conport-routine now works `epic_tails` before `ready_top` and opens every digest with the current milestone. New live-docs page `projects/roadmap`.

## 15.29.0
`superpowers-conport` gained a `finish` mode: a read-only audit that prints a release verdict from the state of the plan's epic and the SDD ledger. Import now writes a terminal `ConPort finish` task and a `### ConPort execution contract` block into the plan, so an executed plan with an open epic no longer reads as finished work. Splitting a plan into tasks now masks fenced code blocks, so a plan that quotes task headings inside examples no longer produces phantom tasks.

## 15.28.1
Fixed the SessionStart and SessionEnd hooks failing under Claude Code's newer hook validation ("references ${user_config.*} in a shell-form command"). The hooks no longer inline the API key into the shell command; the scripts read it from the harness-provided `$CLAUDE_PLUGIN_OPTION_API_KEY` (with `CONPORT_API_KEY` kept as a manual override), so session bootstrap and end-of-session reflection run again.

## 15.28.0
New MCP tool `get_decision(project_id, decision_id)` — point-read of a single decision's full body (summary, rationale, implementation_details, tags, source) with the currency/lifecycle annotation. Read it before `update_decision`, which replaces the whole tags array, so you no longer have to amend tags blind. Also: the conport-routine Execute phase now spells out that a picked task promoted to an epic mid-run ends the run's work on that item with decomposition — the new subtasks belong to later iterations, one per pass; `max_tasks_per_run` counts pool items taken, not tasks closed.

## 15.27.0
Decisions now carry currency. Read surfaces (`get_decision`, `list_decisions`, `search`) annotate each decision with `currency` (`current` / `superseded` / `deprecated`) and `age_days`; before citing a decision as authoritative, check `currency` and follow `superseded_by` / `deprecation_reason`. Two new MCP tools: `deprecate_decision` (retire a decision that no longer holds and has no replacement — reason required) and `reactivate_decision` (un-retire it).

## 15.26.0
SessionEnd reflection no longer blocks Claude Code exit ("Hook cancelled"): session-reflect.js now writes the payload to a file and hands the network call to a detached session-reflect-post.js child, so the hook returns instantly regardless of API availability. Server side, /hooks/reflect-session replies 202 immediately and runs the LLM reflection in the background, and accepts a project name as well as a numeric id — sessions in projects without CONPORT_PROJECT_ID no longer lose their reflection to a 422.

## 15.25.0
Decision auto-extraction from progress is now reviewable: candidates extracted from log_progress land in the semantic proposals queue (semantic_proposals_list → approve/reject/defer) instead of committing directly; a dedup hit against an existing decision proposes a relates_to link instead of silently skipping. Extraction requires decision markers (an explicit choice AND a stated reason) and preserves the source language — chronicle statements are no longer extracted. Decisions carry server-assigned provenance: source (manual | progress_extraction) with a filter in list_decisions, existing auto-extracted decisions backfilled from their derived_from links; the dashboard shows an auto badge.

## 15.24.1
semantic_cleanup now returns immediately and runs in the background — poll semantic_pass_stats for completion, then semantic_proposals_list for the remainder. Concurrent calls while a pass is open return already_running with the run id.

## 15.24.0
Routine task selection: opt-in `routine_eligible` flag on tasks (`add_task`/`update_task`, filter in `list_tasks`) and a `selection` mode in the routine config — `threshold` (default, current behavior) or `tagged` (the cycle picks only marked tasks; the priority threshold still applies as the risk limiter). In tagged mode `get_agenda` ready_top contains only marked rows; init's backlog stays project-wide. Mark the exact row the agent may pick up — the epic itself for whole-epic execution. Dashboard: routine badge, detail-panel toggle and a routine-only filter.

## 15.23.1
conport-routine: woken tasks got an explicit runbook place in the Reconcile phase — they re-enter the general ready pool, get a digest mention, with the re-check-by-date exception spelled out.

## 15.23.0
Routines: periodic backlog cycles are now product behavior. New conport-routine skill (six-phase runbook: start/reconcile/housekeeping/execute/digest/empty-day). New MCP tools: `get_agenda` (single-call run briefing), `get_routine_config` / `set_routine_config` (per-project cycle policy: cadence, run limits, autonomy levels 0-2), `routine_run_start` / `routine_run_finish` / `list_routine_runs` (run journal), `get_estimation_stats` (estimate calibration). `list_tasks` gains `ready=true` (dependency-unblocked only), `order="priority"` (effective-priority ranking) and `offset`; tasks gain `snooze_until` (hidden until a date, auto-wake) and an IN_PROGRESS lease with automatic release of stale claims. `update_task` close now echoes `estimate_drift` (plan vs actual). `init` may return `routine_suggestion` for routine-ripe projects; four rhythm gap types (`routine_run_missed`, `routine_run_died`, `task_blocked_too_long`, `backlog_starving`) join gap detection. Live docs: `projects/routines`.

## 15.22.1
Wrapped skill frontmatter `description` in quotes so strict YAML/frontmatter parsers don't break on em-dashes and slashes in the description.

## 15.22.0
Thinned skill — always-on discipline here, deep reference routed to live docs at conport.app | 83 MCP tools | Auto-detection | GraphRAG | Gap detection | Semantic pass | Cross-project linked tasks | Block-level document model | Recipe-pattern context assembly | Prefix-id convention | Skill version notification | Post-write payload verification | Slim MCP write responses | Task reparenting + 2-level hierarchy schema invariant | Canonical cross-reference grammar | Spec append-only enforcement | Documentation graph callouts + backlinks | current_architecture recipe + L1 capture-gap audit | Per-task time tracking | Server-side reject of MCP tool-call XML leakage
