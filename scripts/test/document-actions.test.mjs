import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveTopic, readSection } from './support/skill-routes.mjs'
import { runSection } from './support/run-section.mjs'

const skill = new URL('../../skills/conport/', import.meta.url)
const read = path => readFileSync(new URL(path, skill), 'utf8')
const flat = text => text.replace(/\s+/g, ' ')

const start = read('SKILL.md')
function documents() {
  const { path, heading } = resolveTopic(start, 'update_block')
  assert.equal(heading, 'Documentation')
  return read(path)
}

test('bounded_document_write', () => {
  const section = readSection(documents(), 'Documentation')
  const paragraph = { action: 'edit', project: 'demo', document_id: 8, doc_type: 'note', content: 'One paragraph' }
  const invoke = (name, args) => {
    assert.equal(args.document_id, paragraph.document_id)
    if (name === 'list_blocks') return { blocks: [
      { ulid: 'other', content: 'Heading' },
      { ulid: 'selected', content: paragraph.content },
    ] }
    assert.equal(args.block_ulid, 'selected')
    return {}
  }
  const { calls } = runSection(section, paragraph, invoke)
  assert.deepEqual(calls, ['list_blocks', 'update_block'])
  const claim = { ...paragraph, doc_type: 'spec', change_kind: 'substantive' }
  const { writes } = runSection(section, claim, invoke)
  assert.deepEqual(writes, [])
  const changed = section.replace('`get_block` / `update_block`', '`get_block` / `insert_block`')
  const mutated = runSection(changed, paragraph, invoke)
  assert.notDeepEqual(mutated.calls, calls)
  assert.deepEqual(mutated.writes, ['insert_block'])
})

test('document reads distinguish rendered links from raw markdown', () => {
  const page = documents()
  assert.doesNotMatch(page, /Wave \d/)
  for (const heading of ['Documentation', 'Typical surgical edit']) {
    assert.match(flat(readSection(page, heading)), /with its link stubs rendered.*`get_document`.*`raw=true`/)
  }
})

test('block refusals and spec amendments keep their limits', () => {
  const page = documents()
  const refused = readSection(page, 'When a block edit is refused')
  assert.match(refused, /block_joins_list.*Change that list with `update_block`/)
  assert.match(refused, /block_edit_changes_blocks.*whole body with `update_document`/)
  const kinds = readSection(page, 'change_kind')
  assert.match(kinds, /`amend`.*logged.*mandatory `reason`/)
  assert.match(kinds, /`substantive`.*Rejected.*`add_document`.*link_items\(relationship='supersedes'\)/)
  assert.match(flat(readSection(page, 'Block tools are surgical, not a loophole')), /amendments.*stop and ask whether the claim actually changed/)
  assert.match(flat(readSection(page, 'Derived views reject all edits')), /rejects \*\*any\*\* body edit.*`arch_get`/)
})

test('the document route reaches the callout rules and backlink tools', () => {
  const link = readSection(documents(), 'Documentation').match(/\]\(\.\/(documentation_graph\.md)#picking-the-right-callout\)/)
  assert.ok(link)
  const graph = read('references/' + link[1])
  const choice = readSection(graph, 'Picking the right callout')
  for (const kind of ['supersedes', 'resolves', 'extends', 'relates-to']) {
    assert.ok(choice.includes('[!' + kind + ']'))
  }
  assert.match(choice, /search the corpus.*Unsure\? → \[!relates-to\].*never edit the older one/s)
  assert.match(readSection(graph, 'Doc-level vs section-level callouts'), /One edge between two docs is enough/)
  assert.match(readSection(graph, 'Tools'), /get_block_backlinks.*get_semantically_related_blocks.*include_section_links=true/s)
})

test('context uses typed anchors and separates gaps from model debts', () => {
  const page = read('references/context-recipes.md')
  const entry = readSection(page, 'Context assembly and gaps')
  assert.match(entry, /task_briefing.*start_id='task-N'/)
  assert.match(entry, /spec_implementation_status.*start_id='doc-N'/)
  const recipe = readSection(page, 'assemble_context')
  assert.match(recipe, /start_id: "task-<id>"/)
  assert.ok(recipe.includes("'[[task-<id>]]'"))
  assert.match(flat(recipe), /400 on type mismatch.*model_entities_total/)
  for (const name of ['task_briefing', 'The current architecture']) {
    assert.ok(readSection(page, name).includes('[project model](./project-model.md)'))
  }
  assert.match(readSection(page, 'audit_doc_l1_coverage'), /doc_id: <id>.*sync_decision.*log_pattern/s)
  assert.match(readSection(page, 'The daily pass'), /The server fixes it.*A person is asked.*The cause is gone/s)
  assert.match(flat(readSection(page, 'Debts of the project model')), /work for the agent.*arch_status/)
})

test('the cycle starts with the full routine and honours its policy', () => {
  const entry = read('references/routines.md')
  const link = entry.indexOf('https://conport.app/docs/projects/skills/conport-routine/start.md')
  assert.ok(link >= 0 && link < entry.indexOf('get_agenda'))
  assert.ok(entry.includes('https://conport.app/docs/projects/skills/conport-routine/references/routines.md'))
  const details = read('../conport-routine/references/routines.md')
  assert.match(readSection(details, 'Selection mode'), /tagged.*routine_eligible=true.*priority <= priority_threshold/s)
  assert.match(flat(readSection(details, 'The runbook — one iteration')), /init\(questions=false.*disabled → report and exit.*never by the run that did the work.*routine_run_finish` exactly once/)
  assert.match(readSection(details, 'Empty-day protocol'), /outcome='empty'/)
})

test('search, decisions and task closure have separate actions', () => {
  const page = read('references/knowledge.md')
  assert.match(readSection(page, 'Search'), /`search` BEFORE answering.*include_removed=true/s)
  assert.match(readSection(page, 'Sync'), /sync_decision` with `entities`/)
  assert.match(readSection(page, 'Progress'), /Closing a task.*resolution=.*do \*\*not\*\* also call `log_progress`/)
})

test('output preserves conditional rollups, notices and decision currency', () => {
  const page = read('references/output.md')
  const format = flat(readSection(page, 'OUTPUT FORMAT'))
  assert.match(format, /\[EPIC\] task-\{epic_id\}.*closable.*ready to close.*only when the summary/)
  assert.match(format, /\[ROADMAP\].*\[TAILS\].*suggested_action/)
  assert.match(format, /superseded_by_patterns.*look the pattern up with `search`.*deprecation_reason/)
  const init = flat(readSection(page, 'After init — MANDATORY:'))
  assert.match(init, /backlog.mine.*before `backlog.top`.*routine_suggestion/)
  assert.match(init, /skill_update_available.*\[SKILL UPDATE\].*\[SECURITY UPDATE\].*once per session/)
})

test('verify the returned fields and surface persistent mismatches', () => {
  const check = flat(readSection(read('references/verification.md'), 'POST-WRITE VERIFICATION'))
  assert.match(check, /mcp_payload_contaminated.*re-issue with the field cleaned/)
  assert.match(check, /tags.*count \+ values.*description.*length.*priority.*equals.*parent_task_id.*equal to intent/)
  assert.match(check, /kind.*verdict.*round.*milestone_id.*null.*sequence.*is_release.*match intent/)
  assert.match(check, /On mismatch.*Read back the saved item, report the discrepancy and correct only the missing fields/)
})

test('a report names the installed version without prescribing a release', () => {
  const report = readSection(read('references/service-reports.md'), 'REPORTING TO THE SERVICE DEVELOPERS')
  assert.match(report, /### Skill version and client\s+<installed skill, version and client>/)
  assert.doesNotMatch(report, /conport \d+\.\d+\.\d+/)
})

test('checklist keeps owner consent and unattended reporting limits', () => {
  const list = readSection(read('references/checklist.md'), 'CHECKLIST')
  assert.match(list, /later milestone → owner explicitly agreed/)
  assert.match(list, /posted only after they agreed.*no person: the report in its summary, nothing posted/)
  assert.match(list, /Read the installed reference for the topic\. Without that file, open its published copy\./)
})
