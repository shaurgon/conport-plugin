import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { readSection, resolveTopic } from './support/skill-routes.mjs'
import { runSection } from './support/run-section.mjs'

const read = path => readFileSync(new URL('../../skills/' + path, import.meta.url), 'utf8')
const roadmap = read('conport-roadmap/SKILL.md')
const reference = (file, heading) => readSection(read('conport/references/' + file + '.md'), heading)
const published = 'https://conport.app/docs/projects/skills/conport-roadmap/'
const rule = 'Prepare work from a milestone after a release point on a separate branch. Merge it into the main branch only after the version bump of the release before it. If that release has no versioned units, closing its milestone at the release step before pushing the main branch counts as the bump.'
const scope = 'Check every earlier release point.'

function topic(signal, path, heading) {
  const route = resolveTopic(roadmap, signal)
  assert.deepEqual(route, { path, url: published + path, heading })
  return readSection(read('conport-roadmap/' + route.path), route.heading)
}

test('release_carriers', () => {
  const start = read('conport/SKILL.md')
  const short = readSection(start, 'CHECKLIST')
  assert.match(short, /every earlier release point in each root.*references\/checklist\.md.*Release/)
  const route = resolveTopic(start, 'Release')
  assert.equal(route.path, 'references/epic.md')
  const epic = readSection(read('conport/' + route.path), route.heading)
  const checks = resolveTopic(start, 'CHECKLIST')
  assert.equal(checks.path, 'references/checklist.md')
  const checklist = readSection(read('conport/' + checks.path), 'CHECKLIST')
  const freeze = reference('backlog-discipline', 'The release epic is frozen at the version bump')
  for (const section of [readSection(roadmap, 'Release'), freeze, epic, checklist]) {
    assert.equal(section.split(rule).length, 2, section.split('\n')[0])
  }
  const releaseLine = epic.split('\n').find(line => line.includes(rule))
  assert.ok(releaseLine.startsWith('- **Release:**'))
  const item = epic.slice(epic.indexOf(releaseLine)).split('\n- **')[0]
  assert.ok(item.indexOf(rule) < item.indexOf('merge the local main into the epic branch'))
  assert.ok(item.includes('Check every earlier release point in milestone order'))
  assert.match(item, /in each root before handoff to the integrator and again before merging/)
  assert.match(item, /takes precedence over the small epic exception/)
  assert.ok(checklist.includes('later milestone → owner explicitly agreed to it?\n- [ ] ' + rule))
  assert.ok(checklist.includes('Verified the separate branch and every earlier release point in each root before handoff and merge'))
  assert.ok(freeze.includes(scope))
})

// Follow the roadmap's route for the milestone facts, then its link back
// to the actual condition. Only this subsection is the executable rule.
function condition() {
  const page = topic('Release', 'references/roadmap.md', 'Roadmap Milestones')
  const link = page.match(/\[([^\]]+)\]\(([^)]+#release)\)/)
  assert.equal(link?.[2], published + 'start.md#release')
  return readSection(roadmap, [link[1], 'Merge condition'])
}

test('earlier_open_release', () => {
  const section = condition()
  const milestones = ['open', 'passed', 'work']
  const earlier = destination => milestones.slice(0, milestones.indexOf(destination))
  assert.equal(runSection(section, { points: earlier('open') }).allowMerge, true)
  const points = earlier('work')
  assert.deepEqual(points, ['open', 'passed'])
  const result = runSection(section, { points })
  assert.equal(result.allowMerge, false)
  assert.ok(result.evidence.includes(rule))
  // The runner defaults to every point. Check explicit wording separately.
  assert.ok(result.evidence.includes(scope), 'The scope sentence must be explicit')
  const omitted = runSection(section.replace(scope, ''), { points })
  assert.ok(!omitted.evidence.includes(scope))
  const weaker = section.replace(scope, 'Check any earlier release point.')
  assert.equal(runSection(weaker, { points }).allowMerge, true)
})

const pending = { versionedUnits: 1, bumped: false }
const bumped = { versionedUnits: 1, bumped: true }
const unversioned = { versionedUnits: 0, closed: false, pushed: false }
for (const [name, points, allowed] of [
  ['before the bump', [pending], false],
  ['after the bump, milestone still open', [bumped], true],
  ['closure cannot replace a version bump', [{ ...pending, closed: true }], false],
  ['no versioned units, only epics closed', [unversioned], false],
  ['no versioned units, closed before push', [{ ...unversioned, closed: true }], true],
  ['confirmed order after push', [{ ...unversioned, closed: true, closedBeforePush: true, pushed: true }], true],
  ['unconfirmed order after push', [{ ...unversioned, closed: true, pushed: true }], false],
  ['closed after push', [{ ...unversioned, closed: true, pushed: true, closedBeforePush: false }], false],
  ['all earlier releases passed', [bumped, { ...unversioned, closed: true }], true],
  ['nearest point still open', [bumped, pending], false],
]) {
  test(name, () => assert.equal(runSection(condition(), { points }).allowMerge, allowed))
}

test('milestone_order', () => {
  const steps = readSection(roadmap, 'Release steps').replace(/\s+/g, ' ')
  const order = readSection(roadmap, 'What goes into milestones and epics').replace(/\s+/g, ' ')
  assert.ok(order.includes("only on the user's explicit decision, naming the milestone"))
  for (const instruction of [
    'Read `list_milestones(include_closed=true)` in `sequence` order in each root before handoff and again before merging.',
    'After a move, use the new milestone position.',
    'Check the nearest preceding release and all earlier ones.',
    'Until each is confirmed, prepare only on a separate branch, even for a small epic.',
    'Consent to start later work never authorizes a merge.',
    'Waiting and backlog without a date are outside release order.',
    'No release point before the work means no extra restriction.',
    'Exclude the current release itself when integrating its own work.',
  ]) {
    assert.ok(steps.includes(instruction), instruction)
  }
})

test('release_closure', () => {
  for (const section of [
    readSection(roadmap, 'The shape: a release milestone holds its epics'),
    readSection(roadmap, 'Release'),
    reference('roadmap', 'Roadmap discipline'),
    reference('checklist', 'CHECKLIST'),
    readSection(topic('Release', 'references/roadmap.md', 'Roadmap Milestones'), 'Discipline'),
  ]) {
    const text = section.replace(/\s+/g, ' ')
    assert.match(text, /[Ww]ith versioned units, .*?after the (?:actual )?release/)
    assert.match(text, /[Ww]ithout versioned units, .*?at the release step before pushing/)
    assert.match(text, /`resolution`.*?what shipped and that no units were versioned/)
    assert.match(text, /[Cc]losure proves neither push nor deployment/)
  }
  const steps = readSection(roadmap, 'Release steps').replace(/\s+/g, ' ')
  assert.ok(steps.includes('closing the milestone before pushing main freezes the release instead'))
  assert.ok(steps.includes('the released version of every unit it raised in the resolution'))
})

test('roadmap_reference', () => {
  const steps = readSection(roadmap, 'Release steps')
  const route = resolveTopic(roadmap, 'Release')
  assert.ok(steps.includes('Before preparing work, read `' + route.path + '`. If absent, use [this copy](' + route.url + ').'))
  const page = topic('Release', 'references/roadmap.md', 'Roadmap Milestones')
  const model = readSection(page, 'Model')
  assert.ok(model.includes('include_closed=true'))
  assert.ok(model.includes('[Discipline](#discipline)'))
  assert.ok(page.includes('https://conport.app/docs/projects/skills/conport/references/roadmap.md#tools'))
  assert.ok(readSection(page, 'Signals in init and get_agenda').includes('open_milestones_total'))
  const refusal = readSection(page, '`milestone_not_ready`')
  const example = JSON.parse(refusal.split('```json\n')[1].split('\n```')[0])
  assert.equal(example.message, 'Close epics ' + example.context.open_epics.map(() => 'task-<id>').join(', ') + ' first')
  assert.ok(refusal.includes('context.open_milestones'))
  const findings = readSection(page, 'Findings and a new task in an epic that has a plan')
  assert.ok(findings.includes('CONPORT_EPIC_GROWTH_GUARD=off'))
  assert.ok(findings.includes('[server growth ceiling](#bug-ordering-and-the-server-growth-ceiling)'))
  assert.ok(readSection(page, 'Bug ordering and the server growth ceiling').includes('epic_growth_ceiling'))
})

test('red_flags', () => {
  const checks = readSection(roadmap, 'Check before sending the report')
  assert.ok(checks.includes('`list_milestones` was called in this pass'))
  const route = readSection(roadmap, 'Red flags')
  assert.ok(route.includes('Before sending the report'))
  assert.ok(!route.includes('| Thought |'))
  const flags = topic('Red flags', 'references/red-flags.md', 'Red flags')
  const page = read('conport-roadmap/references/red-flags.md')
  assert.ok(page.includes(published + 'start.md#check-before-sending-the-report'))
  assert.equal(flags.split('\n').filter(line => line.startsWith('| "')).length, 13)
  assert.ok(flags.includes('"The epic is ready, here are N findings for the report"'))
  assert.ok(flags.includes('"This is after the release'))
})
