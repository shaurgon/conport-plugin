# Choosing the repository

Before passing `root` to `init` or making a code call, check which repository the session uses.

### Roots

A project may be made of several git repositories — its **roots**. A root is
a repository as a whole: the units of a monorepo are units of one root, not
roots. Its name is made of lowercase Latin letters, digits and `-`, starting
with a letter or a digit, up to 32 characters, never `none`; it is shown as `<handle>:<root>`.

| Roots | What the project is | What changes |
|---|---|---|
| none | one repository without a name | Nothing: every call works as before |
| one | one repository with a name | A call without a root takes the only root; `code:<label>` stays the address |
| two or more | several repositories | A code portion, an anchor check, a `code:` address and a `path` or `symbol` anchor of a document portion name their root |

**The root of the session** is the repository the session works in, by its
name among the roots of the project (*PROJECT MODEL → Roots*). In a project
with roots the answer carries `roots` (each `id` and `name`) and `root` — the
root named, or the only root when none was named; a project without roots
carries neither key. With `root` the debts of that root come first in
`arch.debts` and `backlog.top` keeps the tasks of that root and the tasks
without one. A project of several roots called without `root` is loaded
without a `root`, and `instructions` carries
`The project has roots …: set root in .conport.json` — tell the user to set
`root` in `.conport.json` of this repository to the name of its root: until
then the CLI sends no code call (`arch check`, a code portion) from it.

In the conport skill, follow [Step 1](https://conport.app/docs/projects/skills/conport/start.md#step-1-determine-the-project-name)
to identify the project and [Step 2](https://conport.app/docs/projects/skills/conport/start.md#step-2-call-init)
to pass the root to `init`.

**The root of the session** is `root` of `.conport.json` of the repository
you work in (*Step 1*), passed to `init` (*Step 2*). `roots` of
`.conport.local.json` holds the paths of the other roots on this machine;
`npx -y conport@^0.17.0 root path <root>` prints the path of a root — from
`roots`, else a folder beside the main working copy whose `.conport.json`
names the same project and that root (`--save` writes it into `roots`).

**The roots are managed** with `project_roots`, `add_project_root`,
`rename_project_root`, `rebind_project_root` and `remove_project_root`, or
from the repository with `npx -y conport@^0.17.0 root list`, `root add <root>`,
`root rename <root> <new>` and `root remove <root>`, and
`npx -y conport@^0.18.0 root rebind <root>`. Add a root from its own repository with the CLI:
`root add` sends the fingerprint of the repository (its smallest root commit),
and a clone or a worktree of another root is refused `root_repo_mismatch`.
Two repositories with a common history (one split off the other) share that
fingerprint: add the second one with `root add <root> --no-fingerprint`
(`no_fingerprint: true` of `add_project_root`), bound to no repository and
never checked against one. Each of these changes the project: run it on the user's word only.

- The first root of a project with code names that code: `root add` lists the
  labels and the number of anchors it would give the root and runs only with
  `--adopt`.
- A second root makes the project one of several roots: every repository then
  writes its `root` into its `.conport.json`.
- A rename changes the addresses `code:<root>:…`; the person changes `root` in
  `.conport.json` of that repository.
- A root bound to the wrong repository is rebound from the right one:
  `npx -y conport@^0.18.0 root rebind <root>` sends its fingerprint (in a
  shallow clone, run `git fetch --unshallow` first), `root rebind <root> --clear`
  unbinds it (`rebind_project_root` with `fingerprint: null`), and the next
  call from a full clone binds that repository. Its sources, anchors
  and tasks keep the root; a fingerprint another root holds is refused
  `root_repo_mismatch`.
- Removing the only root returns the project to no roots. One of several is
  refused `root_in_use` while code sources, tasks or anchors of document
  portions name it.

**The model in several roots.**

- A code source is `code:<root>:<label>`; `code:<root>:root` is the root unit
  of that repository (the `path` `.` in its root), and a part portion is
  `code:<root>:<unit>.<part>`. `code:<label>` is refused there with
  `code_address_needs_root`, whose message names the full addresses. With one
  root `code:<label>` still works, and `code:<root>:<label>` is accepted too.
  `npx -y conport@^0.17.0 arch submit`, `arch source` and `arch withdraw` turn
  a bare `code:<label>` into `code:<root>:<label>` by `root` of `.conport.json`
  and send the fingerprint of the repository; over MCP write the full address
  yourself.
- An anchor `path` or `symbol` of a code portion takes the root of its source:
  leave `root` out (another root is refused `anchor_root_foreign`). An anchor
  `path` or `symbol` of a document portion carries `root`, the root its path
  or symbol lies in, or the portion is refused `anchor_root_missing`. A
  `command`, a `route` or a `table` has no root.

  ```json
  {
    "source": "doc-N",
    "entities": [
      {"name": "Order store", "type": "store", "action": "introduced", "block": "<block ULID>",
       "note": "The orders both services read",
       "anchors": [{"kind": "path", "value": "db/migrations", "root": "backend"}]}
    ]
  }
  ```

- Entity names stay common to the project: two roots that name one entity
  speak of one thing — a database two services share is one `store` with
  anchors in both roots. Name entities by `arch_names`, as always.
- **`arch check` runs in every root**: `npx -y conport@^0.17.0 arch check` in the repository of each root, on
  `main` or `master`. It sends its root and the fingerprint of the repository,
  checks the anchors of its own root only and sends the facts of git of that
  root. Find the repository of another root with
  `npx -y conport@^0.17.0 root path <root>`. After an epic is merged, run it in
  every root the epic merged into. `npx -y conport@^0.17.0 arch suggest --json`
  proposes the labels of its own root as `code:<root>:<label>`.
- Without `root` in `.conport.json` the CLI sends no code call of a project of
  several roots and prints `write root in .conport.json (project roots: …)`:
  tell the user to set it.

**Tasks.** A task may name its root — the repository it is about: `add_task`
and `update_task` take `root` (a name; `"none"` removes it), and an epic
takes none. `list_tasks(root=<root>)` lists the tasks of that root and
`root="none"` the tasks without one; with `ready=true`, and in `get_agenda`,
a root lists its own tasks and the tasks without a root. From the shell:
`npx -y conport@^0.17.0 task list --in-root <root>|none`. A task of another root
is worked in the repository of that root (`root path`); an epic across several
roots: *Epic in its own branch* under *Execution*.

For an epic across repositories, read [Epic in its own branch](https://conport.app/docs/projects/skills/conport/references/epic.md#epic-in-its-own-branch)
in `references/epic.md`.

For an anchor refused at submission read [Refusals of a portion](./model-refusals.md#refusals-of-a-portion). For the check in each repository read [The anchor check](./model-code.md#the-anchor-check).

**Refusals of the roots.** `anchor_root_missing`, `anchor_root_foreign` and
`root_not_found` of an anchor are refusals of a portion (*Refusals of a
portion* above). The others:

| Code | When | Do exactly this |
|---|---|---|
| `root_not_found` | A root name the project does not have — in `init`, a task, a filter, a call of the model | Add the root on the user's word: `npx -y conport@^0.17.0 root add <root>` in the repository of that root. |
| `root_required` | Several roots: a code portion, a check or a call of a code tool without its root | Pass `root`; from the CLI, update it: `npx -y conport@^0.17.0` passes `root` of `.conport.json`. |
| `code_address_needs_root` | Several roots: an address `code:<label>` | Address the source as `code:<root>:<label>`, by the full addresses the message names. |
| `root_repo_mismatch` | The fingerprint of the repository is not the one of the root of the call, or the repository is bound to another root | Set `root` in `.conport.json` to the root of this repository the message names; a repository bound to no root is a new root (`npx -y conport@^0.17.0 root add <root>`). |
| `root_adopt_required` | The first root of a project with code, added without `adopt` | Show the user the labels and anchors it would name, and on their word repeat with `--adopt` (`adopt: true`). |
| `root_in_use` | Removing one of several roots that code sources, tasks or anchors of document portions name | Withdraw the listed portions and clear the root of the listed tasks (`root: "none"`), then remove the root. |
| `root_exists` | Adding or renaming into a name the project has | Take another name. |
| `invalid_root_name` | The name is not a root name, or it is `none` | Name the root with lowercase Latin letters, digits and hyphens, starting with a letter or a digit, up to 32 characters, not `none`. |
| `invalid_fingerprint` | `add_project_root` with a `fingerprint` empty or longer than 64 characters | Send the smallest root commit of the repository (`git rev-list --max-parents=0 HEAD`), or no `fingerprint`. |
| `root_on_epic` | A root on an epic, or a task with a root turned into an epic without `root: "none"` | Set the root on the epic's child tasks. |
| `root_path_unknown` | `npx -y conport@^0.17.0 root path`: no path in `roots` and no folder found beside the main working copy | Write the path of the root into `roots` of `.conport.local.json`. |

The `**Root:**` line of a task section of a plan, and what `plan import`
refuses about it: `references/superpowers-overlay.md`, step *Plan*.

Read [The flow](./superpowers-overlay.md#the-flow) for the plan and the release in each root.

## Repositories and roots

A product of several repositories is one project with a **root** for each
repository: one backlog, one roadmap, one model, and the code part of the model
kept apart for each repository (see the project-settings page: `root` in
`.conport.json`, `roots` in `.conport.local.json`). A project has no root,
one root or several; with none or one, everything on this page holds as it is
written, and older clients work unchanged.

- **A root is named explicitly** —
  `npx -y conport@^0.17.0 root add <name>` in the repository of the root, or
  `add_project_root`: lower-case letters, digits and `-`, up to 32
  characters, not `none`. A root is shown as `<handle>:<root>`. It keeps the
  fingerprint of its repository, the hash of its root commit: every worktree
  and clone of the repository gives the same one, and a call from another
  repository under the name of the root is refused `root_repo_mismatch`
  (`--no-fingerprint` adds a root without it). A wrong binding is fixed with
  `npx -y conport@^0.18.0 root rebind <name>` in the repository of the root
  (`rebind_project_root`; `--clear` unbinds it, and the next call from a full
  clone binds its repository). A root is the whole repository:
  the folders of a monorepo are units of one root.
- **The first root names what exists.** Added to a project that has `code`
  portions, it takes over every code source, every anchor check and every
  `path` and `symbol` anchor of the project, and the command runs only with
  `--adopt` — without it the refusal `root_adopt_required` names the labels
  and the number of anchors. The second and later roots come empty.
- **The address of a code source** is `code:<label>` with no root or one; in a
  project of several roots it is `code:<root>:<label>` — `code:<root>:root` the
  root unit of the repository, `code:<root>:<unit>.<part>` a part — and
  `code:<label>` is refused `code_address_needs_root`, its action naming the
  full addresses. The same label lives in two roots side by side.
  `code:<root>:<label>` is taken with one root too.
- **Anchors.** A `path` or `symbol` anchor carries its root: an anchor of a
  `code:` portion takes the root of its source (`anchor_root_foreign` when
  it names another); in a project of several roots a `path` or `symbol`
  anchor of a document portion names it in `root`, or the portion is refused
  `anchor_root_missing`. `command`, `route` and `table` anchors have no
  root. The names of entities stay shared by the project: two roots that name
  one entity speak of one thing, and its anchors come from both.
- **Checks by root.** `arch check` in a root checks the `path` and `symbol`
  anchors of that root only, and its git facts replace the facts of that root
  alone. Every debt and every reader of the latest check — the stage of an
  entity, its activity, `anchor_missing`, `removed_but_present`,
  `code_portion_stale`, `area_uncovered` — takes the latest check of the
  root of the anchor or the entity; an entity anchored in two roots joins the
  facts of both. `check_stale` is owed per root: a root that never sent a
  check owes it, code or not, with the subject `<handle>:<root>`. The action of
  a debt of a root names the root: run `arch check` in the root `<name>`
  (`npx -y conport@^0.17.0 root path <name>`) on `main` or `master`. Each
  debt carries `root`, the name or null. `arch_status` carries `git_passes`,
  the `git_pass` of each root with its `root`; `git_pass` stays the latest of
  them.
- **Older clients.** In a project of several roots a code portion or a check
  without a root is refused `root_required`: the CLI and the plugin that send
  the root come out before a project gets its second root.
- **Managing roots** — `project_roots`, `add_project_root`,
  `rename_project_root`, `rebind_project_root` and `remove_project_root` (see
  the tool-reference page), or
  `npx -y conport@^0.17.0 root list | add | rename | remove | path` and
  `npx -y conport@^0.18.0 root rebind`.
  A rename changes the addresses `code:<root>:…`; the `.conport.json` of the
  repository is edited by a person. Removing the only root returns the project
  to no roots. Removing one of several is refused `root_in_use` while code
  sources, tasks or anchors of document portions name it.

Use [Debts of the model in init](./model-debts.md#debts-of-the-model-in-init) for a debt that names a root.
