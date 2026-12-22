import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bridgeTopic, markdown, readSection, resolveTopic } from './support/skill-routes.mjs'
import { checkBody } from './support/skill-body.mjs'

const root = new URL('../../skills/superpowers-conport/', import.meta.url)
const read = url => readFileSync(url, 'utf8')
const flat = text => text.replace(/\s+/g, ' ')

const start = read(new URL('SKILL.md', root))
const overlay = () => readSection(bridgeTopic('Overlay mode'), 'Overlay mode')
const flow = () => readSection(bridgeTopic('import'), 'Flow')
const finish = () => readSection(bridgeTopic('finish'), 'Mode: finish')

test('bridge entry selects the mode and write boundary before the first action', () => {
  checkBody('superpowers-conport', Buffer.from(start))
  const mode = flat(readSection(start, 'Overlay mode'))
  assert.match(mode, /Before any call or edit, check `plugins.superpowers`/)
  assert.match(mode, /Neither mode calls `init` or creates a project/)
  assert.match(mode, /print only the CLI command with the original project and team/)
  assert.match(mode, /No ConPort call, file edit or anchor/)
  assert.match(mode, /Keep the full plan in git/)
  const audit = flat(readSection(start, 'Mode: finish'))
  assert.match(audit, /Read only\. Never call `init`, write to ConPort or edit files/)
  assert.match(audit, /even if the overlay has changed/)
  assert.match(audit, /Read the sidecar before any ConPort call/)
  assert.match(audit, /lacks `epic_id`, report RELEASE BLOCKED with the pull command and stop/)
  assert.match(audit, /RELEASE BLOCKED and stop before querying ConPort/)
  assert.doesNotMatch(start, /mcp__conport__\w+\(/)
  assert.match(audit, /Never run the prescription/)
  assert.match(flat(readSection(start, 'File import')), /After step 4, complete step 4\.5 before step 5/)
  assert.match(flat(readSection(start, 'Post-write verification (Claude.ai quirk)')), /compare the text and any result hash.*Never resend the old payload/)
  const routes = flat(readSection(start, 'References'))
  assert.ok(routes.includes('Read the installed reference for the topic. Without that file, open its published copy.'))
  assert.ok(routes.includes('If neither copy is available, ask for the missing text before any dependent write.'))
})

test('overlay import only prints the command with the original project and team', () => {
  const mode = overlay()
  const answer = mode.slice(mode.indexOf('**`import`'), mode.indexOf('**`finish`'))
  assert.match(flat(answer), /writes nothing\*\* — no ConPort call, no file edit, no anchor/)
  assert.match(flat(answer), /Use the supplied project before the local settings/)
  assert.match(flat(answer), /project part in `-p` and the team in `--team-id`, preserving an explicit team flag/)
  assert.match(flat(answer), /Never automatically replay the command\. Stop before step 1, including `init`/)
  assert.match(answer, /`spec_required`/)
  const [team, project] = 'sample/team project'.split('/')
  const command = answer.match(/^npx .*$/gm)
  assert.equal(command.length, 1)
  assert.equal(command[0].replace('-p <project>', "-p '" + project + "'")
    .replace('[--team-id <team>]', "--team-id '" + team + "'"),
    "npx -y conport@^0.23.0 plan import <plan> --spec doc-N --milestone <id> -p 'team project' --team-id 'sample'")
})

test('file import verifies the pair before writing and keeps the plan in git', () => {
  const inputs = flat(readSection(start, 'Inputs'))
  assert.match(inputs, /missing or ambiguous pair, a contradictory reference or a failed identity check, write nothing/)
  assert.match(inputs, /explicitly requests just the design, read `<spec_path>` and run steps 1, 2 and 6 only/)
  const page = flow()
  const context = flat(readSection(page, '1. Resolve ConPort project'))
  assert.match(context, /Neither `import` nor `finish` calls `init`/)
  assert.match(context, /Keep any team prefix\. Never infer a project from the directory/)
  const spec = flat(readSection(page, '2. Import spec doc'))
  assert.match(spec, /Require `doc_type='spec'` and check the title and raw body against the design/)
  assert.match(spec, /unresolved identity, stop with the message in \*\*Inputs\*\* before any amendment, task or file edit/)
  const tasks = flat(readSection(page, '4. Import plan as epic + tasks'))
  assert.match(tasks, /Keep the full plan in git/)
  assert.match(tasks, /never a second epic/)
  assert.match(tasks, /outside fenced code equal to `kind: bug`/)
  assert.match(tasks, /make Final review require every other task/)
  assert.match(readSection(page, '5. Link spec → epic'), /both `doc_id` and `epic_id` verified, add the link only if missing/)
})

test('step 4 requires the complete step 4.5 before step 5', () => {
  const page = flow()
  const step = readSection(page, '4. Import plan as epic + tasks')
  const link = step.match(/After step 4, read and complete \[step 4\.5\]\((\.\/execution-contract\.md)\) before step 5\./)
  assert.ok(link && link.index > step.indexOf('Verify each response echo'))
  assert.ok(page.indexOf(link[0]) < page.indexOf('### 5. Link spec → epic'))
  const file = new URL(link[1], new URL(resolveTopic(start, 'import').path, root))
  assert.equal(file.href, new URL(resolveTopic(start, 'step 4.5').path, root).href)
  const contract = readSection(bridgeTopic('step 4.5'), '4.5 Write the execution contract back into the plan')
  assert.match(flat(contract), /write nothing at all in this step, neither block/)
  assert.match(contract, /Both blocks are written with the Edit tool/)
  assert.deepEqual(markdown(contract).fences.map(({ start }) => contract.slice(start).split('\n')[1]), [
    '### Task <N+1>: ConPort finish', '<!-- conport-contract -->',
    '  Call add_task(project=<project>, parent_task_id=<epic_id>, title=<title>,',
    '- Roots: (root, branch, base) — (backend, epic-<epic_id>, its base), (web, epic-<epic_id>, its base).',
  ])
})

test('anchor detection and stripping remain reachable beside the cheat sheet', () => {
  const page = bridgeTopic('anchors')
  const patterns = readSection(page, 'Regex patterns')
  assert.match(patterns, /immediately following/)
  assert.ok(patterns.includes('[step 4.5](./execution-contract.md)'))
  assert.match(readSection(page, 'Strip before ConPort write'), /removes all five anchor types/)
  assert.match(flat(readSection(page, 'Anchor handling cheat sheet')), /same masking applies to the `### Task N:` split/)
})

test('direct entry links reach local reference pages with an H1', () => {
  for (const [signal, dependencies] of Object.entries({
    'Overlay mode': ['import', 'finish'],
    import: ['overlay', 'anchor-format', 'execution-contract', 'finish'],
    'step 4.5': ['import', 'anchor-format'],
    finish: ['overlay', 'import'],
    anchors: ['execution-contract'],
  })) {
    const { path } = resolveTopic(start, signal)
    const body = bridgeTopic(signal)
    for (const name of dependencies) {
      const link = './' + name + '.md'
      assert.ok(body.includes('](' + link + ')'), path + ' → ' + link)
      const local = new URL(link, new URL(path, root))
      assert.ok(markdown(read(local)).headings.some(h => h.level === 1))
    }
  }
  assert.match(flat(flow()), /If neither copy is available, ask for the missing text before any dependent write/)
})

test('finish_outputs', () => {
  const mode = finish()
  assert.match(mode, /Makes no writes at all\*\* — not to ConPort, not to files/)
  const sources = readSection(mode, 'Sources')
  assert.match(sources, /`finish` never initializes a session or creates a project/)
  assert.deepEqual([...mode.matchAll(/mcp__conport__(\w+)/g)].map(m => m[1]), ['list_tasks', 'list_task_journal'])
  assert.match(flat(sources), /verdict is computed over the union of the pages/)
  const closed = sources.match(/status is not `(\w+)` \/ `(\w+)`/).slice(1)
  const routing = overlay()
  assert.match(routing, /picks its route by the input file, with the overlay on or off/)
  const routes = routing.split('\n').filter(line => line.startsWith('| ') && line.includes('route'))
  const outputs = markdown(mode).headings.filter(h => h.name.startsWith('Output — '))
  const cases = [
    { path: 'plan.md', epic: 7, status: 'PARKED', overlay: true },
    { path: 'plan.md', overlay: false },
    { path: '.superpowers/plans/draft.md', overlay: false },
    { path: 'custom.md', sidecar: { epic_id: 7 }, status: 'DONE', overlay: false },
  ]
  const outcomes = cases.map(input => {
    const row = routes.find(line => line.includes('has a sidecar') &&
      (input.sidecar || input.path.startsWith(line.match(/under `([^`]+)`/)[1]))) ??
      routes.find(line => line.startsWith(input.epic ? '| no sidecar,' : '| neither '))
    const route = row.split('|')[2].match(/(pulled|anchor) route/)[1]
    if (input.overlay && input.epic) assert.equal(route, 'anchor')
    if (!input.overlay && input.sidecar) assert.equal(route, 'pulled')
    const epic = route === 'pulled' ? input.sidecar?.epic_id : input.epic
    const reason = epic ? (closed.includes(input.status) ? '— READY' : 'открыто задач:')
      : route === 'pulled' ? 'файл <plan_path>.conport.json' : 'анкор conport-epic'
    const matches = outputs.filter(({ start, end }) => mode.slice(start, end).includes(reason))
    assert.equal(matches.length, 1)
    const report = readSection(mode, matches[0].name)
    assert.match(report, /\[superpowers-conport finish\]/)
    assert.match(report, /Сделай сейчас:/)
    if (!epic || !closed.includes(input.status)) assert.match(report, /RELEASE BLOCKED/)
    return matches[0].name.slice('Output — '.length)
  })
  assert.deepEqual(outcomes, ['blocked', 'no epic anchor', 'no sidecar', 'ready'])
  const degraded = readSection(mode, 'Degraded mode')
  assert.match(flat(degraded), /No ledger on disk .* → report from ConPort alone/)
  assert.match(degraded, /^  журнал: не найден$/m)
  assert.match(degraded, /^  все задачи закрыты; журнал: не найден — отложенные находки не проверены$/m)
})
