# Code portions and anchor checks

Before writing a code source, choose its repository in [Roots](./roots.md#roots). For an existing portion read [How to submit a portion](./project-model.md#how-to-submit-a-portion).

### A code portion for one unit

```json
{
  "source": "code:billing",
  "entities": [
    {"name": "Billing service", "type": "unit", "action": "introduced",
     "note": "Released on its own", "technologies": ["Python", "FastAPI"],
     "anchors": [{"kind": "path", "value": "services/billing"}]},
    {"name": "Invoice API", "type": "interface", "action": "introduced",
     "note": "The invoice routes",
     "anchors": [{"kind": "route", "value": "/invoices"}]},
    {"name": "Invoice builder", "type": "component", "action": "introduced",
     "note": "Builds an invoice from the usage of a month",
     "anchors": [{"kind": "path", "value": "services/billing/invoices"}]},
    {"name": "Billing database", "type": "store", "action": "introduced",
     "note": "Postgres of the service",
     "anchors": [{"kind": "path", "value": "services/billing/migrations"}]},
    {"name": "Invoices", "type": "data", "action": "introduced",
     "note": "One row per invoice",
     "anchors": [{"kind": "table", "value": "invoices"}]},
    {"name": "Payment provider key", "type": "setting", "action": "introduced",
     "note": "Secret; its value is not written",
     "properties": [{"name": "carrier", "value": "environment variable PAYMENT_API_KEY"}],
     "anchors": [{"kind": "symbol", "value": "PAYMENT_API_KEY"}]},
    {"name": "Payment provider", "type": "external_system", "action": "introduced",
     "note": "Charges the cards",
     "anchors": [{"kind": "path", "value": "services/billing/payments"}]}
  ],
  "relations": [
    {"type": "contains", "source": "Billing service", "target": "Invoice API", "action": "introduced"},
    {"type": "contains", "source": "Billing service", "target": "Invoice builder", "action": "introduced"},
    {"type": "contains", "source": "Billing service", "target": "Billing database", "action": "introduced"},
    {"type": "contains", "source": "Billing service", "target": "Payment provider key", "action": "introduced"},
    {"type": "contains", "source": "Billing database", "target": "Invoices", "action": "introduced"},
    {"type": "calls", "source": "Invoice API", "target": "Invoice builder", "action": "introduced"},
    {"type": "writes", "source": "Invoice builder", "target": "Invoices", "action": "introduced"},
    {"type": "calls", "source": "Invoice builder", "target": "Payment provider", "action": "introduced"},
    {"type": "reads", "source": "Invoice builder", "target": "Payment provider key", "action": "introduced"}
  ],
  "scenarios": [
    {"name": "Invoice status", "kind": "states", "subject": "Invoices",
     "anchor": {"kind": "symbol", "value": "InvoiceStatus"},
     "description": "The statuses of an invoice as the code names them",
     "states": [
       {"name": "DRAFT", "initial": true},
       {"name": "ISSUED"},
       {"name": "PAID", "final": true},
       {"name": "VOID", "final": true}
     ],
     "transitions": [
       {"from": "DRAFT", "to": "ISSUED", "text": "issued at the end of the month", "performer": "Invoice builder"},
       {"from": "ISSUED", "to": "PAID", "text": "the charge went through", "performer": "Payment provider"},
       {"from": "ISSUED", "to": "VOID", "text": "cancelled before payment"},
       {"from": "DRAFT", "to": "VOID", "text": "cancelled as a draft"}
     ]}
  ]
}
```

A scenario of a `code:` portion is grounded in an anchor of the kind `path` or
`symbol`, never a block. Save it as a file and run
`npx -y conport@^0.17.0 arch submit <file.json>`, then
`npx -y conport@^0.17.0 arch check`. In a project with roots write the source
as `code:<root>:billing`, or keep `code:billing` and let
`npx -y conport@^0.17.0 arch submit` put `root` of `.conport.json` into it
(*Roots*).

**One unit a portion.** A `code:<label>` portion but a part portion, `code:root` too, introduces
exactly one entity of the type `unit`, or it is refused `code_portion_unit`;
the unit of `code:root` is the repository, anchored at the `path` `.` (of
`code:<root>:root`, the repository of that root). A unit
too large for one portion is split into part portions `code:<unit>.<part>`:
submit `code:<unit>` with its unit first, then each part portion, which
introduces no unit and takes the unit of `code:<unit>`; a nested part
`code:<unit>.<part>.<sub>` takes that of its nearest ancestor that is no part
itself. A label is a part portion only while `code:<unit>` exists:
`code:apps-web.v2` without a portion `code:apps-web` introduces its own unit.
When `code:<unit>` does not introduce exactly one unit, the part portion is
refused with the action: Submit the portion code:<unit> with exactly one entity of the type unit first.

**The server infers the owners of the parts.** For each component,
interface, data or setting a `code:` portion introduces, the server writes
the relation `contains` from its owner as a claim of the same portion, with
`"inferred": true` and `by`: the owner is the deepest entity of the portion, its
unit aside, whose `path` anchor strictly contains every `path` anchor of the
part and that may contain it (`by: "path"`; two at the same depth leave the
choice to a shallower one), else — no such entity, or a part without a `path`
anchor — the unit of the portion (`by: "unit"`). The answer of `arch_submit` lists them in
`inferred_owners` (`[{part, owner, by}]`, empty for a document portion), and
`arch_source` gives them back among the relations. A relation sent with `inferred: true` is dropped on submission and inferred anew, so a portion read
with `arch_source` and submitted back is accepted as it is. An owner a source
claims — a document, or a `contains` the portion itself claims — ranks above the inferred one, which then folds `removed` and comes back when
that owner is withdrawn; a part whose ownership a document decides gets no
inferred owner. An inferred owner the check would refuse is left out, never
refused: the part then owes `part_without_owner`.

For the root of an anchor read [Roots](./roots.md#roots). For limits on behaviour read [Scenarios](./scenarios.md#scenarios).

### The anchor check

`npx -y conport@^0.17.0 arch check` in the repository root reads the anchors
of the model — of its entities and of the scenarios of `code:` portions —
checks `path` anchors on the file system and `symbol` anchors through the
`codegraph` index when the repository has one (without it they are left
unchecked, as are the other kinds), and sends the outcome with the commit it
checked. Run it by hand **on the main branch after an epic is merged into
it** and **after submitting a `code` portion**. In a project with roots it
sends its root and the fingerprint of the repository, and checks the anchors of
its own root only: run it in the repository of each root (*Roots*).

The check decides what an entity looks like: **planned** — no anchors;
**declared** — anchors, none of them found by the latest check, or no check
yet; **built** — the latest check found a `path` or `symbol` anchor.

**The facts of git.** On the branch `main` or `master` the same command also
reads the history of git and the `codegraph` index, and sends the facts of the
model with the outcome: for each entity with a `path` or `symbol` anchor the
date of its last commit, its commits of the last 90 days and its recent files;
the files added, deleted and renamed under the anchors since the oldest `code`
portion was submitted; the hot directories of each unit. Its output gains the
line `git: N commits read, N entities with activity, N changes, N areas`.

- On another branch or a detached `HEAD` it sends no facts and prints
  `git facts are taken on main or master only`: the facts come from the main
  branch alone, so parallel work does not make the debts jump.
- A repository with neither `main` nor `master` prints
  `git facts need a main or master branch`.
- A shallow clone prints
  `shallow clone: run git fetch --unshallow and run arch check again` — do
  exactly that.
- A change is dated by the commit that brought it onto the first-parent line
  of the main branch, a merge by the date of the merge. Merge a branch with
  `git merge --no-ff`: a fast-forward lays the branch's own commits on that
  line with their earlier dates, and a portion submitted between them owes
  nothing.

**What leaves the machine.** No code, no commit message and no author. Besides
the outcome of the anchors and the commit: the name of the branch; the dates
of commits; the paths of files and directories under the anchors of the model
(`recent_files`, `changes`, `symbol_files`); the paths of the hot directories
and of the units; the patterns of `arch.ignore`; the numbers of commits and of
index nodes. `npx -y conport@^0.17.0 arch check --no-git`, or the key
`arch.git: false` in `.conport.json`, sends none of the facts: the server then
knows no facts will come and owes nothing by them.

**The keys of `.conport.json`** the check reads:

| Key | What it does |
|---|---|
| `plugins.codegraph` | `true` — the data of the `codegraph` index is used; `false` — it is not, the `symbol` anchors stay unchecked and leave the facts, and the output names how many; absent — used when the repository has an index |
| `arch.ignore` | Paths the facts leave out, beside the built-in noise (dependencies, builds, tests, lock files): a pattern, or `{"path": "<pattern>", "reason": "<why>"}` — the reason stays in the file for people. `*` within one segment, `**` any number of segments, `?` one character, a trailing `/` a directory; paths from the root of the check (the repository root, or `--root` when it is given) |
| `arch.git` | `false` — no facts of git are sent, from any branch |

**What the facts owe.** The server interprets the facts the CLI collects.
Only the model lead may start a repair from these diagnostics. First
[reserve the debt](model-debts.md#reserving-a-repair), including before
reading paths. Use the leased write and recheck status after it.

- `code_portion_stale` — under an anchor of an entity of a `code:` portion a
  file was added, deleted or renamed after the portion was submitted; `detail`
  names the paths. Read them, bring the portion in line with the code and
  submit it again, even if the model stays the same.
- `area_uncovered` — a hot directory of a unit that no active entity is
  anchored at or above, or inside within the same unit (an anchor in a unit
  nested in the directory does not count, and the `path` anchor of a `unit`
  entity on the root of its unit covers nothing); at most 12 such debts.
  Describe the directory in the portion of its unit with an anchor `path`, or
  add it to `arch.ignore` with its reason. No pattern of `arch.ignore` reaches
  the root of the repository: the debt of the root `.` asks only for an anchor
  `path` on a directory or file of the root unit, outside every nested unit.
- `check_stale` also comes when the model has `code` portions and no check
  from the main branch has sent its facts yet, and when the latest check with
  facts is older than 7 days and a portion was submitted or a task closed
  after it.
- A check that sends its git block without facts — a refusal (`--no-git`,
  `arch.git: false`, no main branch) or a shallow clone — replaces the
  earlier facts and clears their debts: `code_portion_stale` and
  `area_uncovered` go until a check sends the facts again; a check off the
  main branch sends no block and changes nothing. A refusal counts as a
  check with facts for `check_stale` — the refusal is the user's word. A check from a
  shallow clone owes `check_stale` at once, whatever its age, with its own
  action: run `git fetch --unshallow`, then the check on main or master.

`arch_status` carries `git_pass`: `checked_at`, `commit`, `branch`, `head_at`,
`history_truncated`, `shallow`, `codegraph` and `disabled` of the latest check
with facts, or null when there is none, and `git_passes`: the latest check
with facts of each root, `root` and the fields of `git_pass` (`root` null in a
project without roots); `git_pass` stays the latest of them all.

For checks across repositories read [Roots](./roots.md#roots). For a debt returned by a check read [Debts of the model in init](./model-debts.md#debts-of-the-model-in-init).

## Checks against the code

**Against the code**, `npx -y conport@^0.17.0 arch check` in the repository root reads the
anchors of the model (in a project of several roots, those of its root: see
*Roots*) — of its entities and of the scenarios of `code:`
portions — checks `path` anchors on the file system and `symbol`
anchors through the `codegraph` index when there is one, leaves the other kinds
unchecked, and sends the outcome with the commit it checked; on the branch
`main` or `master` it sends the facts of git with it (below). Run it by hand
on the main branch after an epic is merged into it and after submitting a
`code` portion.

**The facts of git.** On `main` or `master` the check also reads the history
of git and the `codegraph` index, and sends the facts of the model with the
outcome: for each entity with a `path` or `symbol` anchor the date of its last
commit, its commits of the last 90 days and up to ten recent files; the files
added, deleted and renamed under the anchors since the oldest `code` portion
was submitted; the hot directories of each unit. Its output gains the line
`git: N commits read, N entities with activity, N changes, N areas`. The CLI
only collects the facts; the server judges them by fixed rules, with no model,
into the debts `code_portion_stale`, `area_uncovered` and `check_stale` (see
*Debts*).

- On another branch or a detached `HEAD` the check sends no facts and prints
  `git facts are taken on main or master only`: the facts come from the main
  branch alone, so parallel work does not make the debts jump. A repository
  with neither `main` nor `master` prints
  `git facts need a main or master branch`; a shallow clone prints
  `shallow clone: run git fetch --unshallow and run arch check again`.
- A change is dated by the commit that brought it onto the first-parent line
  of the main branch, a merge by the date of the merge. Merge a branch with
  `git merge --no-ff`: a fast-forward lays the branch's own commits on that
  line with their earlier dates, and a portion submitted between them owes
  nothing.
- Dependencies, builds, tests and lock files are noise: the facts leave them
  out, and `arch.ignore` adds paths to them.
- The history is read up to its last 100 000 commits and for 60 s at most;
  past either the output says `history truncated (over 100000 commits)` or
  `history truncated (over 60 s)`, and the facts carry `history_truncated`.

**What leaves the machine.** No code, no commit message and no author. Besides
the outcome of the anchors and the commit: the name of the branch; the dates
of commits; the paths of files and directories under the anchors of the model
(`recent_files`, `changes`, `symbol_files`); the paths of the hot directories
and of the units; the patterns of `arch.ignore`; the numbers of commits and of
index nodes. `npx -y conport@^0.17.0 arch check --no-git`, or the key
`arch.git: false` in `.conport.json`, sends none of the facts: the server then
knows no facts will come and owes nothing by them.

The keys of `.conport.json` the check reads:

| Key | What it does |
|---|---|
| `plugins.codegraph` | `true` or absent — the data of the `codegraph` index is used when the repository has an index; `false` — it is not, the `symbol` anchors stay unchecked and leave the facts, and the output names how many |
| `arch.ignore` | Paths the facts leave out, beside the built-in noise: a pattern, or `{"path": "<pattern>", "reason": "<why>"}` — the reason stays in the file for people. `*` within one segment, `**` any number of segments, `?` one character, a trailing `/` a directory; paths from the root of the check (the repository root, or `--root` when it is given) |
| `arch.git` | `false` — no facts of git are sent, from any branch |

`arch_status` carries `git_pass`: `checked_at`, `commit`, `branch`,
`head_at`, `history_truncated`, `shallow`, `codegraph` and `disabled` of the
latest check that sent a block of git facts — the facts from the main branch,
a shallow clone, or a refusal (`--no-git`, `arch.git: false`, no main branch)
— or null when there is none.

**Proposing the skeleton.** `npx -y conport@^0.17.0 arch suggest` reads the
history of `HEAD` on any branch and proposes the units of the code with the
labels of their sources (`cli/conport` → `code:cli-conport`, the files outside
every unit → `code:root`), the parts of each unit — its hot directories over
the whole history, and with a `codegraph` index also the large ones — and,
with that index, the imports between the parts of one unit, with their count.
With a project and its server it marks the candidates the model already covers
`covered`. It needs no model and submits nothing: the list is a proposal,
checked against the code like any other. `--json` gives the same to an agent.
A shallow clone is refused with
`shallow clone: run git fetch --unshallow and run arch suggest again`.

For a check in a specific repository read [Roots](./roots.md#roots) and [Debts](./model-debts.md#debts).
