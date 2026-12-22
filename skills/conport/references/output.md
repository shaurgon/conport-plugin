# Reporting results

Use the response fields for the current project. Follow the session steps in
the conport skill in order. The numbered items here give the output details
for steps 3–4 and 7–8.

### After init — MANDATORY:

3. **Report backlog:** `N tasks in TODO, M in progress, K in review. Top 5:` — use `backlog.top` from the response; `K` is `backlog.total_review`, and `, K in review` is dropped when it is zero. Line format: `Pk · #id title (n subtasks)`, skipping `(n subtasks)` when zero. `Pk` is `effective_priority`. Skip the whole block if `backlog.total_todo == 0`, `backlog.total_in_progress == 0` and `backlog.total_review == 0`. Tasks waiting in REVIEW need a reviewer, not more work: when the response carries `review_tasks` (`id`, `title`, `priority`; present only when some task waits), print them as `In review: #id title, …` and follow the instruction that comes with them — have them reviewed before taking new work.

   **In a shared team** print `backlog.mine` (your person's open tasks) before `backlog.top` and take work from it first; take only your own or a free task. `in_progress_by_others` is printed for information only, naming each assignee — never touch those tasks. A person reads a name as the email, else the handle. The rules of a team: `references/backlog-discipline.md` *Work of a team*.
4. **Report the roadmap:** when the response carries `roadmap` and/or `epic_tails`, print them in the format given under *OUTPUT FORMAT → Roadmap sections*. Both sections are omitted when the project has nothing to show — then print nothing.

For the team rules, read [Work of a team](./backlog-discipline.md#work-of-a-team).
Handle questions and onboarding in steps 5 and 6 before proceeding.

7. **If `routine_suggestion` is present in the response** — surface it to the user and offer to accept (`set_routine_config(...)`, e.g. with the `suggested_config`) or dismiss permanently (`set_routine_config(enabled=false)`).
8. **If `skill_update_available` is present in the response** — emit ONE short notice at the very start of your first reply (after the `[CONPORT]` line). Format:

   ```
   [SKILL UPDATE] {skill_id} {current} → {latest} ({severity}). Changelog: {changelog_url} · Install: {install_guide}
   ```

   - When `current == "unknown"` — phrase as `cannot determine version, see {install_guide}`.
   - When `severity == "security"` — emit a stronger line (`[SECURITY UPDATE]`) and recommend updating before proceeding.
   - Do NOT re-emit the notice in subsequent turns — once per session.

   **Never decide "is there an update" by hand-comparing version numbers.**
   The conport plugin (this skill + superpowers-conport + plugin.json +
   marketplace) versions independently from `conport-agent`, which is a
   separate privately-distributed unit with its own version line. Numbers from
   different units are NOT comparable. The ONLY correct signal is
   `skill_update_available` above: present → update; absent → you're current.
   If you catch yourself reasoning "my number looks higher than that other
   unit's, so I'm ahead" — stop, that's the exact mistake this signal prevents.

## OUTPUT FORMAT

MCP tools return JSON with a `summary` field. Use it to inform the user.

| After | Format |
|-------|--------|
| `init` | `[CONPORT] {summary}` |
| `search` | `[ConPort: N results found for "query"] ...` |
| `update_task` | `✅ {summary}` |
| `add_task_journal_entry` | `✅ {summary}` (carries the kind, the round and the verdict) |
| Task DONE/CANCELLED | `✅ {summary}` (progress entry was auto-logged from `resolution`) + suggest updating active_context |
| `add_milestone` / `update_milestone` | `✅ {summary}` (carries `milestone-<id>`, title, `[release]`, epics-closed rollup; never the roadmap position) |
| Any write response carrying `epic_progress` | `[EPIC] task-{epic_id}: {open_children} of {total_children} children open` — when `closable` is true, print `[EPIC] task-{epic_id} ready to close — close it with a resolution now` instead, and do it. Print this line only when the summary you already printed doesn't carry the rollup itself: `add_task` / `update_task` summaries end with either `— epic task-N: K of M children open` or, on the closable branch, `— epic task-N ready to close: update_task(...)` — either way the count/prescription is already on screen; `delete_task` and the REST responses need the explicit `[EPIC]` line |

**Roadmap sections.** `init` and `get_agenda` return `roadmap` and `epic_tails`
**only when the project has them** — a missing section means "nothing to show",
print nothing. When present:

```
[ROADMAP] milestone-{current.milestone_id} «{current.title}»{ [release]}{ · ready to close} · {open_milestones_total} milestones open
· task-{task_id} {title} — {open_children}/{total_children} subtasks open
Next: milestone-{next.milestone_id} «{next.title}»
```

One `·` line per entry of `current.epics` (only the **open** epics of the
current milestone are listed — a closed one is already delivered); add
` [release]` only when `current.is_release` is true and ` · ready to close`
only when `current.ready_to_close` is true; drop the `Next:` line entirely when
`next` is `null`.

```
[TAILS] task-{epic_id} {title} — {suggested_action}
```

One line per entry of `epic_tails`, in the order returned (closest to closing
first; `closable=true` means nothing is left but the close itself).
`suggested_action` is prescribed by the server — print it and follow it, don't
substitute your own plan.

MCP create / update tools return a **slim** payload (not the full entity body) to
save agent context — `id`, `tags` (echoed even as `[]`), `summary`, and
context-specific fields (`version`, `status`, `kind`, …). Need the full body? Use
the matching read tool (`get_task`, `get_document`, `list_decisions`, …). The
slim `tags` / `kind` echo is your POST-WRITE verification channel.
(Live docs → `core/post-write-verification`.)

**Decision currency.** Read surfaces (`get_decision`, `list_decisions`,
`search`) annotate each decision with `currency` (`current` / `superseded` /
`deprecated`) and `age_days`; the card of an entity (`arch_entity`) gives its
decisions the same `currency`, `superseded_by` and `superseded_by_patterns`. Before citing a decision as authoritative, check
`currency`: if `superseded`, follow `superseded_by` to the decision that
replaced it — or, for a decision absorbed into a pattern, follow
`superseded_by_patterns` to that pattern: the pattern replaced it, and a
decision absorbed into a pattern is never current. A `superseded` decision with
both `superseded_by` and `superseded_by_patterns` null was absorbed into a
pattern that is no longer linked to it — look the pattern up with `search`. If `deprecated`, treat it as retired (see
`deprecation_reason`) and do not present it as current. A high `age_days` on a
`current` decision is a prompt to verify it still holds, not proof that it's
stale.

Before citing a decision, read its currency and citation_check. Follow the
links in each relevant candidate and read the evidence for the exact claim
you intend to use. Distinguish a replacement from a dated observation in a
still valid decision and from work that implements the decision or changes
something else. Removing a component may carry out the decision. Treat an
open or cancelled epic as evidence of intent. Verify implementation and
release separately. A current decision can contain a historical observation.
Cite that observation with its date. If the date is unknown, say so and
verify the present state separately.

When you see a short check, open get_decision for the reasons and remaining
links. If evidence is missing or the check is incomplete, search for the
specific claim in later decisions, tasks and progress. Check the source
block, the task resolution and release evidence where relevant. An empty
list does not establish that the claim still holds. If you cannot verify it,
qualify it or leave it out. The fields of the check are described under
[get_decision](./tools-session.md#get_decision).

---

Before relying on a write, check the [returned fields](./verification.md).
