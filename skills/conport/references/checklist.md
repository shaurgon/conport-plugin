# ConPort session checks

Check each applicable item **before** its action. Follow the action of a
current refusal first.

## CHECKLIST

- [ ] Has `init` been run — with `questions=false` in a subagent or any run with no person at it?
- [ ] `init` returned `questions` → asked the user one at a time before the work, answered each with `answer_question`, and made no call for a question left unanswered?
- [ ] No project (no `ConPort project:` line, no `project_name` in `.conport.json` or `.conport.local.json`, no `CONPORT_PROJECT_NAME`) → stopped and asked for `project_name` in `.conport.json` instead of guessing a name?
- [ ] Settings in the old places → carried out the move document before the user's task?
- [ ] `init` answered `project_not_found` → told the user and waited for their word before `create_project`? Answered `project_name_in_other_team` → showed `candidates` instead of creating a second project?
- [ ] Question about the project → has `search` been done?
- [ ] Starting work on a task → moved to IN_PROGRESS before the first write?
- [ ] New work → task created/updated?
- [ ] Work finished → task = DONE **with `resolution`**?
- [ ] Work that needs a check → `report` before REVIEW, the `review` written by someone other than the executor, DONE only after `approve`?
- [ ] Closing a task → did NOT call `log_progress` separately (it's auto-logged)?
- [ ] Interactive session, work from a later milestone → owner explicitly agreed to it?
- [ ] Prepare work from a milestone after a release point on a separate branch. Merge it into the main branch only after the version bump of the release before it. If that release has no versioned units, closing its milestone at the release step before pushing the main branch counts as the bump.
  Verified the separate branch and every earlier release point in each root before handoff and merge, independently of consent?
- [ ] Closing a milestone → `update_milestone` with `resolution`? Manual only on explicit user request or at the release step. Automatic only for an ordinary milestone with a fresh `roadmap.current.close_action` and `as_model_lead=true`.
- [ ] Release milestone → With versioned units, bump first and close after the release. Without versioned units, close at the release step before pushing main. Record in `resolution` what shipped and that no units were versioned. Closure proves neither push nor deployment.
- [ ] Decision made → `sync_decision`?
- [ ] Important information → document created?
- [ ] A spec got its plan imported → its portion reviewed (`conport:model-reviewer`) and submitted with `arch_submit` and its `review`? An epic merged into the main branch (with `--no-ff`) or a `code` portion submitted → `npx -y conport@^0.17.0 arch check` run on the main branch?
- [ ] Debt repair → model role verified and [lease](model-debts.md#reserving-a-repair) renewed around every review?
- [ ] A project of several roots → `root` of `.conport.json` passed to `init`, code sources addressed `code:<root>:<label>`, `arch check` run in the repository of every root?
- [ ] After every write → response echo verified (tags / description / priority match intent)?
- [ ] Cross-references in write payload → all in canonical `<type>-<number>` form (no `#N`, no `decision #N`)?
- [ ] A problem of the service itself → showed the user the title and body and posted only after they agreed (a run with no person: the report in its summary, nothing posted), searched the open `[agent-report]` issues first, no project content, and told the user the URL — or gave the search and form links and said the report is not sent until they submit it?
- [ ] Deep topic (recipes / gaps / block model / tool params) → read the instructions before acting? Read the installed reference for the topic. Without that file, open its published copy.

---

If neither copy is available, request the text and defer the dependent write.
For a public report read [the reporting procedure](./service-reports.md) before posting.
