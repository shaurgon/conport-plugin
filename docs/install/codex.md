# Codex

ConPort is a plugin for the Codex CLI: one install brings the MCP server, four
skills and a session-start hook. The install commands were checked with Codex
CLI 0.179.
The IDE extension does not take plugins: see
[Without the plugin](#without-the-plugin).

## 1. Install the plugin

```bash
codex plugin marketplace add shaurgon/conport-plugin
codex plugin add conport@conport-plugin
```

The plugin brings:

- 4 skills (`conport`, `conport-routine`, `conport-roadmap`,
  `superpowers-conport`), each with its `references/` directory
- the MCP server `conport` at `https://api.conport.app/mcp/`
- 1 hook, `SessionStart`, which names the project of the repository

**Remove old copies of the skills.** Codex shows a skill you installed by hand
beside the one of the plugin, as `conport` and `conport:conport`. Delete the
folders `conport`, `conport-roadmap`, `conport-routine` and
`superpowers-conport` from `~/.agents/skills/` and from `.agents/skills/` of
your repositories.

## 2. Sign in

```bash
codex mcp login conport
```

The browser opens the ConPort sign-in page. No API key is needed.

**With an API key instead**, for a machine without a browser: create a key at
https://me.conport.app/dashboard/connect (`cport_live_...`), keep it in the
environment variable `CONPORT_API_KEY` and add the server yourself:

```bash
codex mcp add conport --url https://api.conport.app/mcp/ --bearer-token-env-var CONPORT_API_KEY
```

The command writes the name of the variable, not the key, to Codex's
`config.toml`. This server replaces the plugin's one of the same name, so there
is still one `conport`. To go back to the sign-in, run
`codex mcp remove conport`.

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

A personal override goes into `.conport.local.json` beside it, kept out of git;
a linked worktree without one reads the main worktree's. `CONPORT_PROJECT_NAME`
of Codex's environment is read only when no file names the project. A repository
that still keeps its ConPort settings in the old places moves them by
<https://conport.app/docs/projects/project-settings.md>.

## 3. Trust the hook (optional)

Codex runs a hook of a plugin only after you have reviewed it. Start `codex` in
the repository, type `/hooks`, read the hook of `conport` and trust it. It runs
`node`, so Node.js must be on the PATH. From the next session on it prints

```text
ConPort project: <project> (from .conport.json)
```

and says when a setting is wrong or the codegraph index is missing. It reads
only local files, sends nothing and needs no key.

Everything works without the hook too: the agent then reads `.conport.json`
itself, by *Step 1* of the `conport` skill.

The other hooks of the ConPort plugin run in Claude Code only. In Codex nothing
refuses a command or a commit; the rules of the skills hold on their own.

## Verify

Start a new session and choose `init` by name on the `conport` server. It may
appear as `mcp__conport__init`. Use the prefix your client shows. Ask Codex:

> Call `init` with `project_name` from `.conport.json`. If it answers
> `project_not_found`, call `create_project` with the same name and repeat `init`.

`init` only finds a project, it never creates one, and the agent calls
`create_project` only on your word — which this request gives it.

Expected: a JSON response with `project` (the project's handle) and `summary`.
If the server is not signed in, `codex mcp list` says so: repeat step 2.

## Updating

```bash
codex plugin marketplace upgrade
codex plugin add conport@conport-plugin
```

The first command fetches the current release, the second installs it. When the
update changed the hook, Codex stops running it until you review it again in
`/hooks`. The server says when your copy is behind with a `[SKILL UPDATE]` line
at the start of a session.

## Without the plugin

In the IDE extension, or where MCP is not available, use the skills with the
`conport` CLI:

```bash
npx skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap -a codex
```

The CLI needs `CONPORT_API_KEY` in the environment or the key alone in
`~/.config/conport/conport.key`. The commands are in
[other-agents.md](./other-agents.md#3-use-the-cli). Do not install these copies
beside the plugin.

## Superpowers overlay (optional)

If the project works with the Superpowers skills, specs and plans can live in
ConPort instead of `docs/superpowers/`. Turn it on with
`"plugins": { "superpowers": true }` in `.conport.json`. A trusted hook tells
Codex the overlay is on; without it the agent finds the switch by the
**Superpowers overlay** block of the `conport` skill. There is no commit guard
in Codex, so the rules alone keep specs and plans out of git. They call the
`conport` CLI, which needs the key as above. See the
[README](../../README.md#superpowers-overlay).
