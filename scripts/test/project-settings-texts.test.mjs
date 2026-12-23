// The shipped texts name the project's settings file, `.conport.json` at the
// root of the repository, as the place of the project: no recipe runs with
// `$CONPORT_PROJECT_NAME`, no install page sets the project in
// `.claude/settings.local.json`, a plan's sidecar is never called by the bare
// name of the settings file, and the CLI recipes of the install pages, the
// agents guide and the plugin's other skills ask npx for the release that
// reads the file.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bridgeTopic, readSection, resolveTopic } from './support/skill-routes.mjs'

const PLUGIN = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
// A path inside the plugin with `/` between its parts on every platform, as the tests name it.
const pluginPath = (path) => relative(PLUGIN, path).split(sep).join('/')

function files(dir, keep) {
  const found = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...files(path, keep))
    else if (keep(pluginPath(path))) found.push(path)
  }
  return found.sort()
}

function text(name) {
  return readFileSync(join(PLUGIN, name), 'utf8')
}

// Every Markdown file of the plugin. A changelog entry describes the release it
// belongs to, so CHANGELOG.md is history, not a recipe.
const SHIPPED = files(PLUGIN, (name) => name.endsWith('.md') && !name.endsWith('CHANGELOG.md')).map((path) =>
  pluginPath(path),
)

const BRIDGE = SHIPPED.filter(name => name.startsWith('skills/superpowers-conport/'))

const INSTALL_PAGES = [
  'INSTALL.md',
  'README.md',
  'docs/install/claude-code.md',
  'docs/install/codex.md',
  'docs/install/cursor.md',
  'docs/install/other-agents.md',
  'docs/install/claude-ai.md',
]

// The texts this change rewrote: the install pages, the agents guide, the
// plugin's skills other than `conport` and the Claude.ai advisor page.
const REWRITTEN = [
  ...INSTALL_PAGES,
  'docs/agents.md',
  'docs/use-cases/claude-ai-advisor-mode.md',
  'skills/conport-routine/SKILL.md',
  ...BRIDGE,
]

test('no shipped text runs a recipe with $CONPORT_PROJECT_NAME', () => {
  assert.ok(SHIPPED.includes('INSTALL.md') && SHIPPED.includes('skills/conport/SKILL.md'), `read: ${SHIPPED}`)
  const hits = []
  for (const name of SHIPPED) {
    for (const found of text(name).matchAll(/\$\{?CONPORT_PROJECT_NAME\b\}?/g)) hits.push(`${name}: ${found[0]}`)
  }
  assert.deepEqual(hits, [])
})

test('the install pages name .conport.json', () => {
  for (const name of INSTALL_PAGES) {
    assert.ok(text(name).includes('`.conport.json`'), `${name} does not name .conport.json`)
  }
  for (const name of ['INSTALL.md', 'docs/install/claude-code.md', 'docs/install/codex.md', 'docs/install/cursor.md', 'docs/install/other-agents.md']) {
    const body = text(name)
    assert.ok(body.includes('"project_name": "<project>"'), `${name} shows no .conport.json with project_name`)
    assert.ok(body.includes('"$schema": "https://conport.app/schema/conport.json"'), `${name} shows no $schema`)
    assert.ok(body.includes('`.conport.local.json`'), `${name} does not name the personal file`)
    assert.ok(
      body.includes('https://conport.app/docs/projects/project-settings.md'),
      `${name} does not send the old places to the move document`,
    )
  }
})

// The old switch is no longer read: a paragraph that names it says so, and none
// says it is read again.
function readsOldSwitch(paragraph) {
  const flat = paragraph.replace(/\s+/g, ' ')
  // A later step can refer to the old switch without repeating the file name.
  if (/\bcounts as `?plugins\.superpowers\b/i.test(flat)) return true
  return flat.includes('.superpowers/config.json') &&
    (!/no longer read/.test(flat) || /still read|read only while|is read again|falls back/.test(flat))
}

test('no shipped text reads the overlay switch from .superpowers/config.json', () => {
  // The rule itself: an old place that is said to be read is caught, however it is called.
  assert.ok(readsOldSwitch('The old place `.superpowers/config.json` is still read.'))
  assert.ok(readsOldSwitch('The old switch of step 6 counts as\n   `plugins.superpowers`.'))
  assert.ok(readsOldSwitch('`.superpowers/config.json` is no longer read; the old place is still read\nwhile no key is set.'))
  assert.ok(!readsOldSwitch('The old switch `.superpowers/config.json` is no longer read.'))
  assert.ok(SHIPPED.includes('skills/conport/references/settings.md'))
  const hits = []
  for (const name of SHIPPED) {
    for (const paragraph of text(name).split(/\n\s*\n/)) {
      if (readsOldSwitch(paragraph)) hits.push(`${name}: ${paragraph.trim().slice(0, 120)}`)
    }
  }
  assert.deepEqual(hits, [])
})

test('no install page sets the project in settings.local.json', () => {
  const hits = []
  for (const name of [...INSTALL_PAGES, 'docs/use-cases/claude-ai-advisor-mode.md']) {
    const body = text(name)
    for (const form of [/"CONPORT_PROJECT_NAME"\s*:/g, /export CONPORT_PROJECT_NAME\b/g, /Set CONPORT_PROJECT_NAME\b/g]) {
      for (const found of body.matchAll(form)) hits.push(`${name}: ${found[0]}`)
    }
  }
  assert.deepEqual(hits, [])
})

// A bare `.conport.json` names the settings file; a sidecar is `<file>.conport.json`.
const BARE = /(^|[^\w>.-])\.conport\.json/
const SETTINGS_WORDS = ['project_name', 'plugins.superpowers', 'units', '.conport.local.json']

test('migration and rollback link to the original overlay file', () => {
  const settings = text('skills/conport/' + resolveTopic(text('skills/conport/SKILL.md'), 'settings').path)
  const heading = 'The old places are not read'
  const old = readSection(settings, heading).replace(/\s+/g, ' ')
  assert.ok(old.includes('The flag `conport.superpowers` of `.superpowers/config.json` is no longer read'))
  const link = '[old overlay file](#' + heading.toLowerCase().replaceAll(' ', '-') + ')'
  const when = readSection(settings, 'When to move')
  assert.ok(when.includes('looks at the root:\n\n- no `.conport.json`'))
  assert.ok(when.includes('the key `conport` in\n  the ' + link))
  assert.ok(when.includes('[Steps](#steps)') && when.includes('[Remove the old places](#remove-the-old-places)'))
  const steps = readSection(settings, 'Steps')
  assert.ok(steps.includes('`conport.superpowers` from the ' + link))
  assert.ok(steps.includes('in the ' + link + ' — the key `conport`'))
  assert.ok(readSection(settings, 'Roll back').includes('the key `conport` back into the ' + link))
  assert.doesNotMatch(settings, /The old flag is no longer read|Keep other settings intact/)
})

test('settings preserve the file schema and the migration steps', () => {
  const settings = text('skills/conport/' + resolveTopic(text('skills/conport/SKILL.md'), 'settings').path)
  const keys = readSection(settings, 'Keys')
  const example = JSON.parse(keys.split('```json\n')[1].split('```')[0])
  assert.deepEqual(example.arch.ignore, [
    '**/fixtures/', { path: 'db/migrations/**', reason: 'SQL migrations are no entities of the model' },
  ])
  for (const key of ['$schema', 'project_name', 'plugins.superpowers', 'plugins.codegraph',
    'arch.ignore', 'arch.git', 'units', 'root', 'roots']) {
    assert.ok(keys.includes('| `' + key + '` |'), key)
  }
  const move = readSection(settings, 'Move settings to .conport.json')
  assert.match(move, /shell and access to the repository/)
  assert.match(move, /say that you have not run it/)
  assert.match(move, /never with shell commands/)
  assert.ok(move.includes('https://conport.app/docs/projects/project-settings.md'))
  const steps = readSection(move, 'Steps').replace(/\s+/g, ' ')
  assert.match(steps, /sources name different projects, ask the user; do not choose yourself/)
  assert.match(steps, /`!\/` immediately followed by `\.conport\.json` on the same line/)
  assert.match(steps, /Offer the user a commit;.*do not commit yourself/)
  assert.match(readSection(settings, 'Remove the old places'), /ask the user whether to keep it on/)
  assert.match(readSection(settings, 'Roll back'), /`git revert` the commit of the move/)
})

test('a plan sidecar is named <file>.conport.json', () => {
  // Anything glued to `.conport.json` is a placeholder of the plan's path; a
  // lone `<` opens a list of sources (`<.conport.json | … >`), not a path.
  const glued = []
  for (const name of SHIPPED) {
    for (const found of text(name).matchAll(/([^\s`'"(*]+)\.conport\.json/g)) {
      if (found[1] !== '<' && !/^<[a-z_]+>$/.test(found[1])) glued.push(`${name}: ${found[0]}`)
    }
  }
  assert.deepEqual(glued, [])
  // Where a text speaks of a sidecar, a bare `.conport.json` in the same
  // paragraph is the settings file, said so by one of its keys.
  const unclear = []
  for (const name of ['README.md', 'docs/agents.md', ...BRIDGE]) {
    for (const paragraph of text(name).split(/\n\s*\n/)) {
      if (BARE.test(paragraph) && !SETTINGS_WORDS.some((word) => paragraph.includes(word))) {
        unclear.push(`${name}: ${paragraph.trim().slice(0, 120)}`)
      }
    }
  }
  assert.deepEqual(unclear, [])
  assert.ok(
    text('README.md').includes('audits a pulled plan through its `<file>.conport.json`'),
    'the README calls the sidecar by the name of the settings file',
  )
})

test('finish compares the sidecar with the project of the settings, not with the variable', () => {
  const finish = readSection(bridgeTopic('finish'), 'Mode: finish')
  const sources = readSection(finish, 'Sources')
  assert.match(sources, /проект в <plan_path>\.conport\.json: <sidecar project>; проект настроек: <name> \(<source>\)/)
  assert.match(sources, /Сделай сейчас: укажи <sidecar project> в project_name файла <settings file>, открой новую сессию для <sidecar project> и в ней повтори finish\./)
  assert.doesNotMatch(finish, /CONPORT_PROJECT_NAME: <name>/)
  assert.doesNotMatch(finish, /в CONPORT_PROJECT_NAME/)
  const resolve = readSection(bridgeTopic('import'), '1. Resolve ConPort project')
  assert.match(resolve, /`project_name` of `\.conport\.json`/)
  assert.match(resolve, /`\.conport\.local\.json` over it/)
  assert.match(resolve, /`ConPort project:/)
})

const CLI_021 = new Set(['docs/install/claude-code.md'])
const CLI_022 = new Set(['README.md', 'docs/agents.md', ...BRIDGE])

test('every npx conport recipe names the CLI range required by its guide', () => {
  const wrong = []
  let seen = 0
  for (const name of REWRITTEN) {
    const expected = CLI_022.has(name) || CLI_021.has(name) ? 'npx -y conport@^0.23.0' : 'npx -y conport@^0.17.0'
    const body = text(name)
    for (const found of body.matchAll(/npx(?: -y)? conport(?![\w-])(?:@[^\s`'"]+)?/g)) {
      seen += 1
      // The search of the docs by words comes with 0.24.0.
      if (body.startsWith(' docs --search', found.index + found[0].length)) {
        if (found[0] !== 'npx -y conport@^0.24.0') wrong.push(`${name}: ${found[0]} docs --search`)
        continue
      }
      if (found[0] !== expected) wrong.push(`${name}: ${found[0]}`)
    }
  }
  assert.ok(seen > 0, 'no npx conport recipe was read')
  assert.deepEqual(wrong, [])
  const recipe = 'npx -y conport@^0.17.0 api tasks list --project <project_name from .conport.json>'
  for (const name of ['INSTALL.md', 'docs/install/other-agents.md']) {
    assert.ok(text(name).includes(recipe), `${name} does not show ${recipe}`)
  }
})
