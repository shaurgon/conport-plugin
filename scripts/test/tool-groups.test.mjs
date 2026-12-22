import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { markdown, readSection } from './support/skill-routes.mjs'

// The published plugin must be checkable without a checkout of the server.
const groups = {
  session: [
    'init', 'create_project', 'list_projects', 'project_roots', 'add_project_root',
    'rename_project_root', 'rebind_project_root', 'remove_project_root',
    'update_product_context', 'update_active_context', 'context_history', 'sync_decision',
    'update_decision', 'deprecate_decision', 'reactivate_decision', 'list_decisions',
    'get_decision', 'delete_decision', 'log_progress', 'update_progress', 'list_progress',
    'delete_progress',
  ],
  tasks: [
    'add_task', 'update_task', 'list_tasks', 'get_task', 'add_task_dep', 'delete_task',
    'add_linked_task', 'list_team_members', 'add_task_journal_entry', 'list_task_journal',
    'get_task_journal_entry', 'add_milestone', 'update_milestone', 'list_milestones',
  ],
  documents: [
    'add_document', 'update_document', 'list_blocks', 'get_block', 'update_block',
    'insert_block', 'delete_block', 'list_documents', 'get_document', 'get_block_backlinks',
    'get_semantically_related_blocks', 'delete_document', 'conport history',
  ],
  model: [
    'arch_submit', 'arch_withdraw', 'arch_source', 'arch_sources', 'arch_names', 'arch_get',
    'arch_entity', 'arch_lookup', 'arch_status', 'arch_scenarios', 'arch_scenario',
    'arch_model_lead', 'arch_debt', 'arch_backfill', 'project_onboarding',
  ],
  knowledge: [
    'log_pattern', 'update_pattern', 'list_patterns', 'link_items', 'get_linked',
    'link_project', 'get_project_links', 'unlink_project', 'search', 'recent_activity',
    'item_history', 'conport item-history', 'assemble_context', 'list_context_recipes', 'audit_doc_l1_coverage',
    'gap_list', 'gap_stats', 'answer_question', 'get_agenda', 'get_routine_config',
    'set_routine_config', 'routine_run_start', 'routine_run_finish', 'list_routine_runs',
    'get_estimation_stats', 'add_convention', 'add_error_solution', 'list_conventions',
    'list_error_solutions',
  ],
}

const read = group => readFileSync(new URL(
  `../../skills/conport/references/tools-${group}.md`, import.meta.url), 'utf8')

test('one_tool_one_group', () => {
  const owners = new Map()
  for (const [group, names] of Object.entries(groups)) {
    const page = read(group)
    assert.ok(Buffer.byteLength(page) <= 100_000, group)
    const { headings } = markdown(page) // also rejects an unclosed fence
    assert.equal(headings.filter(h => h.level === 1).length, 1, group)
    assert.equal(headings[0].level, 1, group)
    for (const { name, level } of headings) {
      if (level !== 3) continue
      assert.ok(names.includes(name), `Unexpected section ${name} in tools-${group}.md`)
      if (!owners.has(name)) owners.set(name, [])
      owners.get(name).push(group)
    }
  }
  assert.equal(owners.get('arch_submit').length, 1)
  for (const [group, names] of Object.entries(groups)) {
    for (const name of names) assert.deepEqual(owners.get(name), [group], name)
  }
})

const types = [
  'mentions', 'implements', 'derived_from', 'references', 'clarifies',
  'relates_to', 'supersedes', 'blocks', 'depends_on',
]

function checkMarkers(page) {
  const section = readSection(page, 'link_items')
  const listMarkers = [...page.matchAll(/\*\*Link types:\*\* mentions/g)]
  const tableMarkers = [...page.matchAll(/\| `link_items` \|/g)]
  assert.equal(listMarkers.length, 1)
  assert.equal(tableMarkers.length, 1)
  const list = section.match(/^\*\*Link types:\*\* (.+)$/m)
  const table = section.match(/^\| Tool \| Required params \| Notes \|\n\|---\|---\|---\|\n\| `link_items` \| .*?`relationship`: (.+?) —/m)
  assert.ok(list, 'Missing link types in link_items')
  assert.ok(table, 'Missing link_items table header or row')
  assert.deepEqual(list[1].split(', '), types)
  assert.deepEqual(table[1].replace(' (default)', '').split(' \\| '), types)
}

test('both_link_markers', () => {
  const page = read('knowledge')
  checkMarkers(page)
  for (const marker of ['**Link types:** mentions', '| `link_items` |']) {
    assert.throws(() => checkMarkers(page + marker))
    const row = page.split('\n').find(line => line.startsWith(marker))
    for (const type of types) {
      assert.throws(() => checkMarkers(page.replace(row, row.replace(type, 'other'))), marker + type)
    }
  }
})

test('public_backlinks', () => {
  const section = readSection(read('documents'), 'get_block_backlinks')
  assert.ok(section.includes('| `get_block_backlinks` | `document_id` | Incoming document links; omit `block_ulid` for whole doc; `edge_types` filter |'))
})

test('tool_dependencies', () => {
  const tasks = readSection(read('tasks'), 'add_task')
  assert.ok(tasks.includes('[Roadmap](roadmap.md)'))
  for (const [group, heading, file] of [
    ['documents', 'History of git (CLI)', 'project-onboarding.md'],
    ['model', 'Project model', 'model-backfill.md'],
  ]) {
    const section = readSection(read(group), heading)
    assert.ok(section.includes(`\`references/${file}\``))
    assert.ok(section.includes(`](./${file})`))
  }
  for (const group of Object.keys(groups)) {
    for (const [, target, anchor] of read(group).matchAll(/\]\((?:tools-(\w+)\.md)?#([\w-]+)\)/g)) {
      readSection(read(target ?? group), anchor)
    }
  }
})
