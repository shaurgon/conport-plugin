# Project Settings in .conport.json

The ConPort settings of a project live in one file, `.conport.json`, in the
root of the repository. It is committed and shared by the team: the hooks and
skills of the conport plugin, the `conport` CLI, the Orca plugin and the Herdr
mod read it, and an agent without the plugin's session-start hook (Cursor, or
Codex until the user trusts the hook) reads it by the text of the skill.
A new member clones the repository, and every agent works with the right
ConPort project without setting anything up.

The API key is never kept in this file: the `conport` CLI reads
`CONPORT_API_KEY` from the environment, else `~/.config/conport/conport.key`
— a file that holds the key alone, one line — and the plugin reads it from its
own settings.

This page describes the file, then leads an agent through moving the old
settings into it, removing the old places left beside it and rolling the move
back.

## FIRST ACTION OF THE SESSION

### Step 1: Determine the project name

Local Git checks and tool setup require a shell and access to the repository.
Without that access, explain what is missing, prepare the command for the
user and say that you have not run it. In chat without files, ask for the
project explicitly.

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
`<project>` is a project of the user's own `Private Team` — see *TEAMS* below.
The project's handle (`prk7m2qx9d`) works in any team and survives renames and
moves — prefer it.

For team addresses and refusals read [TEAMS](./teams.md#teams--one-key-every-team).
The [settings example](#step-1-determine-the-project-name) applies both with
and without hooks. For a move, read [Steps](#steps) here before editing.
When a diagnostic names https://conport.app/docs/projects/project-settings.md
use [When to move](#when-to-move) in this file first.

**The hook's line — look for it first, in any client.** The plugin's
session-start hook runs in Claude Code and, once the user has trusted it in
`/hooks`, in Codex. It reads the files and prints the
line `ConPort project: <X> (from <.conport.json | .conport.local.json | CONPORT_PROJECT_NAME>)`.
Take the name and its source from that line; pass the name to `init` exactly
as printed and do not read the files again. In Codex the hook says nothing of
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

Every line the hook prints about the settings names one action; tell the user
the line and do the action only with their consent:

- `project_name from .conport.local.json (<Y>) overrides .conport.json (<X>)` —
  the personal file wins; nothing to do unless the user did not mean it.
- `CONPORT_PROJECT_NAME is ignored: <file> names <X> — remove the variable` —
  the file wins over the variable.
- `ConPort settings are in the old places (<list>): move them to .conport.json — https://conport.app/docs/projects/project-settings.md`
  or `Old ConPort settings left (<list>): remove them — https://conport.app/docs/projects/project-settings.md` —
  fetch that document and carry out the document with the user before the
  user's task.
- A line about a tool of the project — `Superpowers is not installed: …`,
  `Superpowers is turned off in Claude Code: turn it on — claude plugin enable <id> --scope <user | project | local>`
  (the scope of the settings whose `false` wins; run in a shell, the command
  writes there —
  `--scope project` changes the shared `.claude/settings.json` of the project,
  usually a decision of the team: tell the user so before asking, and offer
  `--scope local` to turn it on for them alone),
  `codegraph is not installed: …`, `No codegraph index in this working tree: …`,
  `` `plugins.superpowers` is not set while Superpowers is installed: … `` or
  `` `plugins.codegraph` is not set while the codegraph index is built: … ``
  (with the key `true`, the head goes on with `, while …` before the colon) —
  names the one step that connects the tool. Never pass it over in silence:
  tell the user, press for the tool to be connected and take the step with
  their consent. When the user declines, set the key to `false` (in
  `.conport.local.json` for one person or one working tree, in `.conport.json`
  for the team): the line is not said again.
- `remove root from .conport.local.json — the root is set by .conport.json` —
  the root is a property of the repository: move the key into `.conport.json`.
- `roots is read from .conport.local.json only` — `roots` holds the paths of
  the other roots on this machine: move the key into `.conport.local.json`.

**The root line.** When `.conport.json` sets `root` — in a project with one
root as with several — the hook prints a second line, `ConPort root: <root> (from .conport.json)` —
`ConPort root: <handle>:<root> (from .conport.json)` when `project_name` is
the handle. The root is the name after `<handle>:`; pass it to `init` as
`root` (*Step 2*). No `ConPort root:` line — call `init` without `root`. The
root is read from `.conport.json` alone (*Roots* under *PROJECT MODEL*).

`CONPORT_PROJECT_ID` is no longer read. While it is set, the session-start hook
shows the user the line
`CONPORT_PROJECT_ID is no longer read — set project_name in .conport.json to the project's handle or name`
itself; do not repeat it. If the user asks, the fix is: the project's handle
goes into `project_name` of `.conport.json` and `CONPORT_PROJECT_ID` is
removed.

**Without the hook's line** (not in Claude Code with the plugin) — apply the
whole rule yourself before `init`:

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
6. **Old places.** The overlay flag is no longer read; every old place only
   sends you to the document. Look at the root for `env.CONPORT_PROJECT_NAME` in
   `.claude/settings.local.json` or `.claude/settings.json` and the key
   `conport` in `.superpowers/config.json` (also at the root of the main
   worktree). Without `.conport.json` and with any of them or with
   `CONPORT_PROJECT_NAME` in your environment — or with `.conport.json` and
   one of them left — fetch
   `https://conport.app/docs/projects/project-settings.md` and carry out the
   document with the user before the user's task.
7. **No name** — stop, do not call `init`, and ask the user to write
   `project_name` into `.conport.json` (the block above) and restart the agent.
8. **The tools.** With a name, read `plugins.superpowers` and
   `plugins.codegraph` only from `.conport.json` and `.conport.local.json`.
   The old switch only triggers the migration in step 6. If neither file
   sets `plugins.superpowers`, the overlay stays off. Follow the rule below
   for tools that are not connected.
   A key set to `false` is the user's refusal: say nothing of that tool.
   Otherwise a tool is connected when its key is `true` and the tool is there —
   Superpowers when its skills (brainstorming, writing-plans) are available in
   your session; codegraph when `codegraph --version` answers and `.codegraph/`
   is at the root of the working tree. For each
   tool not connected, never pass it over in silence: tell the user the first
   step it misses and press for it, taken with their consent — install
   or turn on Superpowers for your agent; install codegraph
   (`npm install -g @colbymchenry/codegraph`); build the index (`codegraph init`
   at the root); set the key to `true` (for Superpowers: turn the overlay on,
   *Superpowers overlay* below). When the user declines, set the key to `false`
   in `.conport.json` (in `.conport.local.json` for one person or one working
   tree) and do not ask again.
9. **The root of the session.** `root` of `.conport.json` names this
   repository among the roots of the project (*Roots* under *PROJECT MODEL*):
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

**Claude.ai Chat** — there are no settings files; the user names the
project (its handle, `<project>`, or `k7m2qx9d/<project>` for a team's project).
Ask for it.

For the switch see [Superpowers overlay](./overlay-settings.md).
Before calling `init`, return to **Step 2: Call init** in the conport skill
or [the published step](https://conport.app/docs/projects/skills/conport/start.md#step-2-call-init).
Read [Roots under PROJECT MODEL](./roots.md#roots) for the session root
and [Roots](#roots) for the repository settings.

## The file

### Where it is

- **`.conport.json`** lies in the root of the current working copy
  (`git rev-parse --show-toplevel`).
- **`.conport.local.json`**, the personal file, lies in the root of the
  current working copy or, when it is not there, in the root of the main
  working copy: the parent of `git rev-parse --git-common-dir`, only when the
  last part of that path is `.git`. An ignored file is not copied into a linked
  working copy (`git worktree`), so this is where it is found. A submodule and a
  worktree of a bare repository have no main working copy.
- **Outside git** (`git rev-parse` answers `not a git repository`) the root is
  the current folder, and both files are looked for only there.
- **git fails in another way** (it is not installed, `detected dubious
  ownership`, a timeout): no project is set, and neither the current folder
  nor the variable takes its place.
- Folders above the root are never searched. A plan's companion file
  `<file>.conport.json` is not a settings file.

### Keys

```json
{
  "$schema": "https://conport.app/schema/conport.json",
  "project_name": "prk7m2qx9d",
  "plugins": { "superpowers": true, "codegraph": true },
  "arch": {
    "ignore": ["**/fixtures/", { "path": "db/migrations/**", "reason": "SQL migrations are no entities of the model" }],
    "git": true
  },
  "units": [
    { "unit": "the app",
      "carriers": [ { "path": "package.json", "read": { "json": "version" } } ] }
  ]
}
```

| Key | Type | In `.conport.local.json` | Meaning |
|---|---|---|---|
| `$schema` | string | — | The address of the JSON schema, for editors; readers do not check it |
| `project_name` | non-empty string | read | Any form `init` takes: the project handle, `<project>`, `pers/<project>`, `<team id>/<project>`. Spaces around it are cut off |
| `plugins.superpowers` | `true` or `false` | read | The Superpowers overlay; no key — off (the old flag in `.superpowers/config.json` is no longer read) |
| `plugins.codegraph` | `true` or `false` | read | The codegraph index in `arch check`: `true` — used, `false` — not, no key — used when an index is there |
| `arch.ignore` | a list of path patterns or `{"path", "reason"}` objects | not read | Paths that make no debts of the project model in `arch check`; `reason` is for people |
| `arch.git` | `true` or `false` | not read | `false` — `arch check` takes no facts from git; no key — on |
| `units` | a list | not read | The manifest of the released units: read by no ConPort component; a project's own release tools may read it |
| `root` | a root name: lower-case letters, digits and `-`, up to 32 characters, not `none` | not read | The root of the project this repository is, in a project of several repositories |
| `roots` | an object of root names and paths | read only here | The paths of the other roots of the project on this machine |

A key the table does not name is skipped. The keys marked "not read" belong to
the whole team: in `.conport.local.json` they give a line and are not read.
`roots` is the other way round: it belongs to one machine, and in
`.conport.json` it gives a line and is not read.

### Roots

A project of several repositories names each of them by a root. The root is a
property of the repository, so `.conport.json` sets it and the team shares it:

```json
{
  "$schema": "https://conport.app/schema/conport.json",
  "project_name": "prk7m2qx9d",
  "root": "backend"
}
```

Where the other repositories of the project lie is known only to one machine,
so `.conport.local.json` lists them by root name:

```json
{
  "roots": { "frontend": "../frontend", "docs": "/work/docs" }
}
```

A path is absolute or relative to the folder of the personal file that holds
it: the root of the current working copy, or of the main working copy when
the personal file is read from there. A root name that breaks the form, a path
that is not a non-blank string or a `roots` that is not an object drops the
whole `roots`, with a line. A project of one repository needs neither key.

**The fingerprint of a root.** The server binds each root to the fingerprint
of its repository — its smallest root commit, `git rev-list --max-parents=0
HEAD`, the same in every worktree and clone — and refuses a call from another
repository with `root_repo_mismatch`. `npx -y conport@^0.17.0 root add` sends it; when it
sends none, the first `arch check` or `arch submit` with the root binds it.
What the fingerprint cannot tell:

- **Two repositories of one history** (one split off the other) have one
  fingerprint: add the second root with `npx -y conport@^0.17.0 root add <root> --no-fingerprint`.
- **A shallow clone binds nothing.** Its oldest commit is the edge of the
  clone, not the root commit, so `root add`, `arch check` and `arch submit`
  send no fingerprint from it, and `root add` says no fingerprint is bound.
  The first call from a full clone binds it.
- **A wrong binding.** A root bound to the wrong repository is rebound from
  the right one: `npx -y conport@^0.18.0 root rebind <root>` in a full clone of it sends its
  fingerprint (`rebind_project_root`). `npx -y conport@^0.18.0 root rebind <root> --clear`
  unbinds the root, and the next call from a full clone binds its repository.
  The code sources, the anchor checks, the anchors and the tasks keep the
  root: only the binding changes. A fingerprint another root of the project
  holds is refused `root_repo_mismatch`, naming that root.

### The personal file

`.conport.local.json` is ignored by git and lays its readable keys over
`.conport.json`: objects key by key, other values whole. It works alone when
there is no `.conport.json`. Whether it is ignored is checked in the working
copy where it lies.

### Which project a session works with

1. **An explicit argument:** `-p/--project` of the CLI, `init(name)` over MCP.
   It gives no line about the other sources.
2. **`project_name` of the merged files.**
3. **`CONPORT_PROJECT_NAME` in the environment of the process** — only when
   neither file sets `project_name`. An empty value or one of spaces is not
   set; spaces around a value are cut off.

There is no other source: neither the folder `~/.config/conport/`, which holds
only API keys, nor the name of the repository or its folder. When a file is
there but cannot be used — it is not valid JSON, cannot be read, holds no
object, or its `project_name` is empty, not a string or an API key — no
project is set and the variable does not take its place. A valid `.conport.local.json` still applies its keys then.

`npx -y conport@^0.17.0 api …` takes no project from the file: a recipe passes
`--project <project_name from .conport.json>`.

### Lines

When a session starts, the plugin's hook names the project it chose:

`ConPort project: <X> (from <.conport.json | .conport.local.json | CONPORT_PROJECT_NAME>)`

When a project is named and `.conport.json` sets `root`, the next line names
the root of this repository; with a handle as `project_name` the root is
shown after it:

`ConPort root: backend (from .conport.json)`

`ConPort root: prk7m2qx9d:backend (from .conport.json)`

The project line stays as it is. The agent is given both lines whole on every
start of the session, a compacted one included.

The other lines come in this order, from the hook at the start of a session,
from the CLI on stderr before the output of a command, and in the project
status of Orca and Herdr. No line prints a value other than the project name.

| Line | When | What follows |
|---|---|---|
| `git failed (<first line of the error>): ConPort settings were not read` | git failed other than with `not a git repository` | No project is set |
| `<file> cannot be read (<error code>): fix it` | The file is there but is not readable (no permission, a folder by that name) | The file is not read; no project from the variable |
| `<file> is not valid JSON (line <n>, column <m>): fix it` | The text is not JSON; only the position is named, never the text of the file | The file is not read; no project from the variable |
| `<file> must hold a JSON object — fix it` | The JSON is not an object | The file is not read; no project from the variable |
| `<file> holds an API key: revoke it at https://me.conport.app/dashboard/connect, create a new one and keep it in ~/.config/conport/conport.key` | A key named `api_key`, `apiKey` or `CONPORT_API_KEY` (any case, any level), or a string value starting with `cport_` | Those values are not read and printed nowhere; one line per file |
| `<file>: <key> must be <type> — fix it` | A key of the wrong type, an empty `project_name`, a `root` of the wrong form, one bad entry of `roots` | The key is not read; for `project_name` no project is set, and the variable does not take its place |
| `<key> is read from .conport.json only` | `arch` or `units` in `.conport.local.json` | The key is not read |
| `remove root from .conport.local.json — the root is set by .conport.json` | `root` in `.conport.local.json` | The key is not read |
| `roots is read from .conport.local.json only` | `roots` in `.conport.json` | The key is not read |
| `.conport.local.json is not ignored by git: add it to .gitignore` | git tracks the personal file or does not ignore it | The file is read |
| `project_name from .conport.local.json (<Y>) overrides .conport.json (<X>)` | Both files name a project, and the names differ | `<Y>` is taken |
| `CONPORT_PROJECT_NAME is ignored: <file> names <X> — remove the variable` | The variable names another project than the file the name came from | The file is taken |

The lines about a file come for `.conport.json` first, then for
`.conport.local.json`; the lines of a wrong type follow the keys in the order
`project_name`, `plugins`, `plugins.superpowers`, `plugins.codegraph`, `arch`,
`arch.ignore`, `arch.git`, `units`, `root`, and the line
`roots is read from .conport.local.json only` comes after them. In
`.conport.local.json` the lines `<key> is read from .conport.json only` come
for `arch` before `units`, then the line about `root`, then the line of a
wrong `roots`. With an explicit argument the lines about
an overriding personal file and an ignored variable do not come.

The words in place of `<type>`: `project_name` — `a non-empty string`;
`plugins`, `arch` — `an object`; `plugins.superpowers`, `plugins.codegraph`,
`arch.git` — `true or false`;
`arch.ignore` — `a list of path patterns or {"path", "reason"} objects`;
`units` — `a list`;
`root` — `a root name: lower-case letters, digits and -, up to 32 characters, not none`;
`roots` — `an object of root names and paths`.

A file saved with a leading byte order mark or with `\r\n` line ends is read as
usual. The line and column of a JSON error point at the first character where
the text stops being the start of valid JSON (the end of the text when it
breaks off); the column counts from 1.

### Schema

The JSON schema is at `https://conport.app/schema/conport.json`. It describes
the keys above and allows others; `$schema` lets an editor check the file.

See [Keys](#keys) for the full list.

### The old places are not read

The flag `conport.superpowers` of `.superpowers/config.json` is no longer
read: with no `plugins.superpowers` the overlay is off. The flag is only named
by the lines below, until it is moved and removed. The variable
`CONPORT_PROJECT_NAME` stays a source by the order above for good.

See [Which project a session works with](#which-project-a-session-works-with)
for precedence and [When to move](#when-to-move) for both messages.

## Move settings to .conport.json

Checking the working tree requires a shell and access to the repository.
Without them, explain what is missing, prepare the command for someone with
access and say that you have not run it. Wait for the result before editing.

### Before the move

The conport plugin and the `conport` CLI are updated to the release that reads
`.conport.json` (the CLI from 0.11.0, `npx -y conport@^0.17.0`); an older one
does not read the file. The sign: a session starts with the line
`ConPort project:`. Without it, update the plugin first.

### When to move

At the start of a session the plugin's hook looks at the root:

- no `.conport.json`, but an old place is there (the variable in the
  environment or in `.claude/settings*.json`, the key `conport` in
  the [old overlay file](#the-old-places-are-not-read)):
  `ConPort settings are in the old places (<list>): move them to .conport.json — https://conport.app/docs/projects/project-settings.md`;
  follow "Steps" below;
- `.conport.json` is there, but old places are left (any of them but the
  variable in the environment):
  `Old ConPort settings left (<list>): remove them — https://conport.app/docs/projects/project-settings.md`;
  follow "Remove the old places" below.

`.conport/units.json` is no old place: no line names it, and no ConPort component
reads it.

An agent without the hook's lines (Cursor, or Codex until its hook is trusted)
checks the same places itself. On
either line, follow this page before the user's task.

Choose [Steps](#steps) for the first line or
[Remove the old places](#remove-the-old-places) for the second.

### Steps

Take the steps in this order. Make every edit with your own file editing tool,
never with shell commands.

1. **Collect the values:**
   - `env.CONPORT_PROJECT_NAME` from `.claude/settings.local.json` and
     `.claude/settings.json` in the root of the project;
   - `conport.superpowers` from the [old overlay file](#the-old-places-are-not-read) in the root of the
     current and of the main working copy;
   - the project the Orca panel or the Herdr mod remembers for this
     repository, when the user names it.

   These are no source; only name them to the user: `CONPORT_PROJECT_NAME` in
   `~/.config/conport/.env` (on Windows
   `%USERPROFILE%\.config\conport\.env`), in a shell profile, in `.envrc`, in
   the settings of other agents, in CI files.
2. **Turn the name into the handle:** `init(name=<name>)` answers `project`,
   the handle; it survives a rename of the project. When no source names a
   project, or the sources name different projects, ask the user; do not
   choose yourself. When `.conport.json` is already there and names another
   project, ask which one is right.
3. **Write `.conport.json`** in the root of the project, the keys in the order
   `$schema`, `project_name` (the handle), `plugins`, `arch`, `units`. Write
   no empty or missing key: `plugins.superpowers` only when
   `conport.superpowers` was set. Indent by two spaces, end the file with
   `\n`, and use `\n` line ends on every system:

   ```json
   {
     "$schema": "https://conport.app/schema/conport.json",
     "project_name": "prk7m2qx9d",
     "plugins": {
       "superpowers": true
     }
   }
   ```
4. **Remove what moved from the personal places, and only that:**
   - in `.claude/settings.local.json` — the key `env.CONPORT_PROJECT_NAME`;
     leave every other key (permissions, hooks, other variables) as it is, and
     remove `env` when it is left empty. In `.claude/settings.json` the same;
     that file is committed, and the user sees the edit in the diff;
   - in the [old overlay file](#the-old-places-are-not-read) — the key `conport`; delete the file when it
     is left empty;
   - the line `CONPORT_PROJECT_NAME` in `~/.config/conport/.env` (on Windows
     `%USERPROFILE%\.config\conport\.env`) — name it to the user and remove it
     with their consent: the file served all their repositories. The file is
     retired: while it holds more than the API key, a `conport` command with no
     key of its own refuses and names what to move where; once only the key is
     left, the command moves it into `~/.config/conport/conport.key` and
     removes the file.
5. **Leave `.conport/units.json` as it is.** No ConPort component reads it;
   a project's own release tools may.
6. **Ignore the personal file:** add the line `.conport.local.json` to
   `.gitignore` when the file is not ignored. When `.gitignore` holds the
   pattern `*.conport.json` (plan companion files), make sure it does not hide
   `.conport.json` in the root: `git check-ignore .conport.json` prints
   nothing. Otherwise add `!/` immediately followed by `.conport.json` on the same line.
7. **Check:** a new session prints
   `ConPort project: <handle> (from .conport.json)` and no line about the old
   places; `git status` shows `.conport.json`, `.gitignore` and, when it was
   edited, `.claude/settings.json`.
8. **Offer the user a commit;** do not commit yourself.

## Remove the old places

For step 4, see [Steps](#steps).

When `.conport.json` is there and the session starts with
`Old ConPort settings left (<list>): remove them — https://conport.app/docs/projects/project-settings.md`,
take each place of the list in turn. Make every edit with your own file
editing tool, never with shell commands.

- **`env.CONPORT_PROJECT_NAME in .claude/settings.local.json`** or **`in
  .claude/settings.json`** — `.conport.json` names the project. When the
  variable names another project than `project_name`, ask the user which one
  is right and fix `project_name` first. Then remove the key as in step 4
  above.
- **`conport in .superpowers/config.json`** — the flag is no longer read. When
  it is `{"superpowers": true}` and neither `.conport.json` nor
  `.conport.local.json` sets `plugins.superpowers`, the overlay went off with
  the release that stopped reading it: ask the user whether to keep it on, and
  if so set `"plugins": { "superpowers": true }` in `.conport.json`. Then
  remove the key `conport` in the root of the current and of the main working
  copy, and delete the file when it is left empty.

**Check:** a new session prints no line about the old places. **Offer the
user a commit;** do not commit yourself.

## Roll back

Needed only when the conport plugin or the CLI is rolled back to a version
that does not read `.conport.json` (the CLI before 0.11.0).

1. `git revert` the commit of the move.
2. Put `env.CONPORT_PROJECT_NAME` back into `.claude/settings.local.json` and
   the key `conport` back into the [old overlay file](#the-old-places-are-not-read).
3. `.conport/units.json` is still in place (step 5 of the move).

Check: the older plugin sees the project, the Superpowers overlay and the
units.

See [Steps](#steps) for the move that is being undone.
