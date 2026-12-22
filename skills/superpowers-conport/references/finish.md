# Check release readiness

Read **Inputs** in the bridge’s `SKILL.md`
([published start page](https://conport.app/docs/projects/skills/superpowers-conport/start.md#inputs)).
Use [Overlay mode](./overlay.md) to choose the route by file and sidecar
and to preserve the project and team in CLI prescriptions. For the project
check and plan split, read steps 1 and 4 of the [import flow](./import.md).
Do not execute import or any action printed in a verdict.

## Mode: finish

Read-only audit. **Makes no writes at all** — not to ConPort, not to files. It reads three
sources — the plan, ConPort and the SDD ledger — and prints one prescription; every change is
made by the agent that received it. From ConPort it reads the epic's children and, to tell
whether a ledger candidate is already handled, the journal of the epic's Final review task,
the milestones and the children of the tails epic of the release.
Rationale: the ledger can disagree with reality, and a silent close by an intermediary is
the worst kind of disagreement.

### Sources

The inputs are the ones named in `## Inputs` — `<plan_path>` and the paired `*-design.md`
it derives from; with the input on the pulled route, the overlay on or off, the pulled plan
file and its sidecar instead (see `## Overlay mode`). Reuse the verified session
context from step 1. On the pulled route check the local sidecar first.
`finish` never initializes a session or creates a project.

**No such project.** When session startup reported `project_not_found` there is no
`project`, so there is no listing, no children and no subject to audit. That is RELEASE
BLOCKED on the same grounds as a missing epic anchor: the audit found nothing, which is
never read as "nothing left to close". It prints the no-epic-anchor report (see
`### Output — no epic anchor`) with the project line in place of the anchor line —

```
  проект <name> в ConPort не найден — план не импортирован
```

— and the same single prescription. Once the project exists, run the bridge
in `import` mode on this plan, then re-run `finish`. With the overlay on
and the input on the anchor route, the bridge's import writes nothing and asks nothing, so
the prescription is the CLI command itself:

```
  Сделай сейчас: npx -y conport@^0.22.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле.
```

On the pulled route the order is fixed: the sidecar is read first, and with no usable
sidecar the no-sidecar report is printed and no project is looked up. With a usable sidecar
the pulled file already came from a project — the one the sidecar names in `project` — so
the import is not the answer. When session startup reported `project_not_found`
or the session's verified handle differs from the sidecar's `project`, the audit would list the epic in the
wrong place. The sidecar's project is compared with the project of the settings — the name
step 1 took from `project_name` of `.conport.json`, `.conport.local.json` or the variable —
never with the variable alone. The report names both in place of the anchor line —

```
  проект в <plan_path>.conport.json: <sidecar project>; проект настроек: <name> (<source>) — <не найден | другой проект>
```

— where `<name>` and `<source>` come from step 1. Use `.conport.local.json`
for `<settings file>` when the name came from it, otherwise `.conport.json`.
Changing `project_name` leaves the current session's context unchanged.
Tell the user to open a new session for the sidecar's project after updating
the setting and repeat `finish` there.

```
  Сделай сейчас: укажи <sidecar project> в project_name файла <settings file>, открой новую сессию для <sidecar project> и в ней повтори finish.
```

1. `<plan_path>` anchors → `epic_id` (`conport-epic`), the per-task ids (`conport-task`),
   and the spec id from the paired `*-design.md` (`conport-spec`). Task anchors are used
   to spot plan tasks that never reached ConPort; the spec id goes into the report header
   of every verdict below, and the header line is omitted when the design file carries no
   `conport-spec` anchor — a missing spec is not on its own grounds to block.
   **No `conport-epic` anchor in the plan — the audit has no subject.** Either the plan was
   never imported or the anchor was edited out; either way there is nothing to audit and no
   grounds for a verdict about the work. That case is RELEASE BLOCKED, and the single
   prescription is to run the bridge in `import` mode on this plan and then re-run `finish`.
   An absent epic is never read as "nothing left to close".
   **Pulled route, the overlay on or off:** the sidecar `<plan_path>.conport.json` replaces the anchors here —
   `epic_id` for `conport-epic`, `spec_doc_id` for `conport-spec` — and the per-task ids are
   the `conport-task` markers of the pulled file above `<!-- conport-pull-tail -->`. No
   sidecar, or one without `epic_id`, is the no-subject case, reported by
   `### Output — no sidecar`. On the anchor route the anchors are read as written above.
2. `mcp__conport__list_tasks({project, parent_task_id: <epic_id>, status: 'ALL',
   include_description: true, include_snoozed: true, limit: 200, offset: 0})`. The MCP
   surface takes the singular parent id only; it returns no descriptions unless
   `include_description` is set, and hides children snoozed into the future unless
   `include_snoozed` is.
   **Read every page.** `limit` defaults to 50 on that surface, so an epic with more
   children than the limit returns a first page and nothing says so at a glance. An audit
   that stopped there would print READY over open tasks it never saw — the exact failure
   the mode exists to prevent. The response carries `total`: while the number of tasks
   received so far is below `total`, call again with `offset` set to that number. The
   verdict is computed over the union of the pages, never over one of them.
   When the ledger yields candidates, ConPort is read once more: the journal of the epic's
   Final review task — the child whose title is `Final review`, compared without regard to
   case, as the import compares the heading — or, without that task, of the task
   each candidate's ledger line names
   (`mcp__conport__list_task_journal({project, task_id, include_body: true})`, called again
   with `offset` set to `next_offset` while the answer has one), then `get_task` on the epic,
   `list_milestones` and the children of the tails epic of the release, listed the same way
   (see *A candidate counts as already handled* below).
3. The SDD ledger, if still on disk:
   `$(git rev-parse --show-toplevel)/.superpowers/sdd/$(basename <plan_path> .md)/progress.md`.
   Its first line reads `# SDD ledger — plan: <path>`; if that path is not `<plan_path>`,
   the ledger belongs to another plan — ignore it and report it as not found. A stray
   ledger at the older flat path `.superpowers/sdd/progress.md` is likewise not yours.
   On the pulled route `<plan_path>` is the pulled file, so the ledger is the one SDD keeps
   for that file (`.superpowers/sdd/doc-<P>/progress.md` for the default path) and its first
   line names the pulled path.

**An open task** = a child of the epic whose status is not `DONE` / `CANCELLED`. `BLOCKED` and
`PARKED` count as open. The word is used in this sense for ConPort tasks only; a ledger
`fix round` line counts *findings* still open in that round, which is a different thing and is
spelled out that way wherever it appears below.

**Plan tasks that never reached ConPort.** Two shapes count, and each blocks the release on
its own: a plan task block (terminal block excluded) carrying no `conport-task` anchor at
all, and an anchor whose id appears on none of the pages of the listing — the epic with no
children at all, next to a plan that still carries task anchors, being the extreme case of
the second. Both mean the import is unfinished, not that the plan is finished: an epic that
is empty because its tasks never arrived is indistinguishable, from ConPort alone, from an
epic that is empty because there was nothing to do. They are listed on the report's
missing-tasks line and the verdict is RELEASE BLOCKED. An epic with zero children prints
READY only when the plan has no task block other than the terminal one. On the pulled route,
"anchor" here reads as the section marker of the pulled file, and the tail below
`<!-- conport-pull-tail -->` holds no plan task.

### Ledger line formats

| Line | Meaning |
|---|---|
| `Task <N>: complete (commits <a>..<b>, review clean)` | plan task done |
| `Task <N>: complete (commits <a>..<b>, <K> parked)` | done, has deferred findings |
| `Task <N>: minor (deferred): <text>` | follow-up candidate |
| `Task <N>: parked — <finding> — ruling: <verdict>` | follow-up candidate |
| `Task <N>: BLOCKED — <reason>` | follow-up candidate |
| `Task <N>: fix round <R>/5 (<X> addressed, <Y> open — <finding one-liners>; commits …)` | if this is the LAST line about that task, its loop never closed: each of the `<Y>` findings still open in that round is a candidate, and the verdict is RELEASE BLOCKED regardless of ConPort state |

A candidate counts as already handled when the journal of the epic's Final review task — or,
for an epic started without a Final review section, of the task the ledger line names —
carries a distinctive fragment of the ledger line (the finding went into a fix round), or
when some child of the tails epic of the release carries it in its title or description (a
finding outside the epic's goal). The tails epic is the epic titled `Tails of release <title
of the release milestone>`, the milestone being the epic's own (`get_task` on the epic gives
`milestone_id`, `list_milestones` its title and every milestone's epics); when there is one,
its children are listed exactly as in step 2, every page read. Without these reads a routed
candidate would read as unhandled on every re-run, and the audit would block for ever.
Matching is approximate and deliberately biased toward a false "not handled": an extra line
in the report is cheaper than a silently lost finding.

**Where a finding goes: a fix round or the tails epic of the release.** A finding is fixed,
not filed. A candidate — every task of the plan is closed by
now — goes into the fix round of the epic's Final review task, reopened when it is closed:
its list is entered in that task's journal and one `conport:sdd-fixer` dispatch takes the
whole list. An epic started without a Final review section has no such task: the finding
goes into a fix round of the task the ledger line names, reopened, and a finding of the final
review or the end gap hunt into a fix round of the task in whose code it is, reopened. A
finding outside the
epic's goal goes to the tails epic of the release instead. The tails epic of the release is
one per release, titled `Tails of release <title of the release milestone>` and looked up by
that title before one is filed; a new one is attached to the milestone right after the
release — not to the release milestone itself, not to a later release milestone with work of
its own, not to the backlog without a date. It is filed with priority 1. Inspect the next
open milestone after the release: if it is a release, find the oldest open tails epic with
the exact title in that milestone, or create it there; otherwise find or create it without a
milestone, file the work, and ask the user which milestone it goes to. A task in the tails
epic is not a child of this epic, so readiness does not wait for it; a reopened task is, so
readiness waits for its round. The audit only reads ConPort and decides neither the round
nor the destination — the agent that routes the finding does.

**What the ledger does not cover.** Findings of the final whole-branch review and of the gap
hunt (Blocker, Should-fix, Note) have no line format in SDD — at that stage the ledger is only
read. They are the list of the Final review task's own round, entered in its journal. An
epic started without a Final review section has no such round: each of them goes into a fix
round of the task in whose code it is, reopened, and one outside the epic's goal goes to the
tails epic of the release. The output therefore always carries a reminder of where they go,
if there were any, routed by the rule above.

### Output — blocked

```
[superpowers-conport finish]
  spec: doc-<N>
  epic: task-<M> — RELEASE BLOCKED
  открыто задач: 3
    task-<a> <title> (TODO)
    task-<b> <title> (BLOCKED)
    task-<c> <title> (IN_PROGRESS) — ведёт <name>
  в плане есть, в ConPort нет: 1
    Task 6: <заголовок блока плана>
  в журнале есть, в раунд правок не взято: 1
    Task 4: parked — <находка> — ruling: <вердикт>
  незакрытый цикл правок: 1
    Task 5: fix round 3/5 — открыто находок: 2 — <находки одной строкой>
  журнал: разобран (12 строк)
  находки финального ревью и поиска пробелов (Blocker, Should-fix, Note) журналом не покрыты — если были, они идут в раунд правок задачи Final review; у эпика без неё — в раунд правок задачи, в коде которой находка (открой её снова); вне цели эпика — в эпик хвостов выпуска

  Сделай сейчас:
    1. прогони superpowers-conport в режиме import на этом плане — он заведёт
       недостающие задачи плана, затем повтори finish
    2. находку выше — в раунд правок задачи Final review эпика task-<M> (закрыта —
       открой её снова): список — в её журнал, один вызов conport:sdd-fixer со всем
       списком; у эпика без задачи Final review — в раунд правок задачи, в коде которой
       находка (открой её снова); находка вне цели эпика — в эпик хвостов выпуска
       `Tails of release <title of the release milestone>`, новый — к вехе сразу после
       выпуска, с priority=1 и только если эта веха сама выпускная: если это постоянный
       список (веха ожидания, бэклог без даты) или её нет, спроси пользователя, в какую
       веху идут хвосты
    3. update_task(task-<a>, IN_PROGRESS) и доделай
    4. task-<c> ведёт <name> — её доделывает он; не бери её и не перехватывай,
       перехват — только по слову пользователя
    5. доделай цикл правок по Task 5
  Релиз запрещён, пока эпик task-<M> не закрыт.
```

**Open children name their assignee.** In a shared team each row of `list_tasks` carries
`assignee`, and the session context gives the caller as `me`. An open child another person leads is
printed with `— ведёт <name>` (the email, else the handle) and answered by its own item:
that person finishes it, and the prescription never tells the agent to take it or pass
`take_over` — only the user's word does. Your own and free children are printed without a
name and answered by `update_task(task-<a>, IN_PROGRESS) и доделай`. In a Private Team no row
carries `assignee` and every open child is answered that way.

The counted lines carry only what was found: a category with a count of zero is omitted
rather than printed as `0`, and the missing-tasks line is the one that reports plan tasks
absent from the epic.

**Every printed reason has its own prescription item, and every item answers one reason.**
Dropping a category drops its item too, and the numbering closes up. Plan tasks absent from
ConPort are answered by the import — that is the same run of the bridge that files the plan's
missing tasks, so the audit names it rather than leaving the agent to invent a way to create
them by hand. Ledger candidates are answered by a fix round — of the Final review task
(or, in an epic started without the section, of the task the finding is in), or the tails
epic of the release for a finding outside the epic's goal (see *Where a finding goes*
above) — open children by finishing them (a child another person leads, by naming who
finishes it), an unclosed fix round by finishing that round.
On the pulled route whatever the switch, and on the anchor route with the overlay on,
the missing-tasks item names the CLI instead of the bridge's import (see
`## Overlay mode`):

```
    1. npx -y conport@^0.22.0 plan import <plan_path> --epic <M> -p <project> [--team-id <team>], затем
       npx -y conport@^0.22.0 plan pull <M> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле
```

**The fix-round item prescribes finishing the round and nothing else.** An item that also
offered "or write a completion line" would let the agent argue the block away instead of
clearing it, which is the deliberation the single-action rule below exists to prevent. There
is one state in which the round really is over and only the ledger lagged behind — the fixes
landed and were reviewed, but the closing line was never written. It is settled by recording
that round's completion in the ledger and re-running `finish`; from the ledger alone the audit
cannot tell that state from an unfinished round, so it prescribes the safe one and this
paragraph, not the report, carries the exception.

**A blocked report is never printed empty.** The zero-omission rule has one state in which it
could strip everything: the last ledger line about some task is a `fix round`, which blocks
regardless of ConPort state, while every candidate has already been filed and closed, the plan
carries no task absent from the epic, and the epic has no open children — all three of the
other categories zero. The block comes from the ledger, so the ledger is the reason: the
unclosed round gets its own counted line and its own item, exactly as shown above. The
invariant is that a RELEASE BLOCKED report always carries at least one reason line and at
least one prescription item; if the audit can name neither, the verdict was not blocked.

### Output — no epic anchor

The plan carries no `conport-epic` anchor, so there is no epic to name and no listing to
count. The report says exactly that and prescribes the import:

```
[superpowers-conport finish]
  spec: doc-<N>
  план: <plan_path> — RELEASE BLOCKED
  анкор conport-epic в плане не найден — план не импортирован
  Сделай сейчас: прогони superpowers-conport в режиме import на этом плане, затем повтори finish.
```

With the overlay on, the prescription line is the CLI command instead of the bridge's import,
which writes nothing then:

```
  Сделай сейчас: npx -y conport@^0.22.0 plan import <plan_path> --spec doc-N --milestone <id> -p <project> [--team-id <team>], затем повтори finish на выгруженном файле.
```

`doc-N` is the spec's document — the plan's paired design file's `conport-spec` anchor when it
has one, otherwise the placeholder — and `<id>` the milestone of the epic the import creates,
as in the `import` answer of `## Overlay mode`.

### Output — no sidecar

Pulled route only, the overlay on or off — a plan on the anchor route never gets this report. The
pulled plan has no usable sidecar, so there is no epic to name and no listing to count, the
pulled-route counterpart of the missing epic anchor. No spec id is known either, so the spec
header line is omitted. The reason line names the case actually found, one of three:

```
[superpowers-conport finish]
  план: <plan_path> — RELEASE BLOCKED
  файл <plan_path>.conport.json <не найден | не читается | без epic_id> — план не выгружен из ConPort
  Сделай сейчас: npx -y conport@^0.22.0 plan pull <target>, затем повтори finish на выгруженном файле.
```

`<target>` is filled from the first source that has it:

1. the file name — a file named `doc-<P>.md` gives `doc-<P>`, which `plan pull` accepts in
   place of an epic;
2. the execution contract in the tail below `<!-- conport-pull-tail -->` — its line
   `Project … · Epic task-<M> · …` gives `<M>`;
3. neither — the placeholder `<epic>`, the epic whose plan is being executed, left for the
   agent to fill.

### Output — ready

```
[superpowers-conport finish]
  spec: doc-<N>
  epic: task-<M> — READY
  все задачи закрыты, в журнале отложенных находок нет
  находки финального ревью и поиска пробелов (Blocker, Should-fix, Note) журналом не покрыты — если были, они идут в раунд правок задачи Final review; у эпика без неё — в раунд правок задачи, в коде которой находка (открой её снова); вне цели эпика — в эпик хвостов выпуска
  Сделай сейчас: update_task(task-<M>, DONE, resolution=...).
```

The reminder about the final review and the gap hunt sits in this template too, and it
matters more here than in the blocked one: READY is the verdict the agent acts on by
releasing, so the last thing it reads before closing the epic has to be that the ledger never
saw those findings. A finding entered then is routed by *Where a finding goes* above: it goes
into a fix round of the Final review task (or, in an epic started without the section, of
the task the finding is in), reopened: that task stays open, so READY no longer holds
until its round is approved and the task is closed; a finding outside the epic's goal goes
to the tails epic of the release and does not hold it.

**The prescription stops at closing the epic; it does not order the workspace deleted.**
Deleting it is SDD's own Finish step, gated on the final whole-branch review being clean —
a condition this audit reads nothing about and cannot certify. Worse, the ledger the audit
parses lives in that workspace: an audit that ordered its removal would be destroying the
evidence the next run needs, and would do it at the one moment the final review's findings
have not yet been entered anywhere. Closing the epic is safe on its own; the deletion waits
for the step that owns it.

The verdict prescribes the single next action. A menu of options gets the agent
deliberating instead of working.

### Degraded mode

No ledger on disk (deleted, executed by another skill, done by hand) → report from ConPort
alone. The verdict is still produced; the ledger only adds findings that never reached
ConPort, so its absence can never turn a blocked verdict into a ready one.

In the blocked report the ledger-status line becomes this one, in place of the line that
would have said how many ledger lines were parsed:

```
  журнал: не найден
```

The ready report has no ledger-status line to replace. Its summary line is what mentions
deferred findings, and with no ledger on disk that half of the sentence is an assurance
about a file nobody read. Replace the whole summary line with one that claims only what was
actually checked:

```
  все задачи закрыты; журнал: не найден — отложенные находки не проверены
```

## Missing instructions

If a required reference is missing locally, open its published copy.
If neither copy is available, ask for the missing text and defer the audit.
A missing rule gives no grounds for READY.
