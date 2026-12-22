---
name: superpowers-conport
description: "Use when superpowers brainstorming/writing-plans produced a design.md + plan.md and the work needs to land in ConPort as a spec doc + epic + tasks. Use when such a plan has been executed and the final whole-branch review is clean, and the work is about to be declared finished — finish mode audits the plan's epic and prints a release-readiness verdict. Idempotent via inline HTML-comment anchors written back into the source files."
metadata:
  version: 28.4.0
---

# superpowers-conport — Bridge

Imports superpowers brainstorming + writing-plans output into ConPort. Manual trigger; idempotent via inline HTML-comment anchors.

## When to use

User finished `superpowers:brainstorming` and `superpowers:writing-plans`, has `docs/superpowers/specs/<date>-<topic>-design.md` and (usually) `docs/superpowers/plans/<date>-<topic>.md`, and wants the work to live in ConPort as a spec doc + epic + tasks.

Also: the user re-ran the bridge after editing the source files and expects the corresponding ConPort entities to be updated, not duplicated.

Also: every task of the plan is done, the final whole-branch review has come back clean and
its fixes are merged, and the agent is about to declare the work finished — call the bridge
in `finish` mode for the release verdict before handing over to
`superpowers:finishing-a-development-branch`.

## Modes

| Invocation | Mode | What it does |
|---|---|---|
| default mode | `import` | With the overlay, print the CLI command. Otherwise import a confirmed pair or an explicitly requested spec alone. |
| argument `finish` | `finish` | read-only audit of the plan's epic; prints a release verdict, writes nothing |

`finish` is the plan's terminal step (see step 4.5) — the last thing done on the plan, run
by the controller itself. In SDD's own order it belongs **after** the final whole-branch
review is clean and its fixes are merged, and **before**
`superpowers:finishing-a-development-branch`: that is, inside SDD's Finish step, ahead of
the workspace deletion that step performs.

SDD's task loop, however, reaches the terminal block earlier than that — the block is an
ordinary plan task, so a todo is created for it at setup and the loop offers it while
"more tasks remain" is still true; the branch to the final review is taken only once no
task is left. The block therefore carries its own ordering gate in its body: reached
early, it is left open and the controller goes on to the final whole-branch review first.
The gate has to live in the body because that body is all the controller sees — `task-brief`
hands it the block and nothing else, and this table is not read at that moment.

## Overlay mode

Before any call or edit, check `plugins.superpowers` in the project settings
using the Overlay mode reference. Do this for both modes. Only `true` enables
the overlay. Neither mode calls `init` or creates a project. Use the existing
session context for any ConPort reads or writes.

- **Import with the overlay on.** Stop before step 1 and print only the CLI
  command with the original project and team. Use the command in the Overlay
  mode reference, preserving `-p` and any `--team-id`. Leave unknown values
  as placeholders. No ConPort call, file edit or anchor. On retry print the
  same command.
- **Import with the overlay off.** Check the inputs before step 1. Require a
  verified pair unless the person explicitly asks for the design alone.
  Keep the full plan in git.
- **Finish.** The switch affects the default input and the command in the
  verdict. Choose the audit route by file as described in **Mode: finish**.

## References

Read the installed reference for the topic. Without that file, open its published copy.
Read it before acting. Follow a current refusal first.
If neither copy is available, ask for the missing text before any dependent write.
Defer an audit that needs missing instructions.

| Signal | Action | Installed file | Published copy |
|---|---|---|---|
| Overlay mode | Check the switch first, then choose the import command or audit route | `references/overlay.md` | [Superpowers overlay and bridge routes](https://conport.app/docs/projects/skills/superpowers-conport/references/overlay.md) |
| import | With the overlay off, read before checking the project and importing files | `references/import.md` | [Import a Superpowers design and plan](https://conport.app/docs/projects/skills/superpowers-conport/references/import.md) |
| anchors | Read before detecting, stripping or editing anchors or splitting a plan | `references/anchor-format.md` | [Anchor format](https://conport.app/docs/projects/skills/superpowers-conport/references/anchor-format.md) |
| step 4.5 | After step 4, validate and write both blocks before step 5 | `references/execution-contract.md` | [Execution contract for a plan in git](https://conport.app/docs/projects/skills/superpowers-conport/references/execution-contract.md) |
| finish | Read before auditing either route or printing a verdict | `references/finish.md` | [Check release readiness](https://conport.app/docs/projects/skills/superpowers-conport/references/finish.md) |

## Inputs

- **Import without the overlay.** Before step 1 read both files. Two explicit
  paths `<plan_path>` and `<spec_path>` are the person's pair. With one path,
  require exactly one matching sibling pair `plans/<name>.md` and
  `specs/<name>-design.md` under the same directory. Ignore modification times.
  Check any `**Spec:**` or `**Спека:**` header outside fences against the chosen
  design by path or, for a document reference, its verified anchor in step 2.
  With neither path, a missing or ambiguous pair, a contradictory reference
  or a failed identity check, write nothing and say only
  “Спека этого плана не подтверждена. Повторите импорт с явно указанными файлами плана и его спеки”.
- **Spec alone.** If the person explicitly requests just the design, read
  `<spec_path>` and run steps 1, 2 and 6 only. Never fall back to this mode
  after a failed plan import.
- For `finish` without the overlay take the supplied plan or its unique match
  from the design, asking for the plan path if unclear. A missing design does
  not prevent the read-only audit of a historical plan.
- Overlay on (see `## Overlay mode`): `finish` takes `<plan_path>` as given, and with no path
  given the newest `.superpowers/plans/*.md` by mtime — never a plan derived from
  `docs/superpowers/specs/`; with no path given and no `.superpowers/plans/*.md` on disk, ask
  the user for the plan path. `import` with no path given prints the `<plan>` placeholder in
  its answer.
- On the pulled route (see `## Overlay mode`), with the overlay on or off, `<spec_path>` is
  not used.

## Version numbers in the spec and the plan

A spec and a plan say which units the release of this epic raises ("the release of this epic
raises the CLI and the plugin"); each names no version number of a unit. The release step
picks the number, after the merge into the main branch, by the release rules of the
**conport-roadmap** skill: specs written side by side do not know which of them ships first,
and each would claim the same next number. Before step 2 of `import`, read the input files for a
version a unit is to ship as; when one names it, tell the user in one line which lines do,
and ask for a corrected draft saying "the release of this epic raises <unit>".
Stop without editing either file.

## File import

Follow the **import** and **anchors** references with the overlay off.

1. Verify the configured project against the session context. Stop before any
   call or edit if the context is missing or does not match.
2. Verify the design and any existing anchors, specs and epic links before
   writing. For a plan, run step 4’s Final review and root checks now.
   If the pair is uncertain, stop with the message in **Inputs**.
   Import the verified spec. For an explicit design-only request go straight
   to step 6.
3. Ask whether to import the epic and tasks. On refusal go to step 6.
4. Import the plan as an epic and tasks. Reuse verified identifiers.
   After step 4, complete step 4.5 before step 5. Read the execution contract
   reference and validate both blocks before editing the plan. On failure
   stop and report the offending lines.
5. Confirm the spec → epic link, adding it only if missing. Clear
   `awaiting-plan` only after confirming the tasks, anchors and link.
6. Report the result using the applicable lines of the import report.

## Mode: finish

Read only. Never call `init`, write to ConPort or edit files. Read the
**Overlay mode** and **finish** references before the audit. Choose by file
even if the overlay has changed.

- A sidecar `<plan_path>.conport.json` or a plan under `.superpowers/plans/`
  selects the pulled route. Read the sidecar before any ConPort call.
  If the sidecar is missing, unreadable or lacks `epic_id`, report
  RELEASE BLOCKED with the pull command and stop.
  Never fall back to anchors or prescribe a bridge import for a pulled plan.
- Otherwise use the anchor route. Ignore fenced examples. A missing
  `conport-epic` anchor means RELEASE BLOCKED.

Use only the project check and section matching rules from steps 1 and 4
of **import**. If the project context is missing or mismatched, report
RELEASE BLOCKED and stop before querying ConPort.
Read the plan, epic records and available ledger. Print the verdict and its
single next action. Never run the prescription as part of the audit.

## What this skill does NOT do

- Does not pull `[x]` checkbox state from `plan.md` back into `status=DONE` on ConPort tasks. That's a separate sync direction.
- Does not delete ConPort tasks that disappear from `plan.md`. Tasks orphaned in the file remain in ConPort; the user closes them manually if needed.
- Does not rewrite or normalize markdown content. Pass-through except for anchor strip,
  the execution-contract block and the terminal-task block (step 4.5).
- Does not handle more than one spec/plan pair per invocation. Run it once per pair.
- `finish` does not write anything — it never closes tasks, files follow-ups, or edits
  files. It reports; the agent acts.

## Post-write verification (Claude.ai quirk)

After every `add_document` / `update_document` / `add_task` / `update_task` call, confirm:
- Response `id` is a positive integer.
- `kind` echo on tasks matches what was requested (`'epic'`, `'bug'` or `'task'`).
- For document writes check `tags` and `document_hash`. Follow any
  `model_portion.action`. With `warning.code=expected_hash_missing` the
  write succeeded without protection. Report it, stop and check raw text.
  Suspend writes until the condition reaches the server.

On mismatch stop and surface the discrepancy. On timeout, missing hash
or incomplete document echo, read `get_document` with `raw=true` and
compare the text and any result hash. If already complete do nothing.
With a matching hash prepare only missing work. On a difference or
`document_changed` repeat the source check and rebuild the amendment
from the new copy. Never resend the old payload.
