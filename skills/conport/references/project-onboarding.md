# Onboarding an existing project

A project that lived for long without ConPort — no specs, often no documents
at all, only code and the history of git — is connected to ConPort by this
procedure. It ends with a project that ConPort knows: a product context, an
overview approved by the user, the model of its structure, a chronicle of its
history, the decisions that can be recovered and the documents of the
repository. It is a procedure of this skill: no command of the plugin and no
tool of its own runs it. It leans on the backfill of the model
(`references/model-backfill.md`) for the skeleton of the code and for the
model of the documents.

## The frame

Start only with a person, a shell and access to the repository. If access
is missing, explain what is missing, prepare the command for someone with
access and say that you have not run it. Do not start the local procedure.
If another member leads it, wait unless the user asks you to take over.
For a running onboarding see [Draft and resume](#draft-and-resume).
For a fresh offer read [Step 0. Entry](#step-0-entry) before the interviews.
If step 0 sends you to the first fill, read [When to trigger](./bootstrap.md#when-to-trigger).
For the model read [Filling the model of an existing project](./model-backfill.md#filling-the-model-of-an-existing-project).

Eleven steps, in this order:

| Step | What is done | Who | Done when |
|---|---|---|---|
| 0. Entry | The project exists; the repository has history; the CLI answers; the state is `in_progress`; the draft is created | you | The state is `in_progress` and the CLI answers |
| 1. Interview 1 | Up to seven questions in one message | the user | The answers are in the draft |
| 1a. Earlier records | What the user called no longer valid is marked | you | Everything the user named is marked |
| 2. Documents | The inventory of the `.md` files of the repository and their upload | you, the user | The inventory is approved and the files are uploaded |
| 3. Skeleton | `code:<unit>` portions of the code of the session's repository (`code:<root>:<unit>` in a project of several roots) and the anchor check | you | The portions are submitted and the check ran |
| 4. History | The stages of git and a retelling of each | you | The retelling of every stage is in the draft |
| 5. Interview 2 | The questions the history left open | the user | The answers are in the draft |
| 6. Approval | The whole draft: context, overview, chronicle, decisions | the user | Approved by the user's word |
| 7. Writing | Chronicle, decisions, overview, links, contexts | you | Everything is written |
| 8. Model from the documents | The backfill from its step 2 | you, the user | `arch_backfill` is `completed` |
| 9. Summary | `onboarded_at`, the state `completed`, the report | you | The state is `completed` |

- **What the user sees first.** In a session with a person `init` gives one
  of three lines in `instructions`, the server's own words:
  - `Project onboarding: this project is empty — if the repository has history, offer the user to connect it by the onboarding procedure of the conport skill; if they decline, call project_onboarding(project, state='declined'). https://conport.app/docs/projects/skills/conport/references/project-onboarding.md`
    Show the offer once.
  - `Project onboarding in progress — resume it by the onboarding procedure of the conport skill from the step its draft names; if the user no longer wants it, call project_onboarding(project, state='declined') — what is written stays. https://conport.app/docs/projects/skills/conport/references/project-onboarding.md`
    You lead it: resume from the step of the draft (*Draft and resume*).
  - `Project onboarding in progress, led by another member of this team — do not start another; take it over only on the user's word. https://conport.app/docs/projects/skills/conport/references/project-onboarding.md`
    Someone else leads it: do not start a second one.
- **The key `onboarding`** of `init` carries `state` (`not_started`,
  `in_progress`, `completed`, `declined`), `offer` (the project is not
  onboarded: no product context or an empty one, no portion of the model,
  state `not_started`) and `lead_is_caller` (true when you lead it, false when
  another member does, null when nobody does). The decisions, progress
  entries, documents and tasks a project already has do not count: a project
  with them can still be offered.
- **Explicit start.** The user can ask to onboard the project at any moment
  until it is `completed`, a declined one included. After `completed` there is
  no second onboarding: the project is worked on like any other.
- **Every step that writes** names the MCP call and the form of the CLI
  (`npx -y conport@^0.17.0 api …`), so an agent without the MCP server runs it
  too.
- **The user approves** what a step asks to approve, by their word in the
  session.

### Onboarding after init

This is item 6. Read items 1–5 in the conport skill under [After init](https://conport.app/docs/projects/skills/conport/start.md#after-init--mandatory).

6. **If `onboarding.offer` is true** — the project is not onboarded: no product context (or an empty one) and no portion of the model, whatever decisions, progress entries, documents and tasks it already has. A repository with history is connected by the onboarding procedure `references/project-onboarding.md`; a folder outside git or a repository with almost no history gets the first fill `references/bootstrap.md` instead (the procedure's step 0 tells which). Only a session with a person gets the line in `instructions` that offers it: show the offer once, and call `project_onboarding(project, state='declined')` only after the user declines it. The key `onboarding` (`state`, `offer`, `lead_is_caller`) comes whenever its `state` is not `not_started` or `offer` is true. While `state` is `in_progress`, the line for the lead (`lead_is_caller` true) says to resume the procedure from the step its draft names; the line for another member says not to start a second one and to take it over only on the user's word. A routine or a subagent (`questions=false`) gets the key alone and never starts the procedure. An empty project is one that was created explicitly: `init` does not create projects, so a missing name is refused with `project_not_found` instead of showing up here as a new, empty one.

   **An agent without the MCP server** (only this skill and the `conport` CLI) gets no `init`: at the start of the session it reads `GET /api/v1/projects/{project}/onboarding` with `npx -y conport@^0.17.0 api arch onboarding --project <project>` and, when `offer` is true, offers the onboarding the same way.

### Connecting an Existing Project

A project that lived for a long time without ConPort — with code and a git
history, maybe with a few documents, maybe with none — is connected to
ConPort by the user's agent, by the onboarding procedure of the conport skill
(`references/project-onboarding.md`). The procedure reads the code and the
history locally, asks the owner of the project two rounds of questions and
writes the result into ConPort. The user needs to know nothing of how ConPort
is built.

### What the project has after it

For the model and its sources see [Project Model](https://conport.app/docs/projects/architecture-model.md).

1. **The product context** — the goal, the stack, the users, the near goals
   and the mark `onboarded_at`; the active context says what is in work now.
2. **The project overview** — a document of type `architecture`, approved by
   the owner, a source of the project model with the role `structure`. The
   answers of the interviews about the product, its important parts and the
   current work live in it.
3. **The model of the structure** — a `code:<unit>` portion for each unit of
   the code (`code:<root>:<unit>` in a project of several roots) and the
   portion of the overview; the backfill of the model is
   `completed` (see the architecture-model page).
4. **The chronicle** — one progress entry for each stage of the git history,
   dated by the stage.
5. **Decisions** — where the commits show the "why", tagged
   `restored-from-git`; where the owner named the reason in the second
   interview, tagged `from-owner`. After the consent check, link replacements
   with `supersedes` and retire obsolete decisions that have no replacement.
6. **The documents of the repository** — its `.md` files uploaded with the
   dates of their first commit and with their roles in the model, when the
   repository has any.

The answers of the interviews are not kept as a document of their own: each
goes into the overview, into a `from-owner` decision or into the active
context. Moving a backlog from GitHub or Jira is not part of the onboarding.

### How it starts

1. **The offer.** `init` of a project that is not connected gives a line that
   offers the onboarding (see *The answer of `init`* below). An agent without
   the MCP server reads the same from
   `GET /api/v1/projects/{project}/onboarding` through `npx -y conport@^0.17.0 api` at the
   start of a session and offers the onboarding when `offer` is true. The
   agent shows the offer to the user once.
2. **On request.** The user asks to connect the project at any time until the
   onboarding is completed — after a refusal too (`declined → in_progress`).
   After `completed` there is no second onboarding: the project lives as any
   other.
3. **No project yet.** Without `.conport.json`, or when `init` answers
   `project_not_found`, the agent creates the project on the user's word
   (`create_project`), writes its handle as `project_name` into
   `.conport.json` and goes on. A refusal `project_limit_reached` has one
   action: change the plan or free a project.

#### A project that is not connected

A project is not connected when all three hold:

- its onboarding state is `not_started`;
- its product context is empty: it has no version, or its last version is an
  empty object;
- its model has no portion (`arch_sources` is empty).

For the effect of clearing earlier records see [Decline, stop and rollback](#decline-stop-and-rollback).
For the offer and the lines sent to each member see [The answer of init](#the-answer-of-init).

Before the first question the agent checks the repository: its root is a git
repository, not a shallow clone (one action: `git fetch --unshallow`), and the
first-parent line of the main branch has at least 20 commits, the first of
them older than 30 days. Not a repository, or almost no history: the first
fill of the conport skill (`references/bootstrap.md`) runs instead, without
its own condition to start. It writes the product context, and the offer goes
away by itself.

### The procedure

The steps in short; the skill holds the full text, with an MCP call and a
`npx -y conport@^0.17.0 api …` form for every step that writes to ConPort.

| Step | What | Who |
|---|---|---|
| 0. Entry | The project exists; the repository is checked; the CLI reads `GET …/onboarding`; `project_onboarding(project, state='in_progress')`; a draft is created | agent |
| 1. Interview 1 | What already lies in ConPort and whether it holds; what the project is and for whom; which parts matter and which to leave out (→ `--ignore`); from when the history is of interest (→ `--since`); documents outside the repository; other repositories of the product and the separate products it works with; what is in work now. At most seven questions, in one message | owner |
| 1a. Earlier records | Reread the target and check consent below before retiring a decision with the owner's words as the reason. Archive outdated documents and keep progress entries | agent, owner |
| 2. Documents | The inventory of the repository's `.md` files with a type, a title and the date of the first commit; the owner approves it; the files are uploaded | agent, owner |
| 3. Skeleton | `npx -y conport@^0.17.0 arch suggest --json` → a `code:<unit>` portion per unit → `npx -y conport@^0.17.0 arch check` (step 1 of the backfill), in the repository of the session — `code:<root>:<unit>` in a project of several roots; skipped only when a decision of the project keeps the code out of the model for a reason other than its several repositories and the owner confirms it | agent |
| 4. History | `npx -y conport@^0.17.0 history --to <tip of the main branch> --json`, its arguments kept in the draft and sent with `project_onboarding(project, state='in_progress', history=…)`, then each stage with `--stage N`: what changed and why in the agent's words, candidate decisions, open questions | agent |
| 5. Interview 2 | The questions the history left: turns without an explanation, what of the found no longer holds | owner |
| 6. Approval | The whole draft: context, overview, chronicle, decisions | owner |
| 7. Writing | Write the chronicle and decisions. Reread each target and check consent below before retiring it or linking a replacement. Write the overview, document links and contexts, and use `link_project` for separate products | agent, owner |
| 8. Model by documents | The backfill of the model from its step 2, the overview with the role `structure` | agent, owner |
| 9. Result | `onboarded_at`, `project_onboarding(project, state='completed')`, a report by the parts of the result; the draft is deleted | agent |

### The state of the onboarding

For a refused transition, follow the action under [Refusals](#refusals).

The server keeps the state of the onboarding of each project: `not_started`
(the default), `in_progress`, `completed` or `declined`, with its lead — the
member of the team who started it — and the arguments of `npx -y conport@^0.17.0 history`
(`to`, `since`, `ignore`).

| From | To |
|---|---|
| `not_started` | `in_progress` or `declined` |
| `declined` | `in_progress` |
| `in_progress` | `completed` or `declined` |
| `completed` | — the final state |

Repeating the current state is accepted and changes nothing; a repeated
`in_progress` from the lead with `history` writes the arguments of the
history. `completed` is accepted only when the backfill of the model is
`completed` and the product context is not empty.

**One lead.** While the onboarding is `in_progress`, only its lead moves it;
another member of the team is refused, and `take_over=true` — passed only on
the user's word — makes the caller the lead on any change from
`in_progress`. No answer names the lead: it says `lead_is_caller` — `true`,
`false`, or `null` when there is no lead.

The onboarding lead and the model lead can differ. Tell the person before
they accept that taking onboarding also fills a vacant model role. It never
replaces an existing model lead. Ending onboarding leaves that role in place.
After acceptance reread `arch_status` and skip any stale vacancy question.

`project_onboarding(project, state, history?, take_over?)` changes the state
(`state` is `in_progress`, `completed` or `declined`; `history` —
`{to, since, ignore}` — goes with `in_progress` only) and answers `project`,
`state`, `lead_is_caller`, `history` and `summary` — one sentence: the new
state and the next action. It belongs to the group `arch` of the tool
profiles. Refusals, each with its one action:

| Code | When |
|---|---|
| `onboarding_transition_refused` | The change is not in the table above; from `completed` the action is `the project is onboarded: work on it as on any other` |
| `onboarding_in_progress_elsewhere` | Another member leads the onboarding: `Another member of this team is onboarding this project: wait for them, or pass take_over=true if they abandoned it https://conport.app/docs/projects/skills/conport/references/project-onboarding.md` |
| `onboarding_not_ready` | `completed` while something blocks it, named in `blockers`, each with its action: `backfill_not_completed`, `product_context_empty` |

A project's `onboarding_state` comes in the answers about the project and in
its export.

#### The answer of `init`

`init` carries the key `onboarding` — `state`, `offer` and `lead_is_caller` —
whenever the state is not `not_started` or the project is offered the
onboarding (`offer`: the project is not connected). A session with a person
(`questions=true`), from any client but Claude.ai, also gets one line in
`instructions`:

| When | Line |
|---|---|
| `offer`, with a conport skill that has the procedure | `Project onboarding: this project is empty — if the repository has history, offer the user to connect it by the onboarding procedure of the conport skill; if they decline, call project_onboarding(project, state='declined'). https://conport.app/docs/projects/skills/conport/references/project-onboarding.md` |
| `in_progress`, the caller is the lead | `Project onboarding in progress — resume it by the onboarding procedure of the conport skill from the step its draft names; if the user no longer wants it, call project_onboarding(project, state='declined') — what is written stays. https://conport.app/docs/projects/skills/conport/references/project-onboarding.md` |
| `in_progress`, the caller is another member | `Project onboarding in progress, led by another member of this team — do not start another; take it over only on the user's word. https://conport.app/docs/projects/skills/conport/references/project-onboarding.md` |

A run without a person (`questions=false`) — a subagent, a routine — gets the
key and no line, and does not run the procedure: it needs the interviews.
While the onboarding is `in_progress`, `init` gives no line saying the model
is required (the onboarding fills it at step 8; the key
`arch.backfill.required` stays) and asks no question about a document linked to
nothing (the documents of the inventory are linked to the overview only at
step 7); the questions of the dashboard (`GET /api/v1/projects/{project}/questions`)
leave such a question out too, and an answer to one is `question_not_found`.

## Step 0. Entry

Before creating anything, check the project address and
[Refusals](./teams.md#refusals--one-action-each). A missing file alone
does not authorize creation. For a first fill read
[When to trigger](./bootstrap.md#when-to-trigger) before writing.

1. **The project.** No `.conport.json`, or `init` answers `project_not_found`:
   with the user's consent create the project with
   `create_project(name, description?)`, or
   `npx -y conport@^0.17.0 api projects create --name <name>` (with
   `--team-id <team ID>` for a shared team) — by the user's word — write its
   handle into `project_name` of `.conport.json` and go on. A refusal `project_limit_reached` has one
   action: `change the plan or free a project`.
2. **The repository.** The server sees no local code, so check it yourself:
   the root is a repository of git; a shallow clone has one action,
   `git fetch --unshallow`; the first-parent line of the main branch has at
   least 20 commits and the first of them is older than 30 days. Not a
   repository, or almost no history: instead of the onboarding run the first
   fill, `references/bootstrap.md` without its own condition. It writes the
   product context, and the offer goes away by itself.
3. **The CLI.** Read the state of the onboarding,
   `GET /api/v1/projects/{project}/onboarding`, with
   `npx -y conport@^0.17.0 api arch onboarding --project <project>` (the name
   of the operation is the one `npx -y conport@^0.17.0 api --help` builds from
   the server). No Node.js or no key gives one action:
   `put your API key, and only it, in ~/.config/conport/conport.key`. The
   CLI does not see the key of the plugin of Claude Code.
4. **Advice that blocks nothing.** No `plugins.superpowers` in
   `.conport.json` — offer to turn the Superpowers overlay on; no `codegraph`
   index of the repository — offer to build it. One action each; the
   onboarding goes on whatever the user answers.
5. **The state.** `project_onboarding(project, state='in_progress')`, or
   `npx -y conport@^0.17.0 api arch onboarding-put --project <project> --state in_progress`.
   It makes you the onboarding lead. Check model leadership separately.
6. **The draft.** Create `.conport/onboarding/draft.md` (*Draft and resume*)
   and write the step into it.

## Step 1. Interview 1

One message, at most seven questions, in the user's language:

1. What ConPort already holds about the project (decisions, documents — list
   them): is each still valid?
2. What is the project, and for whom?
3. Which parts of the repository matter, and which must not be touched? The
   paths not to read become `--ignore` of step 4.
4. From when is the history of interest? The date becomes `--since` of step 4.
5. Documents outside the repository: where are they? A `.md` file the user
   hands over goes into the inventory of step 2.
6. Other repositories of the product, and the separate products this one
   works with (*Several repositories*).
7. What is in progress now?

Write the answers into the draft. A question the user skips stays open; do not
answer it yourself.

## Step 1a. Earlier records

Use this check in steps 1a and 7 before `deprecate_decision` or
`api decisions deprecate`, and before `link_items(relationship="supersedes")`
or `api links create` with `--link_type supersedes`. Approval of the draft
alone does not authorize a change to someone else's current decision.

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

What the user called no longer valid is marked, nothing is deleted:

- a decision — `deprecate_decision(project, decision_id, reason=<the user's words>)`,
  or `npx -y conport@^0.17.0 api decisions deprecate --project <project> --decision_id <N> --reason <the user's words>`;
- a document — the status `archived`:
  `update_document(project, document_id, status='archived')`, or
  `npx -y conport@^0.17.0 api documents replace --project <project> --document_id <N> --status archived`.

Progress entries are not changed. Write what you marked into the draft; the
summary names it.

## Step 2. Documents

The file of the repository is the truth of a document; the document of
ConPort is its copy as of the upload. A file changed after its upload is not
uploaded again — its title is taken, and the CLI refuses another body under
it. Read `get_document(project, document_id, raw=true)` or
`npx -y conport@^0.23.0 documents get doc-N --project <project> -o <temporary file outside the repository>` first.
Use a fresh path for the raw copy and its adjacent `<file>.conport.json`.
Compare the file with the stored text and incorporate concurrent edits.
Renew the document in place with that reading's `document_hash`.
`update_document(project, document_id, content=<the file's body>, expected_hash=<document_hash>)`, or
`npx -y conport@^0.23.0 api documents replace --project <project> --document_id <N> --content "$(cat '<file>')" --expected_hash <document_hash>`.
A `spec` is renewed as an amendment with its reason: add
`--change_kind amend --reason '<why>'`, or pass `change_kind='amend'` and
`reason` to `update_document` (live docs `projects/spec-append-only`). A file
larger than about 128 KiB does not fit one argument of a command on Linux:
renew it through MCP `update_document`.

For a changed claim create a new spec with `supersedes`. For both files
and overviews, rebuild on a fresh raw read after `document_changed`.
Verify uncertain writes against the raw body before doing anything else.
On `expected_hash_missing` report the unprotected write and stop until
the condition is transmitted correctly.

**The inventory.** Every `.md` file outside the noise (README, `docs/`, ADRs
and the like) and every `.md` file the user handed over, each with:

- the proposed type — `spec`, `architecture`, `runbook`, `api_docs`,
  `tutorial`, `meeting_notes`, `plan` or `other`;
- the title — the first `#` heading of the file; when it has none, or the
  heading repeats in the inventory or in the project,
  `<path>: <H1 or file name>`;
- the date of its first commit — the oldest line of
  `git log --diff-filter=A --follow --format=%cI -- <file>` (a date with its
  time zone).

A file of another format (`.mdx`, `.rst`, `.adoc`) is a row "not uploaded:
format". A document the project already has is not uploaded again: it goes
into the inventory of the backfill (step 8) as it is. The user approves the
inventory by their word, as a whole or after rows are edited.

**The upload**, file by file:
`npx -y conport@^0.23.0 documents upload <file> --doc-type <type> --title <title> --created-at <date>`.
No `.md` file in the repository and none handed over: the step is empty. Write the number
of each uploaded document into the draft. For a historical `plan` keep its
path and document number together for the `none` row in step 8. Uploading
it requires no spec and starts no epic.

## Step 3. Skeleton

Check [arch_status](tools-model.md#arch_status). If the leads differ,
leave model preparation to the model lead and wait for the accepted
skeleton. For a vacancy or an unavailable lead use the consent rules of
[step 8](#step-8-model-from-the-documents). Never infer the model role
from `onboarding.lead_is_caller`.

Read [Step 1. Skeleton](./model-backfill.md#step-1-skeleton) before running the commands.

Step 1 of `references/model-backfill.md`, run here in the repository of the
session: `npx -y conport@^0.17.0 arch suggest --json` proposes the units, a
`code:<unit>` portion is submitted for each unit — `code:<root>:<unit>` in a
project of several roots, `<root>` the root of the session — and
`npx -y conport@^0.17.0 arch check` runs in the repository root after them.
Every other root of the product gets its skeleton in its own repository when
it is attached (*Attaching a root*). The step is skipped only when a decision
of the project itself keeps the code out of the model for a reason other than
the several repositories of the product, and the user called it valid in
interview 1; the draft says so.

## Step 4. History

**The table of contents.** Take the tip of the main branch:
`git symbolic-ref refs/remotes/origin/HEAD`, without a remote `main` or
`master`. Work not merged into it is not part of the chronicle. Run
`npx -y conport@^0.17.0 history --to <tip of the main branch> --json`, with
`--since <YYYY-MM-DD>` and `--ignore <path>` (as many as needed) from
interview 1. The answer lists the stages and prints the full hash `to`. Write
the arguments and the table into the draft and to the server:
`project_onboarding(project, state='in_progress', history={to, since, ignore})`,
or `npx -y conport@^0.17.0 api arch onboarding-put --project <project> --state in_progress --history '{"to": "<to>", "since": <since>, "ignore": <ignore>}'`,
where `<since>` is the date of `--since` in quotes (`null` without it) and
`<ignore>` is the list of the paths of `--ignore` (`[]` without them) — the
arguments exactly as the table was read with, so a resume on another machine
gets the same stages.

Before the first stage tell the user the number of stages and of commit
messages and warn that the model of your agent reads the commit messages
(*Cost*).

**Each stage.** Run
`npx -y conport@^0.17.0 history --stage N --to <to> --json` for N from 1 to
the last, with the same `--to`, `--since` and `--ignore` on every call, so new
commits between sessions do not move the stages. The summary of a stage gives
its dates, units, hot areas, the folders that appeared and went, the tags and
up to 200 commit messages. For each stage write into the draft: the
retelling, the candidate decisions (a choice the messages show with its
reason) and the questions the stage leaves open (a turn without an
explanation).

**The border of git.** Only your retelling goes into ConPort: what changed
and why, with dates, short hashes and tags. The raw commit messages, the
names and the e-mails of their authors are never written. The retelling
carries no names of people and nothing that looks like a secret: keys,
passwords, tokens and internal addresses from the messages stay out of it.
The chronicle and the decisions are shown to the user before they are written
(step 6).

### What reaches ConPort from git

Only the agent's retelling: what changed and why, with dates, short hashes and
tags. Raw commit messages and the names and e-mails of their authors are
never written into ConPort, and a retelling carries no names of people and
nothing that looks like a secret — keys, passwords, tokens, internal
addresses. The summary of a stage, commit messages included, is read by the
model of the user's agent: the agent says so before step 4, with the number
of stages and messages, and offers `--since` for a long history. The owner
sees the chronicle and the decisions before they are written.

### The command conport history

A local command of the CLI: it calls no ConPort service, needs no key and no
project, and sends nothing anywhere.

```
npx -y conport@^0.17.0 history [--since <YYYY-MM-DD>] [--to <sha>] [--ignore <path>]... [--json]
npx -y conport@^0.17.0 history --stage <N> [--since …] [--to …] [--ignore …] [--json]
```

- Without `--stage` it prints the table of contents of the stages; with
  `--stage N` the summary of one stage, so the agent reads the history one
  stage at a time.
- `--to` is the top commit of the line, `HEAD` by default. The agent passes
  the tip of the main branch when the current branch is another one: work not
  merged stays out of the chronicle. The table of contents prints the full
  hash of `to`; the agent keeps it in the draft and on the server and passes
  it on every later call, so new commits between sessions do not move the
  stages.
- `--since` drops the commits before the date; the stages and their numbers
  are counted after it.
- `--ignore` (repeatable, at most 50 paths of 1 to 512 characters) leaves
  paths out, beside the noise `arch check` leaves out (dependencies, builds,
  tests, lock files) and `arch.ignore` of the `.conport.json` committed in the
  tree of `--to`. A pointer to a submodule commit is one change of the area
  the submodule lies in; the command does not enter a submodule.
- `--json` prints one JSON object on stdout.

**Stages.** The command reads the first-parent line of `--to` (a merge is one
change with the files of its branch) and dates each commit by its committer
date, in UTC. A gap of 21 days between neighbouring commits, or a tag at least
five commits after the previous hard boundary, is a hard boundary; inside, the
commits are grouped by calendar month, and a month joins the group before it
while its mix of changed areas stays alike to the month before (the sum, over
areas, of the smaller of the two shares is at least 0.5; a month without
changes joins). A stage under five commits merges with a neighbour across a
soft boundary. A stage over 200 commits is cut at the boundary between its
two least alike months; only a month that alone holds more than 200 commits is
halved by count.
The units of the stages are those of the tree of `--to`. The same repository
with the same `--since`, `--to` and `--ignore` gives the same stages in any
agent, while the history is not cut by a ceiling.

**The table of contents** (`--json`):

```json
{
  "branch": "main", "to": "<full hash>", "to_at": "2026-11-19T06:00:00Z",
  "since": null, "history_truncated": false,
  "stages": [
    {"n": 1, "from": "2023-02-01T…Z", "to": "2023-04-12T…Z",
     "first": "0f1e2d3", "last": "4c5b6a7", "commits": 87, "tags": ["v0.1.0"],
     "units": [{"unit": "backend", "commits": 70}, {"unit": "frontend", "commits": 21}]}
  ]
}
```

Without `--json` it prints one line per stage: its number, dates, number of
commits, tags and up to three units. The table of contents is computed once
for a set of arguments and kept in `.conport/onboarding/history-<key>.json`
(the folder gets a `.gitignore` of `*`); `--stage N` takes the bounds of its
stage from there and reads the log of that stage only.

**The summary of a stage** (`--stage N --json`) has the fields of its line
and:

- `areas` — the busiest areas of the stage with their number of changes, at
  most ten per unit;
- `structure` — the top-level folders of the units added and removed in the
  stage;
- `messages` — up to 200 commit messages, each with `sha` (short), `at`,
  `subject`, `body` (cut at 500 characters, `""` when empty) and `units`;
  commits with a body come first, then those that touched more units, then
  newer ones; `messages_more` counts the rest;
- `messages_truncated` — `true` when the time ceiling cut the reading of the
  stage, and the oldest messages are missing.

**No author appears in the output** in any form: no names, no e-mails, no
counts by person. Trailers that name a person (`Signed-off-by:`,
`Co-authored-by:`, `Reviewed-by:` and any `Key: Name <mail>`) and e-mail
addresses are cut out of the messages, and so are the login in a subject
`Merge pull request #N from <login>/<branch>` and the address in
`Merge branch '…' of <url>`.

**Refusals.** Each is printed with exit code 1:

| Case | Output |
|---|---|
| Not a git repository | `not a git repository: connect without history — the first fill of the conport skill` |
| A repository without commits | `no commits: connect without history — the first fill of the conport skill` |
| Shallow clone | `shallow clone: run git fetch --unshallow and run conport history again` |
| `--since` is not a date | `--since takes a date YYYY-MM-DD` |
| `--stage` is not a number | `--stage takes a stage number: 1, 2, …` |
| More than 50 `--ignore` paths, an empty one or one over 512 characters | `--ignore takes at most 50 paths of 1 to 512 characters: drop or merge the paths and run conport history again` |
| No commits after `--since` | `no commits after <date>: pass an earlier --since` |
| `--to` is not a commit | `no commit <sha>: the history was rewritten — run conport history without --to and start the history pass over` |
| More than 60 stages | `too many stages (<K>): pass a later --since` |
| `--stage` outside the table of contents | `no stage <N>: the history has <K> stages` |

**Ceilings.** The command reads the log under the ceilings of `arch check`:
100 000 commits and 60 seconds, set by
`CONPORT_GIT_PASS_LIMITS=<commits>:<milliseconds>`. Past a ceiling the newest
commits are kept, the output carries `history_truncated: true`, a line on
stderr says what was cut, and the exit code is 0; the stages are then not
promised to be the same on another machine. A truncated table of contents is
not cached, so a later run reads the history again. `--since` does not lift a
ceiling: the whole line is read up to it whatever the date. The agent raises
the ceilings (`CONPORT_GIT_PASS_LIMITS`) and runs the command again.

## Step 5. Interview 2

The questions the history left: turns without an explanation, and what of
the found is no longer valid. One message; the answers go into the draft. A
reason the user gives is a decision with the label `from-owner`; a choice the
user calls cancelled is deprecated when it is written (step 7).

## Step 6. Approval

Show the whole draft: the product context and the active context, the
overview, the chronicle stage by stage, the decisions with their labels and
what they replace. The user edits and approves it by their word. Nothing is
written before that.

## Step 7. Writing

In this order; after each batch write the numbers of what was written into the
draft.

### The chronicle

One progress entry per stage. Its title is
`Stage N: <gist>, <month> – <month> <year>`, in the user's language; its
`created_at` is the date of the last commit of the stage; its text says what
changed and why, the units, the range of hashes `first..last` and the tags.
The entries go in batches of up to 100 —
`POST /api/v1/projects/{project}/batch/progress`, run as
`npx -y conport@^0.17.0 api batch progress --project <project> --items '<json array>'`
with `title`, `description` and `created_at` of each entry. The MCP tool
`log_progress(project, description, title)` writes an entry without a past
date: use it only when the CLI cannot run. Each entry is linked to the entities
of its units: `link_items(project, source_type='progress', source_id=<N>, target_type='entity', target_id=<entity>, relationship='mentions')`,
or `npx -y conport@^0.17.0 api links create --project <project> --source_type progress --source_id <N> --target_type entity --target_id <entity> --link_type mentions`.

### The decisions

- Run `search` over the decisions of the project before writing each one: a
  decision the project already has is not written again; its entry of the
  chronicle is linked to it instead.
- The labels: `project-onboarding` and one of `restored-from-git` (the reason
  is in the history) or `from-owner` (the user gave it in interview 2).
- In batches of up to 100, with the `created_at` of the stage where the
  choice shows — `POST /api/v1/projects/{project}/batch/decisions`, run as
  `npx -y conport@^0.17.0 api batch decisions --project <project> --items '<json array>'`.
  The MCP tool `sync_decision(project, summary, rationale, tags)` writes one
  without a past date: use it only when the CLI cannot run.
- Before each action reread the old decision with `get_decision` or
  `api decisions get` and obtain any explicit consent required by step 1a.
  If there is no replacement, use `deprecate_decision(project, decision_id, reason)` or
  `npx -y conport@^0.17.0 api decisions deprecate --project <project> --decision_id <N> --reason <reason>`.
  With a replacement, link the newer decision to the old one with `supersedes` using
  `link_items(project, source_type='decision', source_id=<new>, target_type='decision', target_id=<old>, relationship='supersedes')`,
  or `npx -y conport@^0.17.0 api links create --project <project> --source_type decision --source_id <new> --target_type decision --target_id <old> --link_type supersedes`.
- After they are written, attach them to the entities of the model:
  `update_decision(project, decision_id, entities=[<names>])`. Without the
  MCP server, step 8 attaches them through the portion of the result (the
  decision's number in `decisions` of the entity). A deprecated decision is
  named in step 8 as not about the current structure.

### The overview

A document of type `architecture`, titled `Project overview <name>`, dated
today, with five sections:

1. **The product** — what it is and for whom; documents outside the
   repository the user named, as links.
2. **What it is made of** — by units of the code; what matters and what must
   not be touched (interview 1).
3. **How it developed** — briefly, stage by stage, with links
   `[[progress-N]]` to the entries of the chronicle.
4. **What is in progress now.**
5. **The roots and the neighbouring products** — the roots of the project,
   each with its repository, and the linked projects of the separate products
   (*Several repositories*).

It is written after the chronicle, so section 3 carries the numbers of the
written entries:
`add_document(project, title, content, doc_type='architecture')`, or
`npx -y conport@^0.23.0 documents upload <file> --doc-type architecture --title "Project overview <name>"`
from a file kept next to the draft. Each document uploaded in step 2 is linked
from the overview with `references`:
`link_items(project, source_type='doc', source_id=<overview>, target_type='doc', target_id=<N>, relationship='references')`,
or `npx -y conport@^0.17.0 api links create --project <project> --source_type doc --source_id <overview> --target_type doc --target_id <N> --link_type references`.

### The contexts

- **The product context** — one request,
  `PATCH /api/v1/projects/{project}/context/product`:
  `npx -y conport@^0.17.0 api context update --project <project> --context_type product --patch '{"vision": "…", "tech_stack": "…", "target_users": "…", "goals": "…"}'`.
  A field nothing told is not written: not the code, not the README, not the
  interviews. The MCP tool `update_product_context(project, field, value)`
  writes one field per call and takes `vision`, `goals`, `features`,
  `architecture`, `tech_stack` and `constraints` only.
- **The active context** records the person's agreed project direction manually.
  `update_active_context(project, field='current_focus', value=<answer>)`, or
  `npx -y conport@^0.17.0 api context update --project <project> --context_type active --patch '{"current_focus": "…"}'`.
  At `init` this appears as `project_focus`. Never copy either that key
  or the personal `current_focus` back.
- **The neighbouring products** — `link_project` for the separate products,
  by *Several repositories*.

### REST

| Route | What |
|---|---|
| `GET /api/v1/projects/{project}/onboarding` | `{state, offer, lead_is_caller, history}` — the state, whether the project is offered the onboarding, the lead and the arguments of the history |
| `PUT /api/v1/projects/{project}/onboarding` | Body `{"state", "history"?, "take_over"?}`; answers as `project_onboarding`. A refusal is 422 with `{"detail": {"error", "action", "blockers"}}` — the codes of the tool |
| `POST /api/v1/projects/{project}/documents/upload` | A form: `file` (a `.md` file), `doc_type` (required), `created_at` (optional: an ISO date with its UTC offset, not in the future — it sets the creation and the update dates of the document), `title` (optional: by default the first `#` heading, else the file name), `author`, `tags` |
| `POST /api/v1/projects/{project}/documents` | A JSON body; `doc_type` is required |

A document is created only with its type, by every path: without `doc_type`
the upload form and the JSON body answer 422 with the action
`name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other`,
and MCP `add_document` is refused with the same text.
`npx -y conport@^0.23.0 documents upload <file> --doc-type <type> --title <title> --created-at <date>`
sends the fields of the form; without `--doc-type`, or with an empty
`--doc-type`, `--title` or `--created-at`, it refuses before any request.
Creation needs no condition. After a lost upload response, look up the
title and compare the raw body before doing anything else. A matching
title alone cannot confirm success. Give a different file its own title.

**Updating a file or the overview.** Read the stored document with
`get_document(project, document_id, raw=true)` or
`npx -y conport@^0.23.0 documents get doc-N --project <project> -o <temporary file outside the repository>`.
Use a fresh path for the copy and its adjacent `<file>.conport.json`.
Compare the texts, preserve concurrent changes and send the reconciled
file with that read's `document_hash`.

- MCP — `update_document(project, document_id, content=<the file's body>, expected_hash=<document_hash>)`.
  Use MCP for files over about 128 KiB.
- CLI — `npx -y conport@^0.23.0 api documents replace --project <project> --document_id <N> --content "$(cat '<file>')" --expected_hash <document_hash>`.

For a spec amendment add `change_kind='amend'` and a nonempty `reason`
(CLI `--change_kind amend --reason '<why>'`). For a changed claim create
a new spec linked by `supersedes`. On `document_changed` rebuild from a
fresh raw read. After a lost response check the raw text before continuing.
On `expected_hash_missing` report the unprotected write, verify the stored
text and stop writes until the condition reaches the server reliably.

The product context is written in one request:
`PATCH /api/v1/projects/{project}/context/product` with
`{"patch": {"vision": …, "tech_stack": …, "target_users": …, "goals": …}}`,
and `{"patch": {"onboarded_at": "<date>"}}` before `completed`. The chronicle
and the decisions go in batches of up to 100:
`POST /api/v1/projects/{project}/batch/progress` and
`POST /api/v1/projects/{project}/batch/decisions`, each item with its
`created_at`.

## Step 8. Model from the documents

Check `arch_status` for the model lead and `backfill.state`. If the
leads differ, wait for the model lead's accepted result. Keep step 8 open
until completion, including on `backfill_not_completed` in the next step.
If that lead is unavailable, get separate consent to replace that exact
person before `arch_model_lead(project, expected_lead=handle, take_over=true)`.
Use the current handle from status. On `model_lead_changed` reread and ask again.
Consent to take a task, epic or onboarding does not cover this takeover.
Without consent leave the step open.

For a vacancy, with consent use `arch_model_lead(project, expected_lead="none")`.
Only if both the role and an immediate start with an approved inventory
are agreed can `arch_backfill(project, state="in_progress", assume_lead=true)`
do both together. Without a person never claim a role or start the inventory.
Without confirmed leadership and lease support defer the work. For CLI
commands see [leadership](tools-model.md#arch_model_lead) and
[backfill](tools-model.md#arch_backfill).

After a change the successor verifies the role and resumes the current
inventory. Never restart a completed pass. Once completion is confirmed,
the onboarding lead can proceed directly to step 9.

Read [Step 2. Inventory](./model-backfill.md#step-2-inventory) before classifying the documents.

The backfill of `references/model-backfill.md` from its step 2: the inventory
of roles, the pass, what is gone, the decisions attached to entities, the
debts. The overview takes the role `structure`. Without documents of the
repository the inventory holds the overview alone. The step ends when
`arch_backfill(project, state='completed')` is accepted. While the onboarding
is `in_progress`, `init` gives no line saying the model is required: this step
fills it.

Match every plan number from step 2 to its `none` row in the documents
table of “Model backfill: inventory”. Follow the inventory's full
`get_linked` and document type checks. Only confirmed absence of a linked
spec puts “план без спеки” in that row's reason. Retry incomplete reads.

## Step 9. Summary

1. **The mark** `onboarded_at` — a second request to the product context,
   `npx -y conport@^0.17.0 api context update --project <project> --context_type product --patch '{"onboarded_at": "<YYYY-MM-DD>"}'`.
   No MCP tool writes this field: `update_product_context(project, field, value)`
   takes only the fields named in step 7.
2. **The state.** `project_onboarding(project, state='completed')`, or
   `npx -y conport@^0.17.0 api arch onboarding-put --project <project> --state completed`.
   A refusal `onboarding_not_ready` names in `blockers` what is left
   (*Refusals*).
3. **The report** to the user, part by part: the product context and the
   active context; the overview; the model and its backfill; the chronicle
   with the dates of its stages; the decisions, those marked deprecated
   among them, and the earlier records marked in step 1a; the documents with
   their dates and roles; the stages written with hashes the history no
   longer has; one action per repository of the product that is not a root
   yet, `attach <repository> as the root <name> of this project`, and one per
   separate product not connected yet (*Several repositories*).
4. **The draft.** The summary deletes the draft and its folder.

## Draft and resume

- **The draft** is `.conport/onboarding/draft.md`. When you create the folder,
  put a `.gitignore` holding the line `*` in it. The draft holds the number of
  the step, the answers of the interviews, the arguments of `history`, the
  table of stages, the retellings, the candidate decisions, the draft of the
  overview and the numbers of what was written.
- **Where it is.** Look in the current working copy, then in the main one —
  the parent of `git rev-parse --git-common-dir` — so a resume from another
  worktree finds it.
- **Resume** — on the line of `init` for the lead,
  `GET /api/v1/projects/{project}/onboarding` or the user's request: read the
  draft and go on from its step.
- **Steps 2 and 3 are safe to repeat**: the CLI knows an upload of the same
  file by its title, and a `code:` portion replaces its earlier one whole.
- **Step 7 skips what is written**, by the numbers of the draft. Without the
  draft (another machine) start from step 0, take the arguments of `history`
  from the server (`history` of the answer of
  `GET /api/v1/projects/{project}/onboarding`), and before writing match what
  is already there: the entries of the chronicle by `created_at` and the range
  `first..last` in their text (progress entries carry no labels, and the title
  depends on the language); the decisions by the label `project-onboarding`;
  the overview by its title.
- **A rewritten history** — `--to` is no longer a commit: before step 7, run
  step 4 again with the new arguments on the server; after step 7 nothing
  written is changed, and the summary names the stages with the old hashes.

**The draft** is the local file `.conport/onboarding/draft.md` (its folder
gets a `.gitignore` of `*`): the step, the answers, the arguments of
`npx -y conport@^0.17.0 history`, the stages, the retellings, the candidate decisions, the
draft of the overview and the numbers of what was written. The agent looks for
it in the current working copy, then in the main one, so a session in another
worktree resumes from it. Without a draft — another machine — the agent
starts at step 0, takes the arguments of the history from the server and
checks what is already written before writing again.

## Decline, stop and rollback

- **The user declines the offer** —
  `project_onboarding(project, state='declined')`, or
  `npx -y conport@^0.17.0 api arch onboarding-put --project <project> --state declined`.
  The offer is not shown again; an explicit start is still allowed.
- **The user stops in the middle** without a rollback — the state `declined`
  the same way; what is written stays.
- **The rollback** runs only on the user's word and only before `completed`,
  never as a step of your own; no refusal prescribes it. Delete what was
  written by the numbers of the draft, run
  `npx -y conport@^0.17.0 arch withdraw --all --apply` (without `--apply` it
  only shows what it would remove), and set the state `declined`. After
  `completed`, what is not wanted is deleted by the ordinary means, as in any
  project.

**Declining, stopping, rolling back.** A refusal of the offer is
`project_onboarding(project, state='declined')`: the offer is not shown again,
and a start on request stays open. A stop in the middle without a rollback is
`declined` too, and what was written stays. A rollback runs only on the
owner's word and only before `completed`: what the draft names is deleted,
`npx -y conport@^0.17.0 arch withdraw --all --apply` withdraws the model, and
the state becomes `declined`.

An offer can return only while the state is `not_started` and the
[three conditions for an offer](#a-project-that-is-not-connected) hold.
After a rollback the state is `declined`, so wait for an explicit request.

Decisions, progress entries, documents and tasks do not count: a project may
have them and still have told ConPort nothing about itself. A product context
cleared to an empty object, or a model whose portions were all withdrawn
(`npx -y conport@^0.17.0 arch withdraw --all --apply`), makes the project not connected again, and the offer
comes back.

## Cost

Before step 4 tell the user the number of stages and of commit messages, and
warn that the model of your agent reads the commit messages; they never reach
ConPort. For a long history propose a later `--since`. When the history is
truncated by the limits of the CLI (`history_truncated: true`), the newest
commits stay and the stages are no longer the same on every machine. A later
`--since` does not lift the truncation: the whole line is read up to the
limits whatever the date. Raise the limits with
`CONPORT_GIT_PASS_LIMITS=<commits>:<milliseconds>` (100000:60000 by default)
and run the table of contents again; a truncated table is never cached.

## Without a person

A subagent and a scheduled run (`init` with `questions=false`) get the key
`onboarding`, not the lines of `init`, and the agent never starts the
procedure there: it needs the interviews.

## Several repositories

The repositories of one product are one project of ConPort, each of them a
root of it: one backlog, one roadmap, one model, and the code part of the
model kept apart for each repository (live docs `projects/project-settings`).
Separate products, related by an idea but not by one backlog, are separate
projects linked with `link_project`. Interview 1 asks for the other
repositories of the product and for the products this one works with; the
submodules of the repository are other repositories too.

- **Another repository of the same product** is a new root of this project:
  it needs no project of its own and no other plan. A project without roots
  first names the repository of the session:
  `npx -y conport@^0.17.0 root add <root of the session>` run in it, with
  `--adopt` when the model already has `code:` portions (the command prints
  the labels and the number of anchors the root takes over, and runs only
  with the flag), and `"root": "<root of the session>"` into its
  `.conport.json`. Then the other repository: `"root": "<name>"` into the
  `.conport.json` of that repository, beside the same `project_name`;
  `npx -y conport@^0.17.0 root add <name>` run in that repository; and the
  skeleton of its code, `code:<name>:<unit>` portions and the anchor check
  there (*Attaching a root*). Where it lies on this machine goes into `roots`
  of `.conport.local.json`: `npx -y conport@^0.17.0 root path <name> --save`.
- **A separate product already connected in the same team** —
  `link_project(project, target_project, link_type)` with the fitting type
  (`part_of`, `calls`, `shares_data`, `depends_on`), or
  `POST /api/v1/projects/{project}/project-links` with `target_project` and
  `link_type` through `npx -y conport@^0.17.0 api` (its `--help` lists the
  resource and the operation of that route), and section 5 of the overview
  links to its project.
- **A separate product not connected yet** — the summary gives one action:
  `connect <product> the same way and link the projects`.
- **A project that already holds several repositories** (another repository
  names the same project in its `.conport.json`) is not split by the
  onboarding: the skeleton and the history are taken from the repository of
  the session, and every other repository becomes a root of the project — the
  summary names each with the action
  `attach <repository> as the root <name> of this project`. A decision of the
  project itself that keeps the code out of the model because the project
  holds several repositories goes to the user in interview 1: the roots
  replace it, and on the user's word it is deprecated by step 1a.

### Attaching a root

Start with [Several repositories](#several-repositories) and the
[root settings](./settings.md#roots) for each working copy.

A repository of the product that is not a root yet joins a connected project
— after the summary of its onboarding, or at any time later — in that
repository, with a draft of its own (`.conport/onboarding/draft.md` there):

1. **The root**, as *Another repository of the same product* above says.
2. **The skeleton** of its code: step 3 run in that repository,
   `code:<name>:<unit>` portions and `npx -y conport@^0.17.0 arch check`
   there.
3. **The history** of that repository: steps 4 to 7 for its chronicle and its
   decisions — the stages, the retellings, the approval and the writing. The
   server takes `history` only while the onboarding is `in_progress`, and
   `completed` stays `completed`: the arguments of the history (`--to`,
   `--since`, `--ignore`) are kept in the draft of that repository alone,
   and `project_onboarding` is not called. Section 5 of the overview names
   the new root. Read the overview itself with `get_document` (`raw=true`)
   or `documents get` as in step 2. Edit that copy and pass its `document_hash`
   with `update_document(project, document_id, content=<the overview>, expected_hash=<document_hash>)`, or
   `npx -y conport@^0.23.0 api documents replace --project <project> --document_id <N> --content "$(cat '<file>')" --expected_hash <document_hash>`.
4. **The report** to the user: the root, its skeleton and the stages of its
   chronicle. The draft is deleted.

### Root setup examples

See [Project Model](https://conport.app/docs/projects/architecture-model.md) and
[Roots](./roots.md#roots) for how the model separates repositories.

The repositories of one product are one ConPort project, each of them a root
of it: one backlog, one roadmap, one model, and the code part of the model kept
apart for each repository (see the project-settings page and *Roots* on the
architecture-model page). Separate products, related by an idea but not by one
backlog, are separate projects linked with `link_project`. The first
interview asks about the other repositories of the product and the separate
products it works with; the submodules of the repository are other repositories too.

- **Another repository of the same product** is a new root of the project, not
  a project of its own, and needs no change of plan. A project without roots
  first names the repository of the session — `npx -y conport@^0.17.0 root add <name>` there,
  with `--adopt` when the model already has `code` portions, and `root` in
  its `.conport.json`. The other repository gets `"root": "<name>"` in its own
  `.conport.json` beside the same `project_name`, `npx -y conport@^0.17.0 root add <name>`
  run in it, and the skeleton of its code: `code:<name>:<unit>` portions and
  `arch check` there. `npx -y conport@^0.17.0 root path <name> --save` writes where it lies
  on this machine into `roots` of `.conport.local.json`.
- **A separate product** already connected in the same team is linked with
  `link_project` (`part_of`, `calls`, `shares_data` or `depends_on`) and
  named in section 5 of the overview, beside the roots of the project; one not
  connected yet gets one action in the result: connect it the same way and link
  the projects.

A project that already serves several repositories — another repository
specifies the same project in its `.conport.json` — is not split: the skeleton and the
history come from the repository of the current session, and the result names
each other repository with one action: attach it as a root of this project.
A decision of the project that kept the code out of the model because of its
several repositories goes to the owner in the first interview: the roots
replace it.

**Attaching a root** to a connected project — after its onboarding or at any
time later — runs in the repository of the root, with a draft of its own: the
root, the skeleton of its code (step 3 there), and the history of that
repository by steps 4 to 7 — its stages, the retellings, the owner's approval
and the writing of its chronicle and decisions; section 5 of the overview
names the new root. Follow *Updating a file or the overview* to read the
overview itself and pass its `document_hash` as `expected_hash`.
The state of the onboarding does not move: `completed` is
final, and the server takes the arguments of the history only while the
onboarding is `in_progress`, so they stay in the draft of that repository.

## Refusals

For either history refusal that calls for the first fill, read
[When to trigger](./bootstrap.md#when-to-trigger) and skip the entry check.

The server answers a refused change of the state with a code and one action
(`error` and `action`; REST answers 422 with the same `detail`):

| Code | When | Do exactly this |
|---|---|---|
| `onboarding_in_progress_elsewhere` | Another member leads the running onboarding, and the call is not `take_over=true` | Another member of this team is onboarding this project: wait for them, or pass take_over=true if they abandoned it https://conport.app/docs/projects/skills/conport/references/project-onboarding.md |
| `onboarding_not_ready` | `completed` while something blocks it; `blockers` names each | Clear each item of `blockers` by its action, then repeat the call. |
| `onboarding_transition_refused` from `not_started` | A state the onboarding cannot move to from `not_started` | From not_started the onboarding moves to in_progress or declined: call project_onboarding with one of them. |
| `onboarding_transition_refused` from `declined` | Anything but `in_progress` from `declined` | From declined the onboarding moves to in_progress only: call project_onboarding(project, state='in_progress') on the user's word. |
| `onboarding_transition_refused` from `completed` | Any change after `completed` | the project is onboarded: work on it as on any other |

`take_over=true` makes you the lead; pass it only on the user's word.

The blockers of `onboarding_not_ready`:

| Kind | When | Do exactly this |
|---|---|---|
| `backfill_not_completed` | The backfill of the model is not `completed` | Complete the model backfill: step 8 of the onboarding procedure, then arch_backfill(project, state='completed'). https://conport.app/docs/projects/skills/conport/references/project-onboarding.md |
| `product_context_empty` | The product context has no version, or its latest is an empty object | Write the product context: PATCH /api/v1/projects/{project}/context/product with {"patch": {…}}. |

The other refusals the procedure meets:

| Code or line | Where | Do exactly this |
|---|---|---|
| `project_limit_reached` | `create_project` on a plan with no free project | change the plan or free a project |
| `name the document type: spec, architecture, runbook, api_docs, tutorial, meeting_notes, plan or other` | A document created or uploaded without its type (REST 422, an error of `add_document`) | Pass the type: `doc_type`, or `--doc-type` of `documents upload`. |
| `doc-<N> already has the title "<title>" with another body: …` | `documents upload` of a title the project holds with another body | The same file changed since its upload: renew doc-N in place, as step 2 says. Another file: give it a title of its own and upload it. |
| `not a git repository: connect without history — the first fill of the conport skill` | `history` outside git | Run the first fill, `references/bootstrap.md` without its own condition. |
| `no commits: connect without history — the first fill of the conport skill` | `history` in a repository without commits | Run the first fill, `references/bootstrap.md` without its own condition. |
| `shallow clone: run git fetch --unshallow and run conport history again` | `history` in a shallow clone | Run `git fetch --unshallow`, then step 4 again. |
| `--since takes a date YYYY-MM-DD` | `--since` that is not a date of the calendar | Pass the date as `YYYY-MM-DD`. |
| `--stage takes a stage number: 1, 2, …` | `--stage` that is not a number | Pass the number of a stage of the table. |
| `--ignore takes at most 50 paths of 1 to 512 characters: drop or merge the paths and run conport history again` | More than 50 `--ignore` paths, an empty one or one over 512 characters | Drop or merge the paths, then step 4 again. |
| `no commits after <date>: pass an earlier --since` | `--since` later than the last commit | Pass an earlier `--since`. |
| `no commit <sha>: the history was rewritten — run conport history without --to and start the history pass over` | `--to` is no longer a commit | *Draft and resume*, a rewritten history. |
| `too many stages (<K>): pass a later --since` | More stages than one onboarding takes | Ask the user for a later `--since`. |
| `no stage <N>: the history has <K> stages` | `--stage` outside the table | Run the stages of the table only. |
