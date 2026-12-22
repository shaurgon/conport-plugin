# Periodic backlog cycles

Before starting a cycle, read the complete **conport-routine** skill.
Without the installed skill, open [conport-routine](https://conport.app/docs/projects/skills/conport-routine/start.md).
For agenda fields, selection and rhythm gaps read its `references/routines.md`
or the [published reference](https://conport.app/docs/projects/skills/conport-routine/references/routines.md).
If neither copy of a required instruction is available, request its text
and defer the dependent write. Follow the current refusal's action first.

### Routines (periodic backlog cycles)

| Trigger | Tool |
|---------|------|
| Starting a periodic cycle run | `get_agenda` (single-call briefing), `routine_run_start` |
| "Set up / tune the cycle policy" | `get_routine_config` / `set_routine_config` (cadence, run limits, autonomy 0-2, selection `threshold`\|`tagged`) |
| Mark a task as agent-executable | `update_task` with `routine_eligible=true` (opt-in pool for `selection='tagged'` cycles) |
| Finishing a run | `routine_run_finish` with `outcome` (auto-logs progress — no separate `log_progress`) |
| "Show recent runs" | `list_routine_runs` |
| Calibrating before estimating tasks | `get_estimation_stats` (median ratio, p50/p90 actuals) |
| Picking unblocked work deep in the backlog | `list_tasks` with `ready=true`, `order="priority"`, `offset` |
| Deferring a task to a date | `update_task` with `snooze_until` (empty string clears) |

→ Full runbook: the **conport-routine** skill; live docs `projects/routines`.

For a suggestion in `init`, offer the person the choice to accept the policy
or disable it. See [the configuration rule](https://conport.app/docs/projects/skills/conport-routine/references/routines.md#routine_suggestion-in-init).
