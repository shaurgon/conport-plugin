# Grok Build (formerly Cursor)

Cursor has been called Grok Build since 30 November 2026. Its files and folders
keep the old name (`.cursor/`, `~/.cursor/`), and so does the rest of this page.
The page is about the app, not about the terminal client `grok`, which has a
folder of its own.

Cursor accepts both our MCP server and our `SKILL.md` bundles directly — no
wrappers, no porting.

Get an API key at https://me.conport.app/dashboard/connect (`cport_live_...`).
The key is yours: one key works in your `Private Team` and in every shared team
you are a member of.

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

Our package ships no hook for Cursor: the agent reads the file itself, by *Step 1*
of the `conport` skill — the root of the repository from
`git rev-parse --show-toplevel`, `project_name` of `.conport.json` there, and a
personal override from `.conport.local.json` beside it (kept out of git; a
linked worktree without one reads the main worktree's). `CONPORT_PROJECT_NAME`
of Cursor's environment is read only when no file names the project. A
repository that still keeps its ConPort settings in the old places
(`CONPORT_PROJECT_NAME` in the environment, `.superpowers/config.json`; the
last is no longer read) moves them by
<https://conport.app/docs/projects/project-settings.md>.

## 1. MCP server

Edit `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (workspace):

```json
{
  "mcpServers": {
    "conport": {
      "url": "https://api.conport.app/mcp/",
      "headers": {
        "Authorization": "Bearer ${env:CONPORT_API_KEY}"
      }
    }
  }
}
```

Then export the key in the shell Cursor inherits:

```bash
export CONPORT_API_KEY=cport_live_...
```

Cursor identifies remote servers by the presence of `url` (vs. `command` for
stdio) — no `"type"` field needed. `${env:VAR}` interpolation is supported in
header values.

## 2. Skills

Cursor auto-scans these directories for `SKILL.md`:

| Path | Scope |
|---|---|
| `.agents/skills/` | workspace |
| `.cursor/skills/` | workspace |
| `~/.agents/skills/` | global |
| `~/.cursor/skills/` | global |

It *also* reads `.claude/skills/` and `~/.claude/skills/`, so if you already
have the Claude Code plugin installed, Cursor inherits the same skills
automatically.

Otherwise, install all four ConPort skills into Cursor with one command:

```bash
npx skills add shaurgon/conport-plugin --skill conport --skill conport-routine --skill conport-roadmap --skill superpowers-conport -a cursor
```

Keep all four skill folders intact, including `SKILL.md` and `references/` in each.

## Verify

Restart Cursor. Under **Customize** in the sidebar the `conport` server should
be turned on; it lists 91 tools. If it does not connect, read the MCP Logs in
the Output panel. Choose `init` by name on the `conport` server. For example,
it may appear as `mcp__conport__init`. Use the prefix your client shows for
both tools. In Agent chat, ask:

> Call `init` with `project_name` from `.conport.json`. If it answers
> `project_not_found`, call `create_project` with the same name and repeat `init`.

`init` only finds a project, it never creates one, and the agent calls
`create_project` only on your word — which this request gives it.

Expected: a JSON response with `project` (the project's handle) and `summary`. Type `/conport` in
chat — the skill should be offered as a slash completion.

## Superpowers overlay (optional)

If the project works with the Superpowers skills, specs and plans can live in
ConPort instead of `docs/superpowers/`. Turn it on with
`"plugins": { "superpowers": true }` in `.conport.json`; the old switch
`.superpowers/config.json` is no longer read. Our package ships no hook for Cursor:
the agent gets the overlay rules from the **Superpowers overlay** block of the
`conport` skill. There is no commit guard either, so nothing refuses a commit of
a new file under `docs/superpowers/` — the rules alone keep specs and plans out
of git. The rules call the `conport` CLI, which takes the project from
`.conport.json` from 0.11 on (`npx -y conport@^0.17.0`) and needs
`CONPORT_API_KEY` in the environment or the key alone in
`~/.config/conport/conport.key`. See the
[README](../../README.md#superpowers-overlay).

## Updating

Cursor doesn't ship plugin auto-update for skills, so the skill folders
need to be replaced by hand.

1. The server emits a one-line notice on session start when your installed
   `skill_version` is behind:

   ```
   [SKILL UPDATE] conport 13.0.0 → 13.10.0 (minor). Changelog: <url> · Install: <url>
   ```

2. Pull the latest skills from this repo, or run the install command of
   *2. Skills* again.
3. Replace the whole `skills/conport/` folder and each of the other three
   folders in full (`skills/conport-roadmap/`, `skills/conport-routine/` and
   `skills/superpowers-conport/`). Keep `SKILL.md` together with `references/`
   in every folder so the procedures match the installed skill.
4. Restart Cursor.

> The MCP server itself doesn't need updating from your side — that lives
> at `https://api.conport.app/mcp` and is updated independently. The
> notice fires only when the agent-facing SKILL.md content has shifted.
