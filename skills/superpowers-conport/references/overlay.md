# Superpowers overlay and bridge routes

Check **Inputs** in the bridge’s `SKILL.md` ([published start page](https://conport.app/docs/projects/skills/superpowers-conport/start.md#inputs))
for the files each mode accepts. The switch controls import. For an audit,
use the input file to choose the route even if the switch has changed.

## Overlay mode

A project may keep its specs and plans in ConPort instead of in git — the ConPort
Superpowers overlay (see the **Superpowers overlay** block of the **conport** skill). Check
it before anything else, in either mode. The overlay is on when `plugins.superpowers` is
`true` in the project's settings, read as the conport skill says: `.conport.json` at the root
of the current worktree (`git rev-parse --show-toplevel`; outside git, the current directory),
with `.conport.local.json` over it — that one from the root of the current worktree, else from
the root of the main worktree (the parent of `git rev-parse --git-common-dir`). The old switch
in `.superpowers/config.json` is no longer read. Anything else — `false`, no
`plugins.superpowers` in either file, another value, an unreadable `.conport.json` or
`.conport.local.json` — means the overlay is off, silently — and with
the overlay off every
section of this skill applies exactly as written, untouched by this one, with one
exception: `finish` picks its route by the input file whatever the switch says (below). The
switch never picks `finish`'s route; it decides what `import` does and, for `finish`, which
command the prescriptions on the anchor route name and which file is the default input (see
`## Inputs`).

**`import` with the overlay on writes nothing** — no ConPort call, no file edit, no anchor.
The plan goes into ConPort through the CLI, which owns that step, so the bridge answers
with that single action and stops:

```
npx -y conport@^0.23.0 plan import <plan> --spec doc-N --milestone <id> -p <project> [--team-id <team>]
```

`<plan>` is the plan draft the bridge was invoked on (`<plan_path>`); `doc-N` is the
ConPort document of the approved spec, the one `documents upload … --tags awaiting-plan`
returned; `<id>` is the milestone of the epic, chosen with the person by the project's
roadmap rules — the import of the plan creates the epic. Substitute the supplied
path and numbers, leaving a placeholder for each unknown value. Look up or
create nothing here. A spec that already
clarifies an epic is refused by the import with `spec_has_epic`, which names the epic to pass
as `--epic <id>` instead of `--milestone <id>`.

In this and every CLI prescription below, preserve the original project and team.
Use the supplied project before the local settings. For a team-prefixed
address put the project part in `-p` and the team in `--team-id`, preserving
an explicit team flag. Keep unknown values as placeholders. Omit the
optional team argument when no team was specified and never print the square
brackets. Shell-quote each substituted value as one argument, including a path
with spaces or apostrophes. After an interrupted import, keep the draft
and its `<file>.conport.json`. Check the raw plan, tasks and links against
any `partial` record before resuming. For a changed base save both files
separately, pull the plan again and carry over only missing edits. Never
automatically replay the command. Stop before step 1,
including `init`. Only the subsequent CLI run checks the spec, can refuse with
`spec_required` and can return a plan number and write `plan -derived_from-> spec`.

**`finish` picks its route by the input file, with the overlay on or off** — never by the
switch: a plan imported by this bridge before the overlay was turned on stays on disk while
its epic is open, and it has no sidecar to read; a plan pulled through the CLI carries no
anchors, and it keeps its sidecar after the overlay is turned off.

| Input file | Route |
|---|---|
| has a sidecar `<plan_path>.conport.json`, or lies under `.superpowers/plans/` | **pulled route** — the overlay inputs below |
| no sidecar, outside `.superpowers/plans/`, carries a `conport-epic` anchor (outside fenced code) | **anchor route** — `## Mode: finish` exactly as written, anchors and all |
| neither | anchor route — its no-epic-anchor report |

The bridge's `import` is never the answer on the pulled route, whatever the switch: the
pulled plan's epic exists, and the bridge, finding no anchors, would start a second one. It
is never the answer on the anchor route with the overlay on either, because it writes
nothing then. On the anchor route the overlay changes only the prescriptions that would name
it: the missing-tasks item (last bullet below), and the no-epic-anchor report and the
no-project case, which both prescribe `npx -y conport@^0.23.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>]`
directly, then re-run `finish` on the file `plan pull` writes (see `### Sources` and
`### Output — no epic anchor`). On the anchor route with the overlay off, the bridge's
`import` stays the answer, as written in `## Mode: finish`.

**Pulled route.** The input is the file `plan pull` wrote (by default
`.superpowers/plans/doc-<P>.md`, where `doc-<P>` is the plan document). It is the plan body
with a `<!-- conport-task: T -->` marker under each section heading, then a tail that starts
at the line `<!-- conport-pull-tail -->` and holds the execution contract and the terminal
"ConPort finish" task with `<!-- conport-finish -->`. Next to it lies the sidecar
`<plan_path>.conport.json`. The audit differs from the one in `## Mode: finish` in these
inputs only, taken in this order:

- **The sidecar is read first** — it is local, so it is read before any ConPort call. A
  sidecar that is missing, unreadable or carries no `epic_id` leaves the audit with no
  subject: RELEASE BLOCKED with the single action `npx -y conport@^0.23.0 plan pull …`, reported
  by `### Output — no sidecar`, and nothing else is checked. It is never read as "nothing left
  to close".
- **Then the project.** Use the session context as in step 1. If session startup
  reported no such project or the verified handle differs from the sidecar's
  `project`, report RELEASE BLOCKED naming both (see `### Sources`). A sidecar
  whose `project` is a string of digits was written by an earlier CLI: RELEASE BLOCKED with
  the single action `npx -y conport@^0.23.0 plan pull <epic_id> -o <plan_path>`.
- **Epic and spec come from the sidecar.** `epic_id` replaces the `conport-epic` anchor and
  `spec_doc_id` replaces the `conport-spec` anchor of the paired design file; no design file
  is read. A sidecar whose `spec_doc_id` is absent or null omits the spec header line,
  exactly as a design file without the anchor does.
- **Sections are matched by the markers in the pulled file.** The split, the fence masking
  and the terminal-block exclusion are those of step 4, run over the text above
  `<!-- conport-pull-tail -->`; nothing at or below that line is a plan section. A section's
  marker is the `<!-- conport-task: T -->` line under its heading, with only blank lines
  between them. A section with no marker, and a marker whose task is not on the listing,
  are plan tasks that never reached ConPort, as in `### Sources`.
- **Missing tasks are answered by the CLI, not by the bridge's import** — on the pulled
  route always, and on the anchor route when the overlay is on.
  Wherever the audit would prescribe the bridge's import for plan tasks absent from the epic
  `<M>`, it prescribes instead: `npx -y conport@^0.23.0 plan import <plan_path> --epic <M> -p <project> [--team-id <team>]`, then
  `npx -y conport@^0.23.0 plan pull <M> -p <project> [--team-id <team>]`, then re-run `finish` on the pulled file. `--epic` keeps
  the tasks on the epic being audited; without it a plan never imported through the CLI
  would start a new epic. This still requires a verified spec. If the epic
  has none and the sidecar cannot supply one, `spec_required` tells the person
  to link the spec to the epic with `clarifies` and retry.

Everything else — the listing, the ledger, the open-task and candidate rules, the verdicts —
is the audit of `## Mode: finish` unchanged.

## Continue by mode

For import with the overlay off, follow the [file import flow](./import.md).
For either finish route, read the [audit and output rules](./finish.md)
before checking the plan. Use only the project check in
[step 1](./import.md) and the section matching rules in step 4 during the audit.
Do not run the import steps.
