# Installing ConPort (agent guide)

> **You are a coding agent installing ConPort for the current project.**
> Follow these steps in order. ConPort is a project-memory / context service:
> once it's wired in you can track this project's tasks, decisions, and docs,
> and search across all of them in plain language. Work in the user's harness —
> any of Claude Code, Codex, Grok Build (formerly Cursor), Claude.ai, Copilot,
> Gemini, or another agent. Pick the path that matches your harness in **Step 2**.

The whole install is one human step (the user supplies an API key once) plus a
few commands you run yourself. Do not improvise extra files, credentials, or
config — only what's below.

---

## Step 1 — API key (the one thing the user must do)

ConPort needs a per-user API key. **You never invent, store, or echo it.**

1. Tell the user to open
   <https://me.conport.app/dashboard/connect>, sign in, and create a key. The
   value looks like `cport_live_...` and is shown exactly once.
2. Ask the user to make it available to you as the environment variable
   `CONPORT_API_KEY` — either by exporting it in the shell you run commands in:

   ```bash
   export CONPORT_API_KEY=cport_live_...
   ```

   or, for the `conport` CLI, by saving the key alone, one line, in
   `~/.config/conport/conport.key`, or by pasting it into the harness's secure secret / credential field (Claude
   Code's plugin `api_key` prompt, Cursor's MCP env).

Codex and Claude.ai can sign in with OAuth instead: over MCP they need no key.
The `conport` CLI always needs one.

**Secret discipline — non-negotiable:**

- Do **not** write the key into any file in the repository (no `.env` committed,
  no config, no script, no doc).
- Do **not** print, echo, or repeat the key back — not even a prefix or the
  first characters.
- Do **not** put it on a command line as an argument (it would land in shell
  history). It is read from the environment only.
- If the user pastes it into chat anyway, warn them it is now visible in the
  transcript and proceed without repeating it.

Tenant isolation is enforced server-side: a key identifies its owner and only
ever sees what that user is a member of — one key works in the user's
`Private Team` and in every shared team they belong to.

---

## Project name (required)

```text
Set project_name in .conport.json at the root of the repository and commit the file.
Any repository: the project's handle, e.g. prk7m2qx9d — init, list_projects and the projects page of the dashboard show it.
Personal repository: <project>.
Team repository: k7m2qx9d/<project> — the team ID is on the team's settings page.
A bare name in a team repository sends every member to their own Private Team.
Never put the API key into the file: it is committed.
```

The file `.conport.json`:

```json
{
  "$schema": "https://conport.app/schema/conport.json",
  "project_name": "<project>"
}
```

It is shared by the team: whoever clones the repository works with the same
project, whatever agent they use. It is read at the root of the current git
worktree (outside git, in the current folder), never above it. A personal
override goes into `.conport.local.json` beside it, which must stay out of git
(add it to `.gitignore`); a linked worktree without one reads the main
worktree's. `CONPORT_PROJECT_NAME` of the agent's environment is read only when
no file names the project; in `~/.config/conport/.env` it is never read.

Who reads it:

- **Claude Code** — the plugin's hooks at session start, which print
  `ConPort project: <project> (from .conport.json)`.
- **Codex** — the plugin's session-start hook, once the user has trusted it in
  `/hooks`; until then the agent itself, by *Step 1* of the `conport` skill.
- **Cursor and other agents** — the agent itself, by the same step.
- **The `conport` CLI** (from 0.11) — for the commands that work in a project;
  `conport api …` takes the project only from `--project`.
- **No repository (Claude.ai)** — the user names the project in the chat, in
  the same form.

The name is never taken from anywhere else. If no file names the project, ask
the user which project it is — do not make a name up — write `.conport.json`
with it and offer the user a commit. A repository that still keeps its
ConPort settings in the old places (`env.CONPORT_PROJECT_NAME` in
`.claude/settings.local.json`, `.superpowers/config.json`; the last is no
longer read) moves them by
<https://conport.app/docs/projects/project-settings.md>.

---

## Step 2 — pick the execution layer for your harness

There are two ways to give yourself ConPort tools. **Choose by capability, not
preference:** if you can run shell commands, use the CLI path — it works in the
current session with no restart.

### Path A — you have a shell (Codex, Copilot, Gemini, Cursor terminal, Claude Code)

This works immediately, **no harness restart needed**.

1. Verify connectivity with the public docs command (no key required):

   ```bash
   npx -y conport@^0.17.0 docs
   ```

   You should see a docs index (a `docs_version:` line and a list of pages). If
   this fails, the network or `npx` is the problem — fix that before continuing.

2. From now on, run ConPort operations through the `conport` CLI. It is generic
   over the live OpenAPI spec and authenticates from `CONPORT_API_KEY`, else
   from `~/.config/conport/conport.key`. Discover
   the full surface yourself:

   ```bash
   npx -y conport@^0.17.0 api __schema            # every resource + operation
   npx -y conport@^0.17.0 api tasks --help        # operations under one resource
   npx -y conport@^0.17.0 api tasks list --help   # flags for one operation
   ```

   Common operations (all read the key the same way):

   ```bash
   npx -y conport@^0.17.0 api projects list
   npx -y conport@^0.17.0 api tasks list --project <project_name from .conport.json>
   npx -y conport@^0.17.0 api decisions list --project <project_name from .conport.json>
   npx -y conport@^0.17.0 api search ...      # see: conport api search --help
   ```

   Browse deep reference any time with `npx -y conport@^0.17.0 docs <topic>` or
   `npx -y conport@^0.24.0 docs --search <query>`.

3. (Agent-framework runtimes only — Hermes, Pi, and similar multi-agent
   harnesses with persistent agent identity.) The agent-memory line is a
   separate CLI:

   ```bash
   npx -y conport-agent api __schema
   npx -y conport-agent remember ...   # intent aliases: remember / recall / create-kind / event
   ```

   A normal project install does **not** need `conport-agent` — skip it unless
   the user explicitly runs a multi-agent framework. The agent-memory line is a
   separate, privately distributed unit.

### Path B — you are an MCP host (Claude Code, Codex, Cursor, Claude.ai)

The MCP path exposes a richer native tool surface (`init`, `search`,
`sync_decision`, block-level document tools, …) directly in the harness.

**Trade-off, state it to the user:** MCP config changes require
**restarting / reloading the harness** to take effect. For an in-session
agentic install the CLI path (Path A) is faster because it needs no restart.
If the harness has a terminal, you can use Path A now and add MCP later.

To wire the MCP server, follow the exact per-harness config in:

- Claude Code → [docs/install/claude-code.md](./docs/install/claude-code.md)
  (the plugin marketplace installs MCP + skills + hooks in one step)
- Codex → [docs/install/codex.md](./docs/install/codex.md) (two commands install
  MCP + skills + a session-start hook; the user signs in and reviews the hook)
- Cursor → [docs/install/cursor.md](./docs/install/cursor.md)
- Claude.ai → [docs/install/claude-ai.md](./docs/install/claude-ai.md)

All of them point the server at `https://api.conport.app/mcp/`. Claude Code and
Cursor send `Authorization: Bearer` with the key; Codex and Claude.ai sign in
with OAuth. After editing MCP config, tell the
user to reload/restart the harness, then continue at Step 4.

---

## Step 3 — install the runtime discipline skill

The `conport` skill carries ConPort's always-on rules (run `init` at session
start, search before answering, save decisions and progress as they happen).
Install it so you actually follow them, together with `conport-roadmap`, the
roadmap rules the `conport` skill sends you to.

```bash
npx -y skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap -a <your-agent>
```

Replace `<your-agent>` with your harness (`github-copilot`, `gemini-cli`,
`cursor`, …). List what's available first if unsure:

```bash
npx -y skills add shaurgon/conport-plugin --list
```

Notes:

- **Claude Code** and **Codex** already bundle these skills via the plugin
  (Path B) — you don't need this command there. For Codex without the plugin (its
  IDE extension) pass `-a codex`.
- **Cursor** can take the skill via `.cursor`/`.agents` skill paths or this
  command; see [docs/install/cursor.md](./docs/install/cursor.md).

---

## Step 4 — verify and report

1. Bootstrap ConPort and confirm it works:
   - **MCP host:** call the `init` tool with `project_name` of
     `.conport.json` (`mcp__conport__init` in Claude Code, or the
     equivalent MCP tool name). `init` only finds a project, it never creates
     one: for a project that does not exist yet it answers
     `project_not_found`. Ask the user, and only when they say so call
     `create_project` with the same name, then call `init` again.
   - **CLI host:** run `npx -y conport@^0.17.0 api projects list`, then list this
     project's tasks with
     `npx -y conport@^0.17.0 api tasks list --project <project_name from .conport.json> --status TODO,IN_PROGRESS,REVIEW`
     — the flag takes the name as the file has it, `k7m2qx9d/<project>` included.
     A project that does not exist yet is not created by reading it: ask the
     user, and only when they say so run
     `npx -y conport@^0.17.0 api projects create --name <project>` — for a team's project
     add `--team-id k7m2qx9d`; the name itself never contains `/`.

2. Report the result to the user in plain language: confirm the connection
   works, name the project ConPort resolved, and summarize its current
   backlog (open tasks, recent decisions). If the project is new and empty, say
   so and offer to start capturing decisions and tasks as you work. If `init`
   answered `project_name_in_other_team`, show the user its `candidates` and
   ask them to put the chosen name into `project_name` of `.conport.json`.

If `init` (or the first CLI call) returns auth errors, the key isn't reaching
the process — recheck that `CONPORT_API_KEY` is set in the environment you run
in, or that `~/.config/conport/conport.key` holds the key alone (Step 1). Do not paper over it by hard-coding the key anywhere.

---

## Per-harness reference

| Harness | Guide |
|---|---|
| Claude Code | [docs/install/claude-code.md](./docs/install/claude-code.md) |
| Codex | [docs/install/codex.md](./docs/install/codex.md) |
| Grok Build (formerly Cursor) | [docs/install/cursor.md](./docs/install/cursor.md) |
| Claude.ai (web) | [docs/install/claude-ai.md](./docs/install/claude-ai.md) |
| Other CLI agents (Copilot / Gemini) | [docs/install/other-agents.md](./docs/install/other-agents.md) |
