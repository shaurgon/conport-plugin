import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sectionWith } from './support/changelog.mjs'

const read = (file) => readFileSync(new URL(`../../skills/conport/${file}`, import.meta.url), 'utf8')
const internal = /\b(?:doc|task|decision|entity|progress|pattern)-\d+|\bpr[a-hjkmnp-z2-9]{8}\b|\d+\.\d+\.\d+/

function between(text, start, end) {
  const from = text.indexOf(start)
  const to = text.indexOf(end, from + start.length)
  assert.ok(from >= 0 && to > from, `expected ${start} before ${end}`)
  return text.slice(from, to).replace(/\s+/g, ' ')
}

test('cites evidence and dates observations', () => {
  const currency = between(read('references/output.md'), '**Decision currency.**', '\n---')
  assert.match(currency, /follow `superseded_by`/)
  assert.match(currency, /follow `superseded_by_patterns`.*look the pattern up with `search`/)
  assert.match(currency, /If `deprecated`, treat it as retired.*`deprecation_reason`/)
  assert.match(currency, /read its currency and citation_check.*read the evidence for the exact claim/)
  assert.match(currency, /replacement from a dated observation.*Removing a component may carry out the decision/)
  assert.match(currency, /Verify implementation and release separately.*Cite that observation with its date/)
  assert.match(currency, /open get_decision.*search for the specific claim in later decisions, tasks and progress/)
  assert.match(currency, /\[get_decision\]\(\.\/tools-session\.md#get_decision\)/)
  assert.doesNotMatch(currency, internal)
  const recording = between(read('references/knowledge.md'), '### Sync', '### Progress')
  assert.match(recording, /date each observation about the current state and name its source/)
  const linking = between(read('references/documents.md'), "**Don't create a doc", '→ Deep detail')
  assert.match(linking, /check similar_documents.*read the matching documents.*never authorizes a merge or deletion/i)
  const asking = between(read('references/questions.md'), '### Questions from init', '| Refusal |')
  assert.match(asking, /init.*answer_question.*Explain any loss of scenarios before the choice/)
  for (const part of [recording, linking, asking]) assert.doesNotMatch(part, internal)
})

test('restores a reused spec before preparing and reviewing its portion', () => {
  const plan = between(read('references/superpowers-overlay.md'), '5. **Plan.**', '6. **Execution.**')
  const start = between(plan, '**Submit the portion of the spec.**', 'Read the names')
  assert.match(plan, /plan import .*Submit the portion of the spec.*Read the names.*arch review-input.*arch_submit/)
  assert.match(start, /read its model_role first.*none or history.*restore structure with a metadata-only update_document and verify the returned role/)
  assert.match(start, /current blocks, including its scenarios, review it and submit it before starting any tasks/)
  assert.match(start, /role alone does not restore withdrawn work/)
  assert.doesNotMatch(start, internal)
})

test('each command describes its check or action', () => {
  const groups = ['session', 'tasks', 'documents', 'model', 'knowledge'].map((group) => read(`references/tools-${group}.md`))
  const tool = (name) => {
    const list = groups.filter((text) => text.includes(`### ${name}\n`))
    assert.equal(list.length, 1, name)
    return between(list[0], `### ${name}\n`, '\n##')
  }
  for (const name of ['list_decisions', 'search', 'arch_entity', 'init']) {
    assert.match(tool(name), /brief `citation_check`/, name)
  }
  assert.match(tool('get_decision'), /full `citation_check`.*`candidates`.*`date_basis`/)
  assert.match(tool('assemble_context'), /content.decisions\[\].*content.decisions_since_spec\[\].*highlights.*List limited/)
  assert.match(tool('init'), /cancelled_epic_portion/)
  assert.match(tool('answer_question'), /withdraw.*scenarios.*history.*scenarios.*keep.*cleared/)
  for (const name of ['add_document', 'update_document']) {
    assert.match(tool(name), /similar_documents/)
  }
  for (const paragraph of groups.join('\n\n').split('\n\n')) {
    if (/citation_check|cancelled_epic_portion|similar_documents/.test(paragraph)) {
      assert.doesNotMatch(paragraph, internal)
    }
  }
})

test('the changelog covers the skill and both CLI outputs', () => {
  const entry = sectionWith(read('CHANGELOG.md'), '`citation_check`').replace(/\s+/g, ' ')
  assert.match(entry, /scenarios/)
  assert.match(entry, /conport plan import.*plan_doc/)
  assert.match(entry, /conport superpowers migrate --apply.*files\[\]/)
  assert.match(entry, /similar_documents_status.*similar_documents_truncated/)
  assert.doesNotMatch(entry, internal)
})
