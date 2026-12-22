# Superpowers overlay

Step 1 is *Determine the project name* in the conport skill.
Check the switch there at session start. When it is on, read the whole
[ConPort Superpowers overlay](superpowers-overlay.md#the-flow) before
designing, planning, executing a plan or dispatching a subagent.

**Superpowers overlay.** In a project that works with the Superpowers skills
(brainstorming, writing-plans, subagent-driven development), the overlay keeps
the spec and the plan in ConPort instead of git: the spec is a `spec`
document, the plan a `plan` document, and each task of the epic is tied to its
section of the plan. Files on disk are drafts and caches only. Off unless the
project turns it on.

- **The switch** is `plugins.superpowers` in the project's settings files of
  step 1: `.conport.json` at the root of the current worktree, with
  `.conport.local.json` over it (at the root of the current worktree, else of
  the main worktree). `true` means on; `false`, a missing key or a file that
  cannot be read means off. Say nothing of `false`; a missing key is never
  passed over in silence — step 1 names the step that connects Superpowers
  (install it, or turn the overlay on). The switch is a rule of the
  project for the whole team; the personal file can turn it off for one user.
  The old switch, `.superpowers/config.json` holding
  `{ "conport": { "superpowers": true } }`, is no longer read; it is one of the
  old places of step 1.
- **Turning it on takes two writes, each only with the user's consent:** set
  `"plugins": { "superpowers": true }` in `.conport.json` at the root of the
  project, and add one line to the project's instructions (`CLAUDE.md` or
  `AGENTS.md`):
  `Specs and plans of this project live in ConPort — follow the ConPort Superpowers overlay`.
  The line is needed because Superpowers ranks the user's instructions above
  its own skills, and text injected by a plugin hook is not one of them.
  Turning it off: set `plugins.superpowers` to `false` — in `.conport.json` for
  the team, in `.conport.local.json` for one user; the `plan` documents stay in
  ConPort.
- **The rules** are `references/superpowers-overlay.md` of this skill — the
  only text of them. The plugin's session-start hook (in Claude Code, and in
  Codex once it is trusted) says the overlay is on,
  names the switch it found and gives the full path of that file; it does not
  carry the rules (Claude Code shows the agent only the first 2 KB of a hook's
  context). Read the file before any spec or plan work. An agent without that hook
  checks the switch at the start of the session and, when it is on, reads that
  file before any spec or plan work.
- **SDD's subagents** in ordinary Claude Code dispatch are
  `conport:sdd-implementer`, `conport:sdd-task-reviewer`,
  `conport:sdd-fixer` if the implementer session was lost,
  `conport:sdd-gap-hunter`, and `conport:sdd-final-reviewer` for the final
  review of the whole branch. They run on the session's model and start no
  subagents of their own.
- **Visibility.** When the overlay is on, print one line at the start of the
  session: `[CONPORT] Superpowers overlay: on`.
- **On `create_project`.** When Superpowers skills are available in the
  session, offer the overlay once the project exists; on the user's yes, make
  the two writes above.

For ordinary and Orca assignments, see
[Dispatch from the journal](dispatch.md#dispatch-from-the-journal).
