import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolveTopic, readSection } from './support/skill-routes.mjs'
import { cliCommands, mcpTools, runSection } from './support/run-section.mjs'

const skill = new URL('../../skills/conport/', import.meta.url)
function read(file, heading) {
  const page = new URL('references/' + file + '.md', skill)
  return readSection(readFileSync(existsSync(page) ? page : new URL('SKILL.md', skill), 'utf8'), heading)
}

test('every executable tool and CLI command has a shipped reference', () => {
  const reference = read('command_list', 'Quick Reference')
  const documented = new Set([...reference.matchAll(/`([a-z_]+)`/g)].map(m => m[1]))
  assert.ok(mcpTools.length)
  for (const name of mcpTools) assert.ok(documented.has(name), name)
  const install = readFileSync(new URL('../../docs/install/other-agents.md', import.meta.url), 'utf8')
  const cli = install + '\n' + readFileSync(new URL('SKILL.md', skill), 'utf8')
  assert.ok(cliCommands.length)
  for (const name of cliCommands) assert.ok(new RegExp(' ' + name + '(?=\\s|`|$)').test(cli), name)
})

test('instructions_drive_trace', () => {
  const steps = ['1. Call `init`.', '2. Call `search`.']
  const facts = { project: 'demo' }
  const invoke = () => ({})
  const original = runSection(steps.join('\n'), facts, invoke)
  assert.deepEqual(original.calls, ['init', 'search'])
  assert.deepEqual(original.evidence, steps)
  const changed = runSection(steps.reverse().join('\n'), facts, invoke)
  assert.deepEqual(changed.calls, original.calls.slice().reverse())
  const guard = 'If locked, do not call `update_task`.'
  assert.deepEqual(runSection(guard, { locked: true }, invoke).writes, [])
  assert.throws(() => runSection(guard.replace('If locked, do not call', 'If locked,'), { locked: true }, invoke))
  assert.throws(() => runSection(guard + '\nCall `update_task`.', { locked: true }, invoke))
  assert.throws(() => runSection('1. Guess the result.', facts, invoke))
  assert.throws(() => runSection('Call `unknown`.', facts, invoke))
  assert.throws(() => runSection('Call `update_task` unless reviewed.', facts, invoke))
  assert.throws(() => runSection('Call `init` only if ready.', facts, invoke))
})

test('a condition with a tool argument cannot turn into a call', () => {
  const text = 'If `ready` is true, call `update_task(task_id)`.'
  assert.deepEqual(runSection(text, { ready: false }, assert.fail).calls, [])
  assert.deepEqual(runSection(text, { ready: true, task_id: 8 }, () => ({})).writes, ['update_task'])
})

test('the startup instruction supplies the transport and exact project', () => {
  const cli = 'Read `conport api arch onboarding --project <project>`.'
  const mcp = 'Call `mcp__conport__init(questions=false)`.'
  const facts = { project: 'demo' }
  const calls = []
  const invoke = (name, args) => { calls.push([name, args]); return {} }
  runSection(cli, facts, invoke)
  runSection(mcp, facts, invoke)
  assert.deepEqual(calls, [
    ['api arch onboarding', { project: 'demo' }],
    ['init', { name: 'demo', questions: false }],
  ])
  assert.throws(() => runSection(cli, {}, assert.fail), /project/)
})

test('constraints and returned facts govern subsequent calls', () => {
  const section = '1. Call `search` after `init`.\n2. Call `update_task(task_id)` only if ready.'
  const calls = []
  function invoke(name, args) {
    calls.push([name, args])
    if (name === 'init') return { project: 'demo' }
    return { task_id: 17, ready: true }
  }
  const result = runSection(section, {}, invoke)
  assert.deepEqual(result.calls, ['init', 'search', 'update_task'])
  assert.deepEqual(result.writes, ['update_task'])
  assert.equal(calls[1][1].project, 'demo')
  assert.equal(calls[2][1].task_id, 17)
  assert.deepEqual(runSection('Call `init` before `search`.', {}, invoke).calls, ['init', 'search'])
  assert.deepEqual(runSection('Call `update_task` only if ready.', { ready: false }, invoke).calls, [])
})

test('route and section boundaries ignore fenced examples and siblings', () => {
  const base = 'https://conport.app/docs/projects/skills/conport/'
  const row = '| `portion_rejected`, invalid | Read Refusals | `references/model.md` | ' +
    '[Refusals](' + base + 'references/model.md#refusals) |'
  const start = 'Base ' + base + '\n~~~\n' + row + '\n~~~\n' + row
  assert.deepEqual(resolveTopic(start, 'portion_rejected'), {
    path: 'references/model.md', url: base + 'references/model.md#refusals', heading: 'Refusals',
  })
  assert.throws(() => resolveTopic(start, 'portion'))
  assert.throws(() => resolveTopic(start + '\n' + row, 'invalid'))
  const body = '## Refusals\n````md\n## Fake\n```\n## More\n````\n### Detail\nlast\n'
  const page = '# Model\n' + body + '## Other\n## Refusals\n'
  assert.equal(readSection(page.split('## Other')[0] + '## Other\n', 'Refusals'), body)
  assert.throws(() => readSection(page, 'Refusals'))
  assert.throws(() => readSection(page, 'Fake'))
})

test('real document and search tables determine operations', () => {
  const doc = read('documents', 'Documentation')
  const facts = { action: 'edit', project: 'demo', document_id: 8, doc_type: 'note' }
  const invoke = (name, args) => {
    if (name === 'list_blocks') return { blocks: [{ block_ulid: 'returned' }] }
    assert.equal(args.block_ulid, 'returned')
    return {}
  }
  assert.deepEqual(runSection(doc, facts, invoke).calls, ['list_blocks', 'update_block'])
  const altered = doc.replace('`get_block` / `update_block`', '`get_block` / `insert_block`')
  assert.deepEqual(runSection(altered, facts, invoke).writes, ['insert_block'])
  assert.throws(() => runSection(doc.replace(' / `update_block`', ' / never `update_block`'), facts, invoke))
  const spec = { ...facts, doc_type: 'spec', change_kind: 'substantive' }
  assert.deepEqual(runSection(doc, spec, invoke).writes, [])
  assert.throws(() => runSection(doc.replace("Don't chain", 'Chain'), spec, invoke))
  const search = read('knowledge', 'Search')
  assert.deepEqual(runSection(search, { question: true }, () => ({})).calls, ['search'])
  assert.deepEqual(runSection(search.replace('`search` BEFORE', '`get_decision` BEFORE'),
    { question: true }, () => ({})).calls, ['get_decision'])
  assert.throws(() => runSection(search.replace('BEFORE answering', 'after answering'),
    { question: true }, () => ({})))
})

test('reading a known block needs no surgical-edit prerequisite', () => {
  const doc = read('documents', 'Documentation')
  const facts = { action: 'read', project: 'demo', document_id: 8, block_ulid: 'known' }
  for (const section of [doc, doc.replace(/^.*pick ulids.*$/m, '')]) {
    const result = runSection(section, facts, () => ({}))
    assert.deepEqual(result.calls, ['get_block'])
    assert.deepEqual(result.writes, [])
  }
})

test('the object and rejected change in the document rule control the prohibition', () => {
  const doc = read('documents', 'Documentation')
  const facts = { action: 'edit', project: 'demo', document_id: 8, doc_type: 'spec', change_kind: 'substantive' }
  const invoke = () => ({ blocks: [{ block_ulid: 'returned' }] })
  const changed = doc.replace('`substantive`', '`rewrite`')
  assert.deepEqual(runSection(changed, facts, invoke).writes, ['update_block'])
  assert.deepEqual(runSection(changed, { ...facts, change_kind: 'rewrite' }, invoke).writes, [])
  const note = doc.replace("doc_type='spec'", "doc_type='note'").replace("a spec's claims", "a note's claims")
  assert.deepEqual(runSection(note, facts, invoke).writes, ['update_block'])
  assert.deepEqual(runSection(note, { ...facts, doc_type: 'note' }, invoke).writes, [])
  assert.deepEqual(runSection(doc, { ...facts, change_kind: 'amend' }, invoke).writes, ['update_block'])
})

test('unparsed restrictions cannot disappear from a prohibition or a table cell', () => {
  const doc = read('documents', 'Documentation')
  const facts = { action: 'edit', project: 'demo', document_id: 8, doc_type: 'spec', change_kind: 'substantive' }
  for (const altered of [
    doc.replace('claims either.', 'claims either, unless the spec is a draft.'),
    doc.replace('claims either.', 'claims either. Only for approved specs.'),
    doc.replace('a surgical edit)', 'a surgical edit) except on a draft'),
    doc.replace('surgical edits;', 'surgical edits; only if confirmed;'),
    doc.replace('`delete_block` |', '`delete_block` | unless reviewed |'),
    doc.replace('**rejected**', '**allowed**'),
  ]) assert.throws(() => runSection(altered, facts, () => ({})))
  const search = read('knowledge', 'Search')
  assert.throws(() => runSection(search.replace('answering |', 'answering | if ready |'),
    { question: true }, () => ({})))
})

const rule = 'Prepare work from a milestone after a release point on a separate branch. ' +
  'Merge it into the main branch only after the version bump of the release before it. ' +
  'If that release has no versioned units, closing its milestone at the release step before pushing the main branch counts as the bump.'
const merge = (section, points) => runSection(section, { points }, assert.fail).allowMerge

function releaseSection(body) {
  return readSection('# Guide\n\n## Release\n\n' + body + '\n\n## Other\nMerge immediately.\n', 'Release')
}

test('a routed Release section keeps the decision and ignores unrelated prose', () => {
  const section = releaseSection(rule + '\n\nSee the glossary for definitions.')
  assert.ok(section.startsWith('## Release\n'))
  for (const points of [['open', 'passed'], ['passed', 'passed']]) {
    const result = runSection(section, { points }, assert.fail)
    assert.equal(result.allowMerge, merge(rule, points))
    assert.deepEqual(result.evidence, [rule])
  }
})

test('a routed Release section rejects unparsed paragraphs about the decision', () => {
  for (const extra of [
    'Urgent fixes may be merged into the main branch at once.',
    'Merging is always allowed.',
    'Skip the release for urgent fixes.',
    'The bump is optional.',
    'Ignore an open milestone.',
    'Push directly to the main branch.',
    'This does not apply to hotfix branches.',
    'Hotfix branches are exempt.',
    'Note: this does not apply to hotfixes.',
    'Use a separate branch.',
    'Other branches may proceed.',
    'Go straight to master.',
    'Push at once.',
    'Pushing is allowed.',
    'The version is optional.',
    'Urgent fixes are exempt.',
    'A hotfix can proceed immediately.',
    'Allow all hotfixes.',
    'Skip the wait.',
    'Only for hotfix branches.',
    'Except for hotfix branches.',
    "This doesn't apply to hotfix branches.",
    // Keep each qualification independent of the topic keywords above.
    'Note: this does not apply to urgent fixes.',
    "This doesn't apply to urgent fixes.",
    'Only for urgent fixes.',
    'Except for urgent fixes.',
  ]) {
    const section = releaseSection(rule + '\n\n' + extra)
    assert.throws(() => merge(section, ['open', 'passed']), /Unknown release constraint/, extra)
  }
  const split = releaseSection(rule.replace('version bump', 'version\n\nbump'))
  assert.throws(() => merge(split, ['passed']), /No merge condition/)
})

test('the published rule stands alone and an explicit quantifier controls the scope', () => {
  const mixed = ['open', 'passed']
  assert.equal(merge(rule, mixed), false)
  assert.equal(merge(rule + ' Check every earlier release point.', mixed), false)
  assert.equal(merge(rule + ' Check any earlier release point.', mixed), true)
  assert.equal(merge(rule, ['passed', 'passed']), true)
})

test('the exception specifies both which releases qualify and the order of closure and push', () => {
  assert.equal(merge(rule, [{ versioned: false, closed: true }]), true)
  assert.equal(merge(rule, [{ versioned: true, closed: true, bumped: false }]), false)
  assert.equal(merge(rule.replace('has no versioned units', 'has versioned units'),
    [{ versioned: true, closed: true, bumped: false }]), true)
  const point = { versioned: false, closed: true, pushed: true, closedBeforePush: false }
  assert.equal(merge(rule, [point]), false)
  assert.equal(merge(rule.replace('before pushing', 'after pushing'), [point]), true)
  assert.throws(() => merge(rule.replace('closing its milestone', 'opening its milestone'), [point]))
})

test('an exception, contradiction or unknown release instruction cannot be ignored', () => {
  for (const extra of ['Only for hotfix branches.', 'Ignore every earlier release point.',
    'Merging is allowed when an earlier release point is still open, you must not wait.',
    'Merge before the version bump.']) {
    assert.throws(() => merge(rule + ' ' + extra, ['open', 'passed']), extra)
  }
  assert.throws(() => merge(rule.replace('before it.', 'before it, unless urgent.'), ['passed']))
  assert.throws(() => merge(rule.replace('Merge it', 'Never merge it'), ['passed']))
})
