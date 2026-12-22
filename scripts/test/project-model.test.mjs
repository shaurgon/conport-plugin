// The project-model guide routes each signal to a reference. The refusal
// table answers every code listed for arch_submit. The Superpowers overlay
// submits the portion of a spec right after the plan is imported.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { skillBody } from './support/skill-body.mjs'
import { markdown, readSection } from './support/skill-routes.mjs'

const SKILL_DIR = join(dirname(dirname(dirname(fileURLToPath(import.meta.url)))), 'skills', 'conport')
const read = (path) => readFileSync(join(SKILL_DIR, path), 'utf8')
const topic = (page, heading) => readSection(read(`references/${page}.md`), heading)
const toolGroups = ['session', 'tasks', 'documents', 'model', 'knowledge']
const toolDetail = (page, name) => topic(`tools-${page}`, name).split('\n| Tool |')[0]

test('each tool summary keeps its table header', () => {
  for (const group of toolGroups) {
    const page = read(`references/tools-${group}.md`)
    const { headings } = markdown(page)
    const header = '| Tool | Required params | Notes |\n|---|---|---|\n'
    let summaries = 0
    for (const { name, level, start, end } of headings) {
      if (level !== 3) continue
      const body = page.slice(start, end)
      const row = `| \`${name}\` `
      if (!body.includes('\n' + row)) continue
      assert.ok(body.includes('\n' + header + row), name)
      summaries++
    }
    assert.ok(summaries > 0, group)
  }
})

test('the command index links directly to the five tool groups', () => {
  const index = topic('command_list', 'Tool groups')
  const links = [...index.matchAll(/\]\((tools-[a-z]+\.md)\)/g)].map(match => match[1])
  assert.deepEqual(links.sort(), toolGroups.map(group => `tools-${group}.md`).sort())
})

const routes = {
  'model-review': 'The review of a document portion',
  'model-search': 'Search through the model',
  scenarios: 'Scenarios',
  'model-refusals': 'Refusals of a portion',
  'model-code': 'A code portion for one unit',
  'model-debts': 'Debts of the model in init',
  roots: 'Roots',
  'model-backfill': 'Filling the model of an existing project',
}

test('entity_rules_have_one_source', () => {
  const page = read('references/project-model.md')
  const entry = readSection(page, ['PROJECT MODEL', 'What goes into the model'])
  const rules = readSection(page, 'Entities and relations')
  for (const phrase of [
    '| Entity type | What it is |', 'Relation types:', '**Which type a thing takes:**',
    'a thing that fits none of them is mapped by the table above or stays out of the model',
    'An entity points at a thing', 'The model belongs to one project', 'A secret is written by its name',
  ]) {
    assert.equal(page.split(phrase).length - 1, 1, phrase)
    assert.ok(rules.includes(phrase), phrase)
  }
  assert.ok(entry.includes('[Entities and relations](#entities-and-relations)'))
  assert.ok(entry.includes('[REPORTING TO THE SERVICE DEVELOPERS](./service-reports.md#reporting-to-the-service-developers)'))
  assert.match(entry, /no type fits.*leave it out.*`missing`/s)
  assert.ok(rules.includes('{"kind": "table", "value": "<name>"}'))
  assert.match(rules, /without anchors is planned/)
  assert.match(rules, /A `path` or `symbol` anchor may carry `root`/)
  assert.ok(rules.includes('[Roots](./roots.md#roots)'))
})

test('model signals reach their own sections', async (t) => {
  const { lines } = markdown(topic('project-model', 'PROJECT MODEL'))
  const header = '| When | Read |'
  assert.equal(lines.filter(line => line === header).length, 1)
  const start = lines.indexOf(header)
  assert.equal(lines[start + 1], '|---|---|')
  const rows = []
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith('|')) break
    const cells = line.slice(1, -1).split('|').map(cell => cell.trim())
    assert.equal(cells.length, 2, line)
    rows.push(cells)
  }

  // Match the trigger only in When. A link repeated elsewhere cannot rescue a missing row.
  for (const [signals, page, evidence, extra] of [
    [['`root`', 'name an anchor'], 'roots', 'root'],
    [['behaviour', '`scenarios`'], 'scenarios', 'behaviour'],
    [['document portion'], 'model-review', 'arch review-input'],
    [['code portion', 'check its anchors'], 'model-code', 'code:', ['The anchor check', 'arch check']],
    [['`portion_rejected`'], 'model-refusals', 'portion_rejected'],
    [['`arch.debts`'], 'model-debts', 'arch.debts'],
    [['`arch.backfill.required`', '`projects_without_model`'], 'model-backfill', 'arch.backfill.required'],
    [['search hit', 'design decision'], 'model-search', 'via_arch_entity', ['A decision names its entities', 'unknown_entities']],
  ]) {
    await t.test(page, () => {
      const targets = [[routes[page], evidence]]
      if (extra) targets.push(extra)
      const links = targets.map(([title, phrase]) => {
        const section = topic(page, title)
        assert.ok(section.includes(phrase), phrase)
        if (page === 'model-backfill') assert.ok(section.includes('projects_without_model'))
        const anchor = title.toLowerCase().replaceAll(' ', '-')
        return `[${title}](./${page}.md#${anchor})`
      })
      for (const signal of signals) {
        const matches = rows.filter(([when]) => when.includes(signal))
        assert.equal(matches.length, 1, signal)
        assert.equal(matches[0][1], links.join(' and '), signal)
      }
    })
  }
  assert.equal(rows.length, Object.keys(routes).length)
})

test('model references link to unique headings on their dependency pages', () => {
  const published = 'https://conport.app/docs/projects/skills/conport/'
  const start = skillBody(readFileSync(join(SKILL_DIR, 'SKILL.md'))).toString('utf8')
  const broken = []
  const dependencies = {
    'model-review': ['scenarios', 'model-refusals'],
    'model-search': ['model-backfill'],
    'model-refusals': ['roots', 'scenarios', 'model-review'],
    'model-code': ['roots', 'model-debts'],
    'model-debts': ['model-backfill', 'model-review', 'roots', 'scenarios'],
    'model-backfill': ['model-review', 'model-debts'],
    scenarios: ['model-code', 'model-refusals', 'model-debts', 'model-review'],
    roots: ['model-refusals', 'model-debts'],
  }
  for (const page of ['project-model', ...Object.keys(routes)]) {
    const lines = markdown(read(`references/${page}.md`)).lines
    for (const dest of dependencies[page] ?? []) {
      const anchor = routes[dest].toLowerCase().replaceAll(' ', '-')
      assert.ok(lines.some(line => line.includes(`(./${dest}.md#${anchor})`)), `${page} → ${dest}`)
    }
    const text = lines.join('\n')
    if (page === 'roots') {
      for (const target of [
        'start.md#step-1-determine-the-project-name',
        'start.md#step-2-call-init',
        'references/epic.md#epic-in-its-own-branch',
      ]) assert.ok(text.includes(`](${published}${target})`), target)
    }
    for (const [, href, anchor] of text.matchAll(/\]\(([^\s)#]+\.md)#([^\s)]+)\)/g)) {
      if (!href.startsWith('./') && !href.startsWith(published)) continue
      const path = href.startsWith('./') ? 'references/' + href.slice(2) : href.slice(published.length)
      assert.match(path, /^(?:start|references\/[\w.-]+)\.md$/)
      const headings = markdown(path === 'start.md' ? start : read(path)).headings
      const matches = headings.filter(h => h.name.toLowerCase().replace(/[^\w -]/g, '').replaceAll(' ', '-') === anchor)
      if (matches.length !== 1) broken.push(`${page} → ${path}#${anchor} (${matches.length} headings)`)
    }
  }
  assert.deepEqual(broken, [])
})

test('model page headings preserve the guide and the site sections', () => {
  for (const [page, title] of Object.entries({
    'project-model': 'Project model guide',
    scenarios: 'Scenario diagrams',
    roots: 'Repositories and roots',
    'model-search': 'Records reached through the model',
    'model-backfill': 'Backfill during onboarding and after setup',
  })) assert.ok(topic(page, title).length > title.length)
})

/** The text from a heading to the next heading of the same or a higher level. */
function section(text, heading) {
  const from = text.indexOf(`\n${heading}\n`)
  assert.ok(from >= 0, `no heading ${heading}`)
  const level = heading.match(/^#+/)[0].length
  const rest = text.slice(from + heading.length + 2)
  const next = rest.search(new RegExp(`^#{1,${level}} `, 'm'))
  return next < 0 ? rest : rest.slice(0, next)
}

/** The refusal codes the tool reference lists for `arch_submit`. */
function referenceCodes() {
  const submit = toolDetail('model', 'arch_submit')
  const list = submit.slice(submit.indexOf('The codes:'), submit.indexOf('A portion off the schema'))
  return [...list.matchAll(/`([a-z_]+)`/g)].map((m) => m[1])
}

/** Write-time refusal codes and their actions in model-refusals.md. */
function skillRefusals() {
  const refusals = topic('model-refusals', 'Refusals of a portion')
  // A row is `| `code` | when | action |`: the first cell names the code, the last holds the action.
  const rows = refusals.split('\n')
    .filter((line) => /^\| `[a-z_]+` \|/.test(line))
    .map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()))
  return new Map(rows.map((cells) => [cells[0].replace(/`/g, ''), cells.at(-1)]))
}

test('the conport skill names every write-time refusal of the model', () => {
  const codes = referenceCodes()
  // Fifteen codes of the entities, eight of the scenarios, four of the reviewer's report and three of
  // the root of an anchor.
  assert.equal(codes.length, 31, `the reference lists ${codes.length} codes: ${codes}`)
  const refusals = skillRefusals()
  for (const code of codes) {
    assert.ok(refusals.has(code), `the skill has no row for ${code}`)
    assert.notEqual(refusals.get(code), '', `the row of ${code} names no action`)
  }
  assert.deepEqual([...refusals.keys()].filter((code) => !codes.includes(code)), [],
    'the skill answers a refusal the reference does not list')
})

test('the tool reference tells what the server now infers, settles and hints', () => {
  const flat = (text) => text.replace(/\s+/g, ' ')
  const model = name => flat(toolDetail('model', name))
  const submit = model('arch_submit')
  assert.match(submit, /`inferred_owners` \(`\[\{part, owner, by\}\]`/)
  assert.match(submit, /`inferred` and `by`/)
  assert.match(model('arch_source'), /`"inferred": true` and `by`/)
  assert.match(model('arch_status'), /`no_living_source` — the number of the entities/)
  assert.match(model('arch_entity'), /`state_reason` — `no_living_source`/)
  assert.doesNotMatch(model('arch_sources'), /the document changed after the submission/)
  // Every edit of a document with a portion may carry the hint.
  for (const tool of ['update_document', 'update_block', 'insert_block', 'delete_block']) {
    assert.match(flat(toolDetail('documents', tool)), /`model_portion`/, tool)
  }
})

/** The numbered steps of the overlay's flow: number, title and text up to the next step. */
function overlaySteps() {
  const flow = read('references/superpowers-overlay.md').split('\n## The flow\n')[1].split('\n## ')[0]
  const heads = [...flow.matchAll(/^(\d+)\. \*\*(.+?)\.\*\*/gm)]
  return heads.map((head, i) => ({
    n: Number(head[1]),
    title: head[2],
    body: flow.slice(head.index, heads[i + 1]?.index),
  }))
}

test('the overlay submits the portion right after plan import', () => {
  const steps = overlaySteps()
  // The steps keep their numbers and titles: other texts name them.
  assert.deepEqual(steps.map((s) => `${s.n}. ${s.title}`), [
    '1. Brainstorming',
    '2. Spec review and gap hunt on the draft',
    '3. Approval',
    '4. Upload the spec, once',
    '5. Plan',
    '6. Execution',
    '7. Editing the plan during the work',
    '8. Finish',
  ])
  const plan = steps.find((s) => s.title === 'Plan').body
  const imported = plan.indexOf('plan import <draft> --spec doc-N')
  const portion = plan.indexOf('**Submit the portion of the spec.**')
  assert.ok(imported >= 0, 'the step Plan imports the plan')
  assert.ok(portion > imported, 'the portion is submitted after the plan import, in the same step')
  const submit = plan.slice(portion)
  assert.match(submit, /arch_submit\(project=<project>, portion=/)
  // The portion is reviewed before it is submitted, by the order the skill gives.
  const flat = submit.replace(/\s+/g, ' ')
  const submitted = flat.indexOf('arch_submit(')
  for (const step of ['*The review of a document portion*', 'npx -y conport@^0.23.0 arch review-input doc-N']) {
    const at = flat.indexOf(step)
    assert.ok(at >= 0, `the step has no ${step}`)
    assert.ok(at < submitted, `${step} comes after arch_submit(`)
  }
  assert.match(submit, /npx -y conport@\^0\.23\.0 arch submit /)
  assert.match(submit, /"source": "doc-N"/)
  // Nothing submits a portion before the plan is imported.
  for (const step of steps.slice(0, steps.findIndex((s) => s.title === 'Plan'))) {
    assert.doesNotMatch(step.body, /arch_submit|arch submit/, `step ${step.n} submits a portion`)
  }
  assert.doesNotMatch(plan.slice(0, imported), /arch_submit|arch submit/, 'a portion before the import')
})

/** The submission rules and examples in scenarios.md. */
const scenariosPart = () => topic('scenarios', 'Scenarios')

/** Every fenced `json` block of a text, parsed; a block inside a list item is indented. */
function jsonBlocks(text) {
  return [...text.matchAll(/^( *)```json\n([\s\S]*?)^\1```$/gm)].map((m) => JSON.parse(m[2]))
}

/** The `{kind: action}` rows of the skill's table of the model's debts. */
function skillDebts() {
  const debts = topic('model-debts', 'Debts of the model in init')
  const rows = debts.split('\n')
    .filter((line) => /^\| `[a-z_]+` \|/.test(line))
    .map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()))
  return new Map(rows.map((cells) => [cells[0].replace(/`/g, ''), cells.at(-1)]))
}

test('debt actions never fall back to ordinary submission', () => {
  const debts = topic('model-debts', 'Debts of the model in init').replace(/\s+/g, ' ')
  assert.match(debts, /before reading.*root.*null.*revision/i)
  assert.match(debts, /never retry.*arch_submit/i)
  assert.match(debts, /ordinary.*import.*edit.*merge/i)
})

test('the conport skill names both scenario debts and their actions', () => {
  const debts = skillDebts()
  // The actions are the server's own text, word for word.
  assert.equal(debts.get('step_without_relation'), 'Add the missing relation to the portion or correct the step.')
  assert.equal(debts.get('scenario_participant_gone'),
    'Correct the invalid participant at the document source position (current state for code), or the deleted scenario link, and resubmit; preserve valid earlier history.')
  // The tool reference lists the same kinds for `arch_status`, in the same order, and the number of the scenario.
  const status = toolDetail('model', 'arch_status')
  const kinds = status.slice(status.indexOf('`kind`'), status.indexOf('`subject`')).match(/[a-z]+(?:_[a-z]+)+|mismatch/g)
  assert.deepEqual(kinds, [...debts.keys()])
  assert.match(status, /`scenario_id`/)
  // The part Scenarios dismisses the step debt with a reason, by a record of the scenario.
  const record = jsonBlocks(scenariosPart()).flatMap((block) => block.dismissed ?? [])
    .find((d) => d.kind === 'step_without_relation')
  assert.ok(record, 'no dismissal of step_without_relation in the part Scenarios')
  assert.equal(record.subject, 'scenario')
  assert.ok(record.reason && record.name, 'the dismissal names the scenario and a reason')
})

test('scenarios_absence_vs_empty', () => {
  const part = scenariosPart()
  const [omitted, explicit] = jsonBlocks(part)
  assert.equal(Object.hasOwn(omitted, 'scenarios'), false)
  assert.deepEqual(explicit.scenarios, [])
  assert.deepEqual(explicit, { ...omitted, scenarios: [] })
  assert.equal(omitted.source, 'doc-N')
  assert.match(part.replace(/\s+/g, ' '), /No field `scenarios` in the portion: the scenarios of the source stay as they are\. An empty list deletes them\. A list replaces them as a whole\./)
})

test('the conport skill shows a portion with a scenario of each kind', () => {
  const portion = jsonBlocks(scenariosPart()).find((block) => Array.isArray(block.scenarios) && block.scenarios.length)
  assert.ok(portion, 'the part Scenarios has no portion with scenarios')
  const byKind = Object.fromEntries(portion.scenarios.map((s) => [s.kind, s]))
  assert.deepEqual(Object.keys(byKind).sort(), ['activity', 'sequence', 'states'])
  // A sequence with a request, a refusal and a retry.
  const sequence = byKind.sequence
  assert.ok(sequence.steps.some((s) => s.kind === 'call'), 'the sequence has no request')
  assert.ok(sequence.steps.some((s) => s.kind === 'reply'), 'the sequence has no reply')
  assert.ok(sequence.steps.some((s) => s.branch?.type === 'loop'), 'the sequence does not retry')
  // An outcome machine whose final states are the verdicts.
  const states = byKind.states
  assert.equal(states.states.filter((s) => s.initial).length, 1)
  assert.ok(states.states.filter((s) => s.final).length >= 2, 'the outcome has fewer than two verdicts')
  // An activity with a decision.
  const decision = byKind.activity.nodes.find((n) => n.kind === 'decision')
  assert.ok(decision, 'the activity has no decision')
  assert.ok(byKind.activity.transitions.filter((t) => t.from === decision.key && t.condition).length >= 2)
  // Every entity a scenario names is an entity of the portion.
  const names = new Set(portion.entities.map((e) => e.name))
  const named = [
    ...sequence.participants.map((p) => p.entity),
    ...sequence.steps.flatMap((s) => (s.via ? [s.via] : [])),
    states.subject,
    ...states.transitions.flatMap((t) => (t.performer ? [t.performer] : [])),
    ...byKind.activity.nodes.flatMap((n) => (n.performer ? [n.performer] : [])),
  ]
  assert.deepEqual(named.filter((name) => !names.has(name)), [])
  // The code portion carries a scenario grounded in an anchor, not in a block.
  const code = jsonBlocks(topic('model-code', 'A code portion for one unit'))[0]
  const anchored = (code.scenarios ?? []).find((s) => s.anchor)
  assert.ok(anchored, 'the code portion has no scenario with an anchor')
  assert.ok(['path', 'symbol'].includes(anchored.anchor.kind))
  assert.equal(anchored.block, undefined)
})

test('the scenario part points a missing kind to the agent-report section', () => {
  const part = scenariosPart()
  assert.match(part, /no (scenario )?kind fits[\s\S]{0,200}\*REPORTING TO THE SERVICE DEVELOPERS\*/i)
  // It points, it does not repeat the procedure.
  assert.doesNotMatch(part, /\[agent-report\]|gh issue|### Kind/)
  assert.ok(topic('service-reports', 'REPORTING TO THE SERVICE DEVELOPERS').includes('No scenario kind fits'))
})

test('the skill dismisses a whole-scenario finding for a missing kind in the review', () => {
  const part = scenariosPart()
  const record = jsonBlocks(part).flatMap((block) => block.review?.findings ?? []).find((f) => f.where === 'whole_scenario')
  assert.ok(record, 'no finding with where: "whole_scenario" in `review.findings`')
  assert.equal(record.subject, 'scenario')
  assert.equal(record.kind, 'missing')
  assert.equal(record.resolution, 'dismissed')
  assert.ok(record.evidence, 'the finding carries no evidence')
  assert.match(record.reason, /no scenario kind fits/i)
  // `dismissed` of a portion is for the debt of a step only.
  assert.deepEqual(jsonBlocks(part).flatMap((block) => block.dismissed ?? []).map((d) => d.kind)
    .filter((kind) => kind !== 'step_without_relation'), [])
})

test('the skill runs the reviewer before a document portion is submitted', () => {
  const model = topic('model-review', 'The review of a document portion').replace(/\s+/g, ' ')
  // The input directory, then the reviewer: a subagent, or a separate process by a ready command.
  assert.match(model, /npx -y conport@\^0\.17\.0 arch review-input doc-N --portion <draft> -o <dir>/)
  assert.match(model, /`conport:model-reviewer`/)
  assert.match(model, /npx -y conport@\^0\.17\.0 agent model-reviewer/)
  for (const command of ['claude -p', 'codex exec --sandbox read-only --output-last-message', 'cursor-agent -p']) {
    assert.ok(model.includes(command), `no ready command ${command}`)
  }
  // One recheck when something was fixed, then the portion goes with `review`.
  assert.match(model, /--findings <file>/)
  assert.match(model, /`recheck`/)
  // A run that fails is repeated once; then the portion goes without a review and the user is told.
  assert.match(model, /repeat the run once/i)
  assert.match(model, /never invent a report/i)
  assert.match(model, /tell the user/i)
  // A report belongs to one submission.
  assert.match(model, /read with `arch_source` and submitted back unchanged/)
  // The report read back, sent again, is refused by layer 1 with its own action, never "fix it by the schema".
  assert.match(model, /a portion sent back with it is\s+refused as `review_reused` — run the reviewer again, or submit the portion\s+without `review`/)
  for (const page of ['project-model', ...Object.keys(routes)]) {
    const text = read(`references/${page}.md`).replace(/\s+/g, ' ')
    assert.doesNotMatch(text, /sent back with it is\s+`portion_invalid`/, page)
    assert.doesNotMatch(text, /the ULID of its block in `blocks\.json`/, page)
    assert.doesNotMatch(text, /the class the finding belongs to/, page)
    assert.doesNotMatch(text, /A rule broken or a field left out is/, page)
  }
  // The file of `arch source -o` holds no `review`: sent back unreviewed, the portion owes the debt.
  assert.match(model, /`npx -y conport@\^0\.17\.0 arch source <source>` prints `review` the same way, but with `-o <file>` it writes the portion without `review`: that file submitted back without a new review is accepted, and the portion owes `unchecked_portion`/)
  // A dismissal holds while its evidence stands, so the evidence is carried over as the reviewer gave it.
  assert.match(model, /`evidence` exactly as the reviewer gave it/)
  // A ULID stands as the `ulid` of a block or of an item of a list block: reviewers cite item ULIDs too.
  assert.match(model, /while its evidence stands: the quote word for word in `document\.md`, or its ULID in `blocks\.json` as the `ulid` of a block or of an item of a block \(`attrs\.items\[\]\.ulid`\)/)
  assert.match(model, /comes back, the text of the document changed in that place: resolve it again/)
  // The example dismisses a finding the model rightly leaves out, not a true one.
  const example = jsonBlocks(topic('model-review', 'The review of a document portion'))
    .flatMap((block) => block.review?.findings ?? []).find((f) => f.resolution === 'dismissed')
  assert.ok(example, 'the review part shows no dismissed finding')
  assert.match(example.reason, /smaller than the model/)
  // The fields of `review` and the debt of a portion without one.
  for (const field of ['reviewer', 'model', 'findings', 'recheck', 'subject', 'kind', 'name', 'where', 'evidence', 'resolution', 'reason']) {
    assert.match(model, new RegExp('`' + field + '`'), field)
  }
  // Only the required fields are `review_malformed` when left out; the others take their defaults.
  assert.match(model, /so is a required field left out: `reviewer` and `model` of the report, `kind`, `name`, `evidence` and `resolution` of a finding\. Any other field left out takes its default: `findings` empty, `recheck` `false`, `subject` `entity`, `where` and `reason` empty/)
  assert.match(model, /`unchecked_portion`/)
})

test('the reviewer example distinguishes entity and scenario evidence', () => {
  const [answer] = jsonBlocks(topic('model-review', 'Review before submission'))
  assert.deepEqual(answer.findings.map(f => f.subject), ['entity', 'scenario'])
  assert.ok(answer.findings.every(f => f.evidence))
  assert.equal(answer.findings[0].where, '')
  assert.match(answer.findings[1].where, /whole_scenario/)
})

test('the skill tells to remove a debt dismissal record after it is accepted', () => {
  const part = scenariosPart().replace(/\s+/g, ' ')
  assert.match(part, /once the submission is accepted, remove the record from `dismissed`/i)
  assert.match(part, /only with a new reason/i)
})

/** The root selection and binding rules in roots.md. */
const rootsPart = () => topic('roots', 'Roots')

test('the model names code:<root>:<label> and arch check in every root', () => {
  const flat = (text) => text.replace(/\s+/g, ' ')
  const model = flat(topic('project-model', 'PROJECT MODEL'))
  // A source of code in a project with roots, its root unit and its parts.
  assert.match(model, /a part of the code \(`code:<label>`, as many labels as you need; `code:<root>:<label>` in a project of several roots — \*Roots\* below\)/)
  const roots = flat(rootsPart())
  for (const address of ['`code:<root>:<label>`', '`code:<root>:root`', '`code:<root>:<unit>.<part>`']) {
    assert.ok(roots.includes(address), `the part Roots does not name ${address}`)
  }
  assert.match(roots, /The project has roots …: set root in \.conport\.json/)
  assert.match(roots, /until then the CLI sends no code call/)
  assert.match(roots, /With `root` the debts of that root come first in `arch.debts`/)
  assert.match(roots, /`code:<label>` is refused there with `code_address_needs_root`/)
  // An anchor of a document portion names its root; one of a code portion takes the root of its source.
  const anchor = jsonBlocks(rootsPart()).flatMap((block) => block.entities ?? []).flatMap((e) => e.anchors ?? [])
    .find((a) => a.root)
  assert.ok(anchor, 'the part Roots shows no anchor with a root')
  assert.ok(['path', 'symbol'].includes(anchor.kind))
  assert.match(anchor.root, /^[a-z0-9][a-z0-9-]{0,31}$/)
  assert.match(roots, /an anchor `path` or `symbol` of a code portion takes the root of its source/i)
  assert.ok(model.includes('[Entities and relations](#entities-and-relations)'))
  const fields = flat(topic('project-model', 'Entities and relations'))
  assert.match(fields, /A `path` or `symbol` anchor may carry `root`/)
  // The check runs in the repository of every root, found by `root path`.
  assert.match(roots, /\*\*`arch check` runs in every root\*\*/)
  assert.ok(roots.includes('`npx -y conport@^0.17.0 arch check` in the repository of each root'), 'the part Roots does not run the check in each root')
  assert.ok(roots.includes('`npx -y conport@^0.17.0 root path <root>`'), 'the part Roots does not find a root by root path')
  const check = flat(topic('model-code', 'The anchor check'))
  assert.match(check, /checks the anchors of its own root only: run it in the repository of each root/)
  assert.match(check, /`git_passes`/)
  // The debts of a root name the root and carry it.
  const debts = flat(topic('model-debts', 'Debts of the model in init'))
  assert.match(debts, /a debt carries `root`/)
  assert.match(debts, /The subject of `check_stale` of a root is `<handle>:<root>`/)
})

test('the Roots part answers each refusal of the roots with one action', () => {
  const rows = new Map(rootsPart().split('\n')
    .filter((line) => /^\| `[a-z_]+` \|/.test(line))
    .map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()))
    .map((cells) => [cells[0].replace(/`/g, ''), cells.at(-1)]))
  // Root calls use the CLI form of the action, unlike the anchor refusals.
  assert.deepEqual(Object.fromEntries(rows), {
    root_not_found: "Add the root on the user's word: `npx -y conport@^0.17.0 root add <root>` in the repository of that root.",
    root_required: "Pass `root`; from the CLI, update it: `npx -y conport@^0.17.0` passes `root` of `.conport.json`.",
    code_address_needs_root: "Address the source as `code:<root>:<label>`, by the full addresses the message names.",
    root_repo_mismatch: "Set `root` in `.conport.json` to the root of this repository the message names; a repository bound to no root is a new root (`npx -y conport@^0.17.0 root add <root>`).",
    root_adopt_required: "Show the user the labels and anchors it would name, and on their word repeat with `--adopt` (`adopt: true`).",
    root_in_use: "Withdraw the listed portions and clear the root of the listed tasks (`root: \"none\"`), then remove the root.",
    root_exists: "Take another name.",
    invalid_root_name: "Name the root with lowercase Latin letters, digits and hyphens, starting with a letter or a digit, up to 32 characters, not `none`.",
    invalid_fingerprint: "Send the smallest root commit of the repository (`git rev-list --max-parents=0 HEAD`), or no `fingerprint`.",
    root_on_epic: "Set the root on the epic's child tasks.",
    root_path_unknown: "Write the path of the root into `roots` of `.conport.local.json`.",
  })
  // The refusals of the server's roots and the one of `conport root path`.
  for (const code of [
    'root_not_found', 'root_required', 'code_address_needs_root', 'root_repo_mismatch', 'root_adopt_required',
    'root_in_use', 'root_exists', 'invalid_root_name', 'invalid_fingerprint', 'root_on_epic', 'root_path_unknown',
  ]) {
    assert.ok(rows.has(code), `the part Roots has no row for ${code}`)
    assert.notEqual(rows.get(code), '', `the row of ${code} names no action`)
  }
  // The name rule is the server's: a letter or a digit first.
  assert.match(rows.get('invalid_root_name'), /starting with a letter or a digit/)
  const flat = rootsPart().replace(/\s+/g, ' ')
  assert.match(flat, /Its name is made of lowercase Latin letters, digits and `-`, starting with a letter or a digit/)
  // Two repositories of one history share a fingerprint: the second one goes without it.
  assert.match(flat, /`root add <root> --no-fingerprint` \(`no_fingerprint: true` of `add_project_root`\)/)
  // A refusal of a write of the model keeps its row in Refusals of a portion, not here.
  for (const code of ['anchor_root_missing', 'anchor_root_foreign']) {
    assert.ok(!rows.has(code), `the part Roots repeats ${code}`)
  }
})

test('the overlay keeps scenarios in the portion submitted right after plan import', () => {
  const plan = overlaySteps().find((s) => s.title === 'Plan').body
  const submit = plan.slice(plan.indexOf('**Submit the portion of the spec.**')).replace(/\s+/g, ' ')
  assert.match(submit, /`scenarios`/)
  assert.match(submit, /in the same portion/)
})
