import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { markdown, readSection } from './support/skill-routes.mjs'

const skill = new URL('../../skills/conport/', import.meta.url)
const published = 'https://conport.app/docs/projects/skills/conport/'

// Use the migration routes until the skill index switches to the new pages.
const rules = JSON.parse(readFileSync(new URL('../../../../scripts/skill-checks/rules/workflow.json', import.meta.url), 'utf8'))

function topic(signal, file, heading) {
  const matches = rules.filter(rule => rule.signal === signal && rule.skill === 'conport')
  assert.ok(matches.length, 'Missing workflow signal ' + signal)
  const route = matches[0]
  assert.equal(route.path, 'references/' + file + '.md')
  assert.equal(route.heading, heading)
  const section = readSection(readFileSync(new URL(route.path, skill), 'utf8'), route.heading)
  for (const rule of matches) {
    assert.equal(rule.path, route.path, signal)
    assert.equal(rule.heading, route.heading, signal)
    assert.ok(section.includes(rule.assertion), rule.reader + ' requires ' + rule.assertion)
  }
  return section
}

function inOrder(text, steps) {
  let offset = 0
  for (const step of steps) {
    const next = text.indexOf(step, offset)
    assert.notEqual(next, -1, 'Expected ' + step + ' after offset ' + offset)
    offset = next + step.length
  }
}

test('journal_round_and_dispatch', () => {
  const review = topic('taking a task', 'task-review', 'Execution')
  assert.ok(review.includes("done_needs_approval"))
  assert.ok(review.includes(`  | \`kind\` | Task status | What it is |
  |---|---|---|
  | \`brief\` | TODO, IN_PROGRESS, BLOCKED, REVIEW | The assignment: for the executor, or in REVIEW for the reviewer |
  | \`report\` | IN_PROGRESS, REVIEW | The executor's report — the first round by convention; in REVIEW, the addendum of a moved branch |
  | \`fix\` | IN_PROGRESS, REVIEW | The report on the fixes — the second round and later by convention; in REVIEW, the addendum of fixed Minor findings |
  | \`review\` | REVIEW | The verdict, \`verdict\` required: \`approve\` or \`changes_requested\` |`))
  assert.ok(review.includes(`\`\`\`
brief → IN_PROGRESS → work → report → REVIEW → review
    approve           → DONE with resolution
    changes_requested → IN_PROGRESS (round + 1) → fix → REVIEW → review → …
\`\`\``))
  assert.ok(review.includes(`- **The implementer's addendum in REVIEW.** Work the executor does while the
  task is in REVIEW is written there too: the Minor findings of an \`approve\`
  fixed in the same pass — a \`fix\` entry — or the branch moved onto a fresh
  epic branch before the review — a \`report\` entry. The entry moves nothing:
  the task stays in REVIEW in the same round and waits for a new \`review\`,
  because a review written before the addendum no longer opens DONE
  (\`done_needs_approval\`) or a return (\`return_needs_review\`). Never move the
  task to IN_PROGRESS for it. A reviewer does not write an addendum
  (\`addendum_by_reviewer\`).`))
  assert.ok(review.includes(`- **The reviewer is never the executor.** Whoever did the work writes the
  \`report\` or \`fix\`; someone else reads it and writes the \`review\`. The two
  sign their entries with different names in \`author\` (an agent role or a
  person): a \`review\` signed like a \`report\` or \`fix\` of the same round —
  ignoring case and surrounding spaces — is refused. Without \`author\` an entry
  is signed by its role — \`orchestrator\`, \`implementer\` or \`reviewer\` — so the
  defaults never collide.
- **Rounds are the server's.** Every entry gets the task's current
  \`review_round\`; you never pass it. The round grows by one when the task goes
  back from REVIEW to IN_PROGRESS and when a DONE or CANCELLED task is reopened,
  so a verdict of an earlier round never opens REVIEW or DONE again.`))
  assert.ok(review.includes(`A task in REVIEW closes as DONE only after an \`approve\` of its current round
with no \`report\` or \`fix\` written after it, and there \`resolution\` is required, not just expected (\`done_needs_resolution\`).
The verdict and the reports stay in the journal; the \`resolution\` says what
was delivered.`))
  assert.ok(review.includes('**before the first write on a task**'))
  assert.ok(review.includes('only your own or a free task, `backlog.mine` first'))
  assert.ok(review.includes('a TODO or BLOCKED task is started first'))
  assert.ok(review.includes('A `brief` alone binds nothing.'))
  assert.ok(review.includes('An epic never enters REVIEW and takes no new journal entries'))
  assert.ok(review.includes('**Do NOT call `log_progress` separately for task closes**'))
  assert.ok(review.includes('[Closing tasks](#closing-tasks)'))
  assert.ok(readSection(review, 'Closing tasks').includes('On `status=DONE` or `CANCELLED`'))
  const refusals = topic('done_needs_approval', 'task-review', 'Review refusals')
  const codes = refusals.split('\n').filter(line => line.startsWith('| `')).map(line => line.split('`')[1])
  assert.deepEqual(codes, [
    'review_from_in_progress_only', 'review_on_epic', 'review_needs_report',
    'done_needs_review', 'done_needs_approval', 'done_needs_resolution',
    'return_needs_review', 'review_exit_not_allowed', 'journal_on_epic',
    'journal_task_closed', 'journal_kind_not_allowed', 'reviewer_is_author',
    'addendum_by_reviewer', 'invalid_verdict', 'task_assigned_to_other',
  ])
  assert.ok(refusals.includes('Never write your own approval for your own work'))
  const cycle = topic('move_refused', 'task-review', 'The review cycle')
  assert.ok(cycle.includes('the entry stays and the refusal comes back there'))
  assert.ok(cycle.includes('follow the refusal in\n`move_refused` and keep the entry ID'))
  const dispatch = topic('dispatch', 'dispatch', 'Dispatch from the journal')
  assert.ok(dispatch.includes("move_refused"))
  inOrder(dispatch, [
    'Use Orca only if the lead chose Orca dispatch', '`ROOT=<task root name>`',
    '`BASE=<full SHA at branch point>`', 'A later reviewer\n  brief cannot replace B.',
    'journal get --task N --entry B -p P', 'Continue the implementer for fixes.',
    'orca orchestration worker-start --spec-file -', 'Continue the original implementer',
    'No new launch or `--keep-open`', 'Report `move_refused` with the saved ID.',
    'First review covers `BASE..HEAD`', 'Check only `FIX_BASE..HEAD`',
    'A Minor fix after `approve` stays in REVIEW R.', 'git merge-base --is-ancestor <FROM> <TO>',
    'git rev-list --count <FROM>..<TO>',
  ])
  const notifications = readSection(dispatch, 'Handle Orca notifications in order')
  inOrder(notifications, [
    'Stop at the first outcome.', '1. Check message and action history.',
    'A continuation with a new assignment and ENTRY is separate.',
    '2. For `failed`, unknown outcome, unconfirmed ENTRY or `move_refused`',
    'An inline ENTRY is unconfirmed.', '3. For a fresh `succeeded`',
    'orca orchestration brief --dispatch <id>', 'orca orchestration worker-show --dispatch <id> --json --full',
    'Stop\n   if the author reviews or the reviewer fixes, even under another name.',
    '4. Read the fresh card and full journal including addenda.',
    'IN_PROGRESS R+1 after `changes_requested` in R', '5. Only for a newly confirmed result',
    'Give `wait_assignee`', 'Never write, change status, dispatch or merge\n   automatically',
  ])
})

test('assignee_and_backlog', () => {
  const team = topic('task_assigned_to_other', 'backlog-discipline', 'Work of a team')
  inOrder(team, ['**Take only your own or a free task.**', 'before `backlog.top`',
    'never move it to IN_PROGRESS and never\nwrite its first `report`',
    "only on your person's word about that task", 'is not taken by the lead session'])
  const take = topic('assignee', 'task-review', 'The take')
  assert.ok(take.includes(`| Path | What it is |
|---|---|
| \`update_task(status='IN_PROGRESS')\` from TODO, BLOCKED, DONE or CANCELLED | A take |
| \`update_task(status='IN_PROGRESS')\` repeated on a task in IN_PROGRESS | A take (on your own task it renews the lease) |
| A \`report\` journal entry on a task in TODO or BLOCKED | A take |
| \`add_task\` / \`add_linked_task\` with \`status='IN_PROGRESS'\` and no \`assignee\` | A take by the creator |
| \`add_task\` / \`add_linked_task\` with \`status='IN_PROGRESS'\` and \`assignee=X\` | An assignment of X, not a take |
| The return of a \`review\` with \`changes_requested\` | Not a take and not checked: a move of the review cycle |

| The assignee now | Result of the take |
|---|---|
| None | The caller becomes the assignee |
| The caller | Passes; the assignee does not change |
| Someone else | Refused with \`task_assigned_to_other\`; nothing is written |`))
  const assignment = topic('take_over', 'task-review', 'Assign, take over, release')
  assert.ok(assignment.includes('Any member, or `none` | `take_over=true`, otherwise `task_assigned_to_other`'))
  const summary = topic('BACKLOG DISCIPLINE', 'backlog-discipline', 'BACKLOG DISCIPLINE')
  assert.ok(summary.includes('The full rules are in the sections above on this page.'))
  assert.ok(summary.includes('[Planning](planning.md#planning)'))
  inOrder(summary, ['A finding is fixed, not filed.', 'allow epic <N> in <project>',
    'After the third failed fix round', 'max(3, floor(0.3 × plan tasks))',
    'execute the call in `suggestions[].call`', '`in_progress_by_others` is never touched'])
  const consent = topic('epic growth', 'backlog-discipline', 'A new task in an epic that has a plan')
  assert.ok(consent.includes('One yes is one task'))
  assert.ok(consent.includes('never write that reply or the consent file yourself'))
})

test('epic_cli_entry', () => {
  const epic = topic('Epic in its own branch', 'epic', 'Epic in its own branch')
  const releaseLines = epic.split('\n').filter(line => line.startsWith('- **Release:**'))
  assert.equal(releaseLines.length, 1)
  assert.equal(epic.split('\n\n').slice(1, 3).join('\n\n').split('\n- **Git permissions**')[0], `**Epic in its own branch.** An epic whose tasks are worked in parallel, or
whose tasks take more than one review round, gets an integration branch
\`epic-<id>\` with its own git worktree (a small epic may run its tasks straight
off main), and the agent coordinating the epic (the orchestrator) works in
that worktree, not in the main checkout.

- **On resume** run \`npx -y conport@^0.23.0 epic show N -p P\` for epic N
  (add \`--json\` for structured output). Each child shows its round,
  current verdict and one suggested \`next\`. A verdict counts only in
  its own round until an addendum. Compare assignments by handle. For
  \`wait_assignee\` coordinate with the assignee or owner. A free task,
  your own or one in a personal team follows its status. Check dependencies
  and existing assignments before acting. Each call reads current state
  independently of notifications, worker history, Git and CI.
  For an open Orca task without a new entry, run \`orca orchestration worker-list --run <run> --json --full\`. For each unfinished dispatch read \`orca orchestration brief --dispatch <id>\` and match the preamble \`<P> task-<N> · <ROLE> · brief <B> · round <R>\`. If no match or several, clarify with participants before dispatching again.`)
  const release = epic.slice(epic.indexOf(releaseLines[0]), epic.indexOf('- **Readiness and integration.**'))
  assert.ok(release.includes(`merge the local main into the epic branch, run the checks there,
  leave for the main checkout, merge the epic branch into main with
  \`git merge --no-ff\` (the facts of git of the project model date a change by
  its merge: *The anchor check*), push main.`))
  assert.ok(epic.includes(`  Release, root by root: in each root, \`git merge --no-ff epic-<id>\` into its
  base and its own push, in the order the plan of the epic gives; then
  \`npx -y conport@^0.17.0 arch check\` in each root; then, in each root, the branch
  \`epic-<id>\` deleted, locally and on the server, and its worktree removed.`))
  assert.ok(epic.includes('Record the actual merge commit and results'))
  assert.ok(epic.includes('A snoozed child counts as open.'))
  assert.ok(epic.includes('ONLY from `epic_progress`'))
  const settings = topic('Superpowers overlay', 'overlay-settings', 'Superpowers overlay')
  assert.ok(settings.includes('each only with the user\'s consent'))
  assert.ok(settings.includes('a missing key is never'))
  assert.ok(settings.includes('[CONPORT] Superpowers overlay: on'))
  const overlay = topic('overlay', 'superpowers-overlay', 'ConPort Superpowers overlay')
  assert.equal(overlay.match(/conport@\^\d+\.\d+(?:\.\d+)?/)[0], 'conport@^0.23.0')
  inOrder(readSection(overlay, 'The flow'), [
    'documents upload <draft> --doc-type spec --tags awaiting-plan',
    'plan import <draft> --spec doc-N --milestone <id>', '6. **Execution.**',
    '**Dispatching a subagent.**', '7. **Editing the plan during the work.**',
    '8. **Finish.**', 'the conport skill\'s section "Epic in its own branch"',
  ])
})

test('hierarchy_and_planning', () => {
  const planning = topic('Planning', 'planning', 'Planning')
  assert.ok(planning.includes('the **conport-roadmap** skill first'))
  assert.ok(planning.includes('plan import <draft> --spec doc-N --milestone <id>'))
  const idea = topic('spec_required', 'task-hierarchy', 'From an idea to an epic')
  assert.ok(idea.includes('the anchored plan stays in git. It has no document number'))
  assert.doesNotMatch(idea, /decision-\d+/)
  const hierarchy = topic('parent_not_epic', 'task-hierarchy', 'Task Hierarchy (2 Levels, Schema-Enforced)')
  assert.ok(hierarchy.includes("A finding inside the epic's goal is fixed in its fix round"))
  assert.ok(hierarchy.includes('no milestone. Review gates still apply'))
  const recovery = readSection(hierarchy, 'Recovery: `parent_not_epic` error')
  inOrder(recovery, ['"error": "parent_not_epic"', 'promote_parent', 'attach_to_epic',
    'If `resolved_epic` is `null`, only `promote_parent` is offered'])
  const close = topic('epic_not_ready', 'task-hierarchy', 'Closing an epic')
  const example = JSON.parse(close.split('```json\n')[1].split('\n```')[0])
  const children = example.context.open_children
  assert.equal(children.length, 2)
  assert.ok(children.every(child => Number.isInteger(child.id)))
  assert.ok(example.message.startsWith('Close ' + children.map(() => 'task-<id>').join(', ') + ' first'))
  assert.ok(close.includes('each `<id>` with the corresponding number from `context.open_children`'))
  assert.ok(close.includes('a BLOCKED or REVIEW child blocks'))
  const roadmap = topic('Roadmap discipline', 'roadmap', 'Roadmap discipline')
  inOrder(roadmap, ['**conport-roadmap**', 'an **explicit decision by the',
    'context.open_milestones', 'Never CANCEL a milestone', '## Tools',
    'milestone_on_non_epic', 'epic_has_milestone', 'post-write verification'])
})

test('direct_reference_links', () => {
  const links = [
    ['planning', 'backlog-discipline', 'backlog-discipline', 'BACKLOG DISCIPLINE'],
    ['planning', 'task-hierarchy', 'from-an-idea-to-an-epic', 'From an idea to an epic'],
    ['task-hierarchy', 'task-review', 'the-review-cycle', 'The review cycle'],
    ['task-hierarchy', 'task-review', 'the-assignee', 'The assignee'],
    ['task-review', 'backlog-discipline', 'work-of-a-team', 'Work of a team'],
    ['dispatch', 'epic', 'epic-in-its-own-branch', 'Epic in its own branch'],
    ['dispatch', 'overlay-settings', 'superpowers-overlay', 'Superpowers overlay'],
    ['dispatch', 'superpowers-overlay', 'the-flow', 'The flow'],
    ['overlay-settings', 'superpowers-overlay', 'the-flow', 'The flow'],
    ['backlog-discipline', 'planning', 'planning', 'Planning'],
    ['backlog-discipline', 'dispatch', 'review-only-the-submitted-work', 'Review only the submitted work'],
  ]
  for (const [from, to, anchor, heading] of links) {
    const source = 'references/' + from + '.md'
    const target = 'references/' + to + '.md'
    const href = to + '.md#' + anchor
    assert.ok(readFileSync(new URL(source, skill), 'utf8').includes('](' + href + ')'), source + ' → ' + href)
    assert.equal(new URL(href, published + source).href, published + target + '#' + anchor)
    const page = readFileSync(new URL(target, skill), 'utf8')
    const names = markdown(page).headings.map(h => h.name)
    assert.deepEqual(names.filter(name => name.toLowerCase().replaceAll(' ', '-') === anchor), [heading])
    assert.ok(readSection(page, heading))
  }
})
