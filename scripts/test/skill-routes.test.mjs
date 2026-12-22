import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { markdown, readSection, resolveTopic } from './support/skill-routes.mjs'

const read = path => readFileSync(new URL('../../skills/conport/' + path, import.meta.url), 'utf8')
const start = read('SKILL.md')
const base = 'https://conport.app/docs/projects/skills/conport/'
const flat = text => text.replace(/\s+/g, ' ')
const signals = {
  'backlog-discipline': 'The release epic is frozen at the version bump, reconciliation.stale_tasks, task_assigned_to_other, assignee_not_member, BACKLOG DISCIPLINE, epic growth, finding, epic_growth_ceiling, release boundary, another person’s task',
  'bootstrap': 'the first fill of the conport skill, bootstrap, first fill',
  'checklist': 'CHECKLIST',
  'command_list': 'Call format, Quick Reference, tool_profile, MCP tools',
  'context-recipes': 'start_id, gap_list, recipe, gaps',
  'dispatch': 'dispatch, Orca, handoff',
  'documentation_graph': 'callout',
  'documents': 'update_block, block_joins_list, block_edit_changes_blocks, change_kind, narrow edit, spec amendment, similar_documents',
  'epic': 'Epic in its own branch, Release, epic show',
  'knowledge': 'include_removed, sync_decision, log_progress, Save-first, patterns',
  'model-backfill': 'arch.backfill.required, projects_without_model, arch.backfill.state, backfill_not_started, backfill_not_ready, backfill_required',
  'model-code': 'code:, arch check',
  'model-debts': 'arch.debts',
  'model-refusals': 'portion_rejected, portion_invalid',
  'model-review': 'arch review-input',
  'model-search': 'via_arch_entity, unknown_entities, via_arch_scenario, entities_error, too_many_entities',
  'output': '[EPIC], skill_update_available, backlog.top, backlog.mine, in_progress_by_others, roadmap, epic_tails, epic_progress, OUTPUT FORMAT, citation_check',
  'overlay-settings': 'Superpowers overlay',
  'planning': 'Planning, plan import',
  'project-model': 'PROJECT MODEL, import spec, change document, model_portion',
  'project-onboarding': 'onboarding.offer, onboarding in_progress, lead_is_caller, onboarding_in_progress_elsewhere, backfill_not_completed, onboarding_not_ready, onboarding_transition_refused, product_context_empty, offer, CLI onboarding, Step 0, onboarding history, onboarding REST, Several repositories',
  'questions': 'questions, question_closed, unknown_option, question_not_found, Questions in init, answer_question refusal, cancelled_epic_portion',
  'roadmap': 'Roadmap discipline, milestone, milestone_not_ready',
  'roots': 'root, root_not_found, root_required, code_address_needs_root, anchor_root_missing, anchor_root_foreign, root_in_use, root_exists, invalid_root_name, root_on_epic, root_repo_mismatch, root_adopt_required, invalid_fingerprint',
  'routines': 'get_agenda, routine_suggestion, routine',
  'scenarios': 'behaviour, change behaviour, scenario',
  'service-reports': 'REPORTING TO THE SERVICE DEVELOPERS, unresolved refusal, service report',
  'settings': 'settings, project-settings, old settings, Remove the old places, Roll back settings, tool setup, CONPORT_PROJECT_ID, .conport.json',
  'superpowers-overlay': 'overlay, plugins.superpowers, [CONPORT] Superpowers overlay: on',
  'task-hierarchy': 'spec_required, parent_not_epic, epic_not_ready',
  'task-review': 'review_tasks, move_refused, journal_on_epic, journal_task_closed, journal_kind_not_allowed, invalid_verdict, reviewer_is_author, addendum_by_reviewer, review_from_in_progress_only, review_on_epic, review_needs_report, done_needs_review, done_needs_approval, done_needs_resolution, return_needs_review, review_exit_not_allowed, taking a task, assignee, take_over, addendum, changes_requested, review, report, fix',
  'teams': 'project_not_found, project_name_in_other_team, teams, transfer, team_not_found, invalid_project_name, invalid_team_id, team_context_conflict, cross_team_link_not_supported, team refusals, TEAMS',
  'tools-documents': 'get_block_backlinks, add_document, update_document, list_blocks, get_block, insert_block, delete_block, list_documents, get_document, get_semantically_related_blocks, delete_document, conport history, update_block parameters',
  'tools-knowledge': 'log_pattern, update_pattern, list_patterns, link_items, get_linked, link_project, get_project_links, unlink_project, search, recent_activity, item_history, conport item-history, assemble_context, list_context_recipes, audit_doc_l1_coverage, gap_stats, answer_question, get_routine_config, set_routine_config, routine_run_start, routine_run_finish, list_routine_runs, get_estimation_stats, add_convention, add_error_solution, list_conventions, list_error_solutions, gap_list parameters, get_agenda parameters',
  'tools-model': 'source_malformed, portion_not_found, arch_submit, arch_withdraw, arch_source, arch_sources, arch_names, arch_get, arch_entity, arch_lookup, arch_status, arch_scenarios, arch_scenario, arch_backfill, project_onboarding, Project model',
  'tools-session': 'init, create_project, list_projects, project_roots, add_project_root, rename_project_root, rebind_project_root, remove_project_root, update_product_context, update_active_context, context_history, update_decision, deprecate_decision, reactivate_decision, list_decisions, get_decision, delete_decision, update_progress, list_progress, delete_progress, sync_decision parameters, log_progress parameters',
  'tools-tasks': 'add_task, update_task, list_tasks, get_task, add_task_dep, delete_task, add_linked_task, list_team_members, add_task_journal_entry, list_task_journal, get_task_journal_entry, add_milestone, update_milestone, list_milestones',
  'verification': 'POST-WRITE VERIFICATION, mcp_payload_contaminated, slim echo',
}

test('route_from_signal_only', () => {
  assert.equal(resolveTopic(start, 'portion_rejected').path, 'references/model-refusals.md')
  const live = readSection(start, 'Live docs')
  assert.ok(live.includes('Read the installed reference for the topic. Without that file, open its published copy.'))
  for (const [page, names] of Object.entries(signals)) {
    const path = 'references/' + page + '.md'
    const text = read(path)
    for (const signal of names.split(', ')) {
      const route = resolveTopic(live, signal)
      assert.equal(route.path, path, signal)
      assert.equal(route.url, base + path, signal)
      assert.ok(readSection(text, route.heading).trim().length > route.heading.length + 6, signal)
    }
  }
  const refused = resolveTopic(live, 'portion_rejected')
  const sources = new Map([
    [refused.path, read(refused.path)],
    [refused.url, 'published copy'],
  ])
  const select = () => {
    const policy = live.match(/Read the (installed|published) reference for the topic\. Without that file, open its (installed|published) copy\./)
    const addresses = { installed: refused.path, published: refused.url }
    return sources.get(addresses[policy[1]]) ?? sources.get(addresses[policy[2]])
  }
  assert.match(select(), /On `portion_rejected` nothing was written/)
  sources.delete(refused.path)
  assert.equal(select(), 'published copy')
  sources.delete(refused.url)
  assert.equal(select(), undefined)
  const lines = markdown(live).lines
  const missing = lines.filter(line => !line.startsWith('|') || !line.includes('portion_rejected')).join('\n')
  assert.match(missing, /portion_rejected/)
  assert.throws(() => resolveTopic(missing, 'portion_rejected'), /Expected one route/)
  for (const skill of ['conport-roadmap', 'conport-routine', 'superpowers-conport']) {
    assert.ok(live.includes('https://conport.app/docs/projects/skills/' + skill + '/start.md'))
  }
  for (const path of [
    'core/save-first', 'core/graph-model', 'core/cross-references', 'core/documentation-callouts',
    'core/post-write-verification', 'projects/context-recipes', 'projects/gaps', 'projects/spec-append-only',
    'projects/block-model', 'projects/task-hierarchy', 'projects/roadmap', 'projects/tool-reference',
    'projects/tool-profiles', 'projects/architecture-model', 'projects/project-onboarding',
  ]) assert.ok(live.includes('`' + path + '`'), path)
  assert.match(flat(live), /before acting.*https:\/\/conport\.app\/llms\.txt.*conport docs <topic>/)
  assert.match(flat(live), /installed text.*current refusal.*stop.*discrepancy/i)
  assert.match(flat(live), /neither.*ask.*page.*defer the dependent write/i)
})

test('session_minimum', () => {
  assert.match(start, /^# ConPort — Start work on a project$/m)
  const first = readSection(start, 'FIRST ACTION OF THE SESSION')
  const step = readSection(first, 'Step 1: Determine the project name')
  const call = readSection(first, 'Step 2: Call init')
  const after = readSection(first, 'After init — MANDATORY:')
  assert.ok(first.indexOf(step) < first.indexOf(call) && first.indexOf(call) < first.indexOf(after))
  assert.match(flat(step), /user names.*personal.*main worktree.*Claude.ai Chat/)
  assert.ok(step.includes('After context compaction or clearing, or if you cannot see the result of init for this project, call ConPort init before responding.'))
  assert.match(flat(step), /without .*session_id.*call .*init.*only once/i)
  assert.match(flat(step), /CLI alone.*after context loss.*conport api arch onboarding --project <project>.*Skip .*init.*offer.*api __schema/)
  assert.match(flat(step), /stop.*no project/i)
  assert.match(flat(step), /plugins\.superpowers.*\[CONPORT\] Superpowers overlay: on.*whole.*references\/superpowers-overlay\.md.*before brainstorming.*dispatching/)
  assert.match(flat(step), /Claude.ai Chat.*conversation.*stop and ask.*Omit unknown local metadata/)
  assert.match(flat(step), /stop on a failed first call.*prescribed action/)
  assert.match(flat(call), /root: "<root>".*questions=false.*handle.*`project`/)
  assert.match(flat(after), /Print summary.*Execute instructions.*backlog.mine.*backlog.top.*review_tasks.*roadmap.*epic_tails.*questions.*before starting the user's work/)
  assert.match(flat(after), /never answer.*default.*onboarding.offer.*questions=false.*routine_suggestion.*arch.debts.*arch.backfill.required/)
  assert.match(flat(first), /no shell.*repository.*command.*not run/i)
  assert.match(flat(after), /Save-first.*sync_decision.*log_progress.*as they happen.*complete `init`.*CLI alone/)
  assert.match(flat(call), /project_not_found.*create_project.*only on their word.*project_name_in_other_team.*candidates.*Never choose/)
})

test('review_refusal_conditions', () => {
  const page = read(resolveTopic(start, 'return_needs_review').path)
  const rows = readSection(page, 'Review refusals').split('\n').filter(line => line.startsWith('| `'))
  assert.ok(readSection(page, 'The review cycle').includes('[Review refusals](#review-refusals)'))
  const cycle = page.split('\n## The assignee\n')[0]
  for (const row of rows) {
    const code = row.split('`')[1]
    const matches = cycle.split('\n').filter(line => line.startsWith('| `' + code + '`'))
    assert.deepEqual(matches, [row], code)
  }
  for (const [code, status, verdict] of [
    ['return_needs_review', 'IN_PROGRESS', 'changes_requested'],
    ['done_needs_approval', 'DONE', 'approve'],
  ]) {
    const matches = page.split('\n').filter(line => line.startsWith('| `' + code + '`'))
    assert.equal(matches.length, 1, code)
    const [row] = matches
    assert.ok(rows.includes(row), code)
    const [, condition, action] = row.split(' | ')
    assert.equal(condition, "REVIEW → " + status + " when the round's last `review` is not `" +
      verdict + "`, or a `report` or `fix` was written after it")
    assert.ok(action.includes("A reviewer adds a `review` with `verdict='" + verdict + "'`"))
  }
  assert.match(rows.find(row => row.includes('`review_needs_report`')), /IN_PROGRESS → REVIEW without a `report` or `fix`/)
  assert.match(rows.find(row => row.includes('`reviewer_is_author`')), /`context` names the `round` and the `author`/)
  assert.match(rows.find(row => row.includes('`addendum_by_reviewer`')), /`context` names the `round`, the `kind` and the `author`/)
})

test('task_cycle', () => {
  const work = flat(readSection(start, 'WORKFLOW — When to call which tool'))
  assert.match(work, /conport-roadmap.*backlog.mine.*IN_PROGRESS.*first.*write.*brief.*another person/)
  assert.match(work, /report.*fix.*REVIEW.*someone else.*review.*changes_requested.*next round.*addendum.*approve/)
  assert.match(work, /move_refused.*saved entry.*retry.*DONE.*approve.*resolution.*log_progress/)
  const backlog = readSection(start, 'BACKLOG DISCIPLINE')
  assert.match(backlog, /finding.*fix round.*assignee.*epic_growth_ceiling/s)
  assert.match(readSection(start, 'CHECKLIST'), /every earlier release point.*references\/checklist.md/s)
})

test('save_and_refusals', () => {
  const rules = flat(readSection(start, 'Common actions'))
  assert.match(rules, /plan import.*document changes.*PROJECT MODEL.*references\/project-model\.md/)
  assert.match(rules, /search.*before answering.*sync_decision.*log_progress.*fields/)
  const links = flat(readSection(start, 'CROSS-REFERENCE FORMAT (canonical grammar)'))
  const errors = flat(readSection(start, 'MCP ERROR HANDLING'))
  assert.match(links, /<type>-<number>.*Before the write call.*#\\d\+/)
  assert.match(errors, /path.*expected.*DO NOT TOUCH OTHER PARAMETERS.*each error.*conditions.*consent/)
})
