import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sectionWith } from './support/changelog.mjs'

// The plugin mirror contains the guides but no server checkout.
const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const ref = name => read('skills/conport/references/' + name + '.md')
const documents = ref('documents')
const toolsDocuments = ref('tools-documents')
const toolsKnowledge = ref('tools-knowledge')
const toolsTasks = ref('tools-tasks')
const questions = ref('questions')
const verificationPage = ref('verification')
const bridgeFiles = ['SKILL.md', 'references/overlay.md', 'references/import.md', 'references/finish.md',
  'references/execution-contract.md', 'references/anchor-format.md']
const bridge = bridgeFiles.map(name => read('skills/superpowers-conport/' + name)).join('\n')
const conportReferences = ['SKILL.md', ...['documents', 'tools-documents', 'tools-knowledge', 'tools-tasks',
  'planning', 'task-hierarchy', 'project-onboarding', 'superpowers-overlay']
  .map(name => 'references/' + name + '.md')].map(name => read('skills/conport/' + name))

function section(text, start, end) {
  const from = text.indexOf('\n' + start + '\n')
  const to = text.indexOf('\n' + end, from + 1)
  assert.ok(from >= 0 && to > from, start)
  return text.slice(from, to).replace(/\s+/g, ' ')
}

test(function documentsRequireTheReadHash() {
  const deleteExample = section(toolsDocuments, '### delete_document', '---')
  assert.match(deleteExample, /expected_hash/)
  assert.match(deleteExample, /raw: true.*delete_document\(\{[^}]*expected_hash: \w+\.document_hash/)
  assert.match(deleteExample, /document_changed.*confirm/i)
  assert.match(documents, /delete_document\([^)]*expected_hash=/)
  const blockExamples = section(toolsDocuments, '### list_blocks', '### list_documents')
  assert.doesNotMatch(blockExamples, /changed_block_ids/)
  assert.doesNotMatch(blockExamples, /\b204\b/)
  assert.match(blockExamples, /200.*JSON.*document_hash/)
  assert.match(blockExamples, /target\.document_hash.*page\.document_hash.*reread/)
  for (const name of ['update_document', 'update_block', 'insert_block', 'delete_block']) {
    const example = section(toolsDocuments, '### ' + name, '### ')
    assert.match(example, new RegExp(name + String.raw`\(\{[^}]*expected_hash: \w+\.document_hash`))
    assert.match(example, /model_portion/)
  }
  for (const guide of [questions, toolsKnowledge]) {
    assert.match(guide, /doc_stale_open_question[\s\S]{0,500}heading_block_ulid[\s\S]{0,500}expected_hash/)
    assert.match(guide, /document_changed[^.]{0,200}show the section again/i)
  }
  assert.match(toolsKnowledge, /answer_question\(\{[^}]*option: "remove"[^}]*expected_hash: shown\.document_hash/)
})

test(function lostConditionStopsTheSeries() {
  const verification = section(verificationPage, '## POST-WRITE VERIFICATION', '## ')
  assert.match(verification, /expected_hash_missing/)
  assert.match(verification, /without protection.*stop.*until/i)
  assert.match(verification, /raw=true.*compare.*document_hash/i)
  assert.match(verification, /hashes match.*only what is missing.*rebuild/i)
  assert.match(verification, /never automatically resend/i)
  assert.match(verification, /timeout.*already.*do not repeat/i)
  assert.doesNotMatch(verification, /re-issue the call|repeat the same request/i)
})

test('CLI refusals identify the commands that can report them', () => {
  const rows = toolsTasks.split('\n').filter(line => line.startsWith('| `'))
  const row = code => rows.find(line => line.startsWith('| `' + code + '`')) ?? ''
  for (const command of ['plan import', 'superpowers migrate', 'documents upload', 'conport api']) {
    assert.ok(row('document_write_unknown').includes(command), command)
  }
  assert.match(row('document_hash_missing'), /conport epic/)
  for (const code of ['task_write_unknown', 'proposal_state_missing']) {
    assert.match(row(code), /proposal accept.*proposal decline/)
  }
})

test('the changelog records the CLI range for the commit guard and guides', () => {
  const entry = sectionWith(read('skills/conport/CHANGELOG.md'), 'Document and block edits now use the source')
  for (const phrase of ['commit guard', 'README', 'overlay', '^0.23.0']) {
    assert.ok(entry.includes(phrase), phrase)
  }
})

test('CLI examples carry the source hash through authoring and migration', () => {
  const onboarding = read('skills/conport/references/project-onboarding.md')
  assert.match(onboarding, /documents get doc-N [^`]*-o <[^>]+outside the repository>/)
  const scope = section(read('agents/sdd-implementer.md'), '## Scope discipline', '### Editing a spec')
  assert.doesNotMatch(scope, /api document-blocks/)
  for (const path of ['agents/sdd-implementer.md', 'agents/sdd-fixer.md', 'skills/conport/references/project-onboarding.md']) {
    const examples = read(path).match(/[^`\n]*(?:--markdown |--content )[^`\n]*/g) ?? []
    if (path.startsWith('agents/')) assert.equal(examples.length, 2, path)
    else assert.ok(examples.length >= 2, path)
    for (const command of examples) {
      assert.match(command, /conport@\^0\.23\.0 .*--expected_hash <document_hash>/, path)
    }
  }
  for (const guide of [...conportReferences, read('docs/agents.md'), bridge]) {
    for (const [, range] of guide.matchAll(/conport@(\S+) (?:documents (?:upload|get)|plan (?:pull|import)|superpowers migrate)\b/g)) {
      assert.equal(range, '^0.23.0')
    }
  }
  assert.match(toolsTasks, /superpowers migrate --apply --expected_hash doc-\w+=<\w+> --expected_hash doc-\w+=<\w+>/)
  assert.match(bridge, /update_document\(\{[^}]*expected_hash:[^}]*change_kind: 'amend'/)
})
