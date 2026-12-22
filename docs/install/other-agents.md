# Other agents (`npx skills add`)

**Codex has a plugin:** follow [codex.md](./codex.md) instead of this page.

Shell-capable harnesses — Copilot, Gemini, and others — use ConPort
through the portable **`conport`** and **`conport-roadmap`** skills and the
**`conport` CLI**. The CLI talks straight to the live API without an MCP server.

## 1. Install the skill

Any harness that reads portable [Agent Skills](https://github.com/anthropics/skills)
can install the ConPort skills directly from this repo with the
[skills CLI](https://github.com/anthropics/skills). It scans
`skills/<name>/SKILL.md` and ignores the rest of the plugin (hooks, MCP config,
scripts). Install `conport` with `conport-roadmap`, the roadmap rules the
`conport` skill sends the agent to:

```bash
npx skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap
```

Target a specific agent with `-a` (replace `github-copilot` with `gemini-cli` or
your agent):

```bash
npx skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap -a github-copilot
```

Check that `conport/` and `conport-roadmap/` each contain `SKILL.md` and
the complete `references/` directory. When updating, replace both folders
in full. For `task-N`, open `conport` first, then `conport-roadmap` for task
or release work.

## 2. Get an API key

Generate one at [me.conport.app/dashboard/connect](https://me.conport.app/dashboard/connect)
and export it — **never paste the key into a chat or pass it on the command
line**. The CLI reads it from the environment:

```bash
export CONPORT_API_KEY=cport_live_...
```

or, when no variable is set, from `~/.config/conport/conport.key` — a file
that holds the key alone, one line.

Tenant isolation is enforced server-side. The key is yours: one key works in
your `Private Team` and in every shared team you are a member of, and sees
nothing else.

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

Our package ships no hook for these agents: the agent reads the file itself, by
*Step 1* of the `conport` skill — the root of the repository from
`git rev-parse --show-toplevel`, `project_name` of `.conport.json` there, and a
personal override from `.conport.local.json` beside it (kept out of git; a
linked worktree without one reads the main worktree's). `CONPORT_PROJECT_NAME`
of the agent's environment is read only when no file names the project; in
`~/.config/conport/.env` it is never read. A repository that still keeps its
ConPort settings in the old places (`CONPORT_PROJECT_NAME` in the environment,
`.superpowers/config.json`; the last is no longer read) moves them by
<https://conport.app/docs/projects/project-settings.md>.

A client with no environment variables (Claude.ai, for one) has the user name
the project in the chat, in the same form.

A project that does not exist yet is not created by reading it: ask the
user, and only when they say so run
`npx -y conport@^0.17.0 api projects create --name <project>` — for a team's project
add `--team-id k7m2qx9d`; the name itself never contains `/`.

## 3. Use the CLI

With the CLI alone there is no MCP prefix or `init` call. At session start
and after context loss (including compaction or clearing), resolve the
project again and read onboarding first. Substitute the project handle or
name for `<project>`. If `offer` is true and a person is present, follow
the skill's onboarding instructions before continuing.

```bash
conport api arch onboarding --project <project>
conport api __schema
conport api tasks list --project <project>
```

If a reference is missing, read its published copy before acting. Replace
`<topic>` with the page name without `.md`. If neither copy is available,
ask for the text and defer the write that needs it.

```bash
conport docs projects/skills/conport/references/<topic>
conport docs projects/skills/conport-roadmap/references/red-flags
```

Without a global install, use `npx -y conport@^0.17.0` for `conport`.

```bash
# First read, including after a reset
npx -y conport@^0.17.0 api arch onboarding --project <project>

# Discover every resource and operation from the live OpenAPI spec
npx -y conport@^0.17.0 api __schema

# Call any operation: conport api <resource> <operation> [--flags]
npx -y conport@^0.17.0 api tasks list --project <project_name from .conport.json>
npx -y conport@^0.17.0 api search create --query "auth flow"

# Browse the live docs (keyless — also verifies connectivity)
npx -y conport@^0.17.0 docs
```

`npx -y conport@^0.17.0 docs` works without a key and confirms the CLI can
reach the API. Everything under `conport api …` is generated from the live
OpenAPI spec, so `__schema` is the source of truth for resources, operations,
and flags — run `npx -y conport@^0.17.0 api <resource> --help` for the exact
options of any one operation. `conport api …` takes the project only from
`--project`: pass `project_name` of `.conport.json` as the file has it.

## Optional: MCP

If your agent also speaks MCP, you can instead point its MCP config at the
hosted server rather than using the CLI:

```
url:  https://api.conport.app/mcp/
auth: Bearer ${CONPORT_API_KEY}
```

Choose `init` by name on the connected ConPort server at session start and
after context loss. A server named `conport` may show `mcp__conport__init`.
Use the prefix your client shows.

The exact config shape depends on your harness — see its MCP docs. The Cursor
guide ([cursor.md](./cursor.md)) is a concrete worked example of the
server + skill combination. For most CLI-tier agents the `conport` CLI path
above is simpler and needs no extra configuration.

## Optional: Superpowers overlay

If the project works with the Superpowers skills, specs and plans can live in
ConPort instead of `docs/superpowers/`. Turn it on with
`"plugins": { "superpowers": true }` in `.conport.json`; the old switch
`.superpowers/config.json` is no longer read. Our package ships no hook for these
agents: the agent gets the overlay rules from the **Superpowers overlay** block of
the `conport` skill. There is no commit guard either, so nothing refuses a
commit of a new file under `docs/superpowers/` — the rules alone keep specs and
plans out of git. The rules call the `conport` CLI, which takes the project from
`.conport.json` from 0.11 on (`npx -y conport@^0.17.0`) and needs the key from
step 2 in `CONPORT_API_KEY` or, alone on one line, in
`~/.config/conport/conport.key`. See the
[README](../../README.md#superpowers-overlay).
