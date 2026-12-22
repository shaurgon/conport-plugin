// The install pages say what the plugin ships and how Claude.ai is set up
// today: Claude Code's page counts the hooks of hooks.json and names each of
// their scripts, and the Claude.ai page puts the skills under Customize → Skills
// and signs the connector in with OAuth, with no caveat that it cannot.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sectionWith } from './support/changelog.mjs'
import { readSection } from './support/skill-routes.mjs'

const PLUGIN = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const read = (name) => readFileSync(join(PLUGIN, name), 'utf8')
const flat = (text) => text.split(/\s+/).join(' ')
const onboarding = 'api arch onboarding --project <project>'
const localCLI = 'Without a global install, run `npx -y conport@^0.17.0 ' + onboarding + '`.'

test('install_reference_directories', () => {
  for (const client of ['claude-code', 'claude-ai', 'codex', 'cursor', 'other-agents']) {
    const page = read('docs/install/' + client + '.md')
    assert.ok(page.includes('references/'), client)
  }
  const archives = readSection(read('docs/install/claude-ai.md'), '2. Skill — zip upload')
  for (const skill of ['conport', 'conport-roadmap']) {
    assert.ok(archives.includes(skill + '-skill.zip'))
    assert.ok(archives.includes('`' + skill + '/references/`'))
  }
  assert.ok(archives.includes('tools-*.md'))
  assert.ok(archives.includes('red-flags.md'))
  const updating = flat(readSection(read('docs/install/cursor.md'), 'Updating'))
  for (const skill of JSON.parse(read('.claude-plugin/plugin.json')).skills) {
    assert.ok(updating.includes('`skills/' + basename(skill) + '/`'), skill)
  }
  assert.match(updating, /Replace the whole .*?folder.*?references\//)
})

test('install_client_prefixes', () => {
  for (const [client, example] of Object.entries({
    'claude-code': 'mcp__plugin_conport_conport__init',
    'claude-ai': 'mcp__claude_ai_conport__init',
    codex: 'mcp__conport__init',
    cursor: 'mcp__conport__init',
    'other-agents': 'mcp__conport__init',
  })) {
    const section = client === 'other-agents' ? 'Optional: MCP' : 'Verify'
    const page = flat(readSection(read('docs/install/' + client + '.md'), section))
    assert.ok(page.includes(example), client)
    assert.match(page, /choose `init` by name/i, client)
    assert.match(page, /prefix (?:your|the) client shows/i, client)
  }
  const code = readSection(read('docs/install/claude-code.md'), 'Verify')
  assert.match(flat(code), /separate server.*?mcp__conport__init/)
})

test('install_cli_first_read', () => {
  const page = read('docs/install/other-agents.md')
  assert.ok(page.includes('npx skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap -a github-copilot'))
  const cli = readSection(page, '3. Use the CLI')
  assert.match(flat(cli), /at session start and after context loss/i)
  assert.ok(flat(cli).includes("If `offer` is true and a person is present, follow the skill's onboarding instructions"))
  const commands = [onboarding, 'api __schema', 'api tasks list --project <project>']
  assert.deepEqual(cli.match(/^conport .*$/gm)?.slice(0, 3), commands.map(command => 'conport ' + command))
  assert.deepEqual(cli.match(/^npx .*$/gm)?.slice(0, 3), [
    'npx -y conport@^0.17.0 api arch onboarding --project <project>',
    'npx -y conport@^0.17.0 api __schema',
    'npx -y conport@^0.17.0 api tasks list --project <project_name from .conport.json>',
  ])
  assert.ok(cli.includes('conport docs projects/skills/conport/references/<topic>'))
  assert.ok(cli.includes('conport docs projects/skills/conport-roadmap/references/red-flags'))
})

test('entry_transports', () => {
  const skill = read('skills/conport/SKILL.md')
  const first = flat(readSection(skill, 'FIRST ACTION OF THE SESSION'))
  const description = skill.split('\n---\n')[0]
  assert.match(description, /With MCP, call ConPort init at session start and after context loss\. With the CLI alone, read project onboarding first\./)
  assert.match(flat(skill), /For `task-N` in a repository with `\.conport\.json`, open \*\*conport\*\* first, then \*\*conport-roadmap\*\*/)
  assert.doesNotMatch(skill, /Must run init|Without init/)
  assert.ok(first.includes('After context compaction or clearing, or if you cannot see the result of init for this project, call ConPort init before responding.'))
  assert.match(first, /CLI alone.*?after context loss.*?conport api arch onboarding --project <project>/)
  const step = flat(readSection(skill, 'Step 1: Determine the project name'))
  assert.ok(step.includes('`conport ' + onboarding + '`. ' + localCLI))
  const roadmap = read('skills/conport-roadmap/SKILL.md').split('\n---\n')[0]
  assert.match(roadmap, /prepare or merge a branch for a milestone after a release point/)
  assert.match(roadmap, /restore milestone order after context loss/)
  assert.match(roadmap, /task-N .*?open conport first/)
})

test('prefix_by_name', () => {
  const index = read('skills/conport/references/command_list.md')
  for (const section of [
    readSection(read('skills/conport/SKILL.md'), 'MCP Prefix'),
    readSection(index, 'Call format'),
  ]) {
    assert.match(flat(section), /Choose the tool by name on the connected .*?prefix your client shows/)
    assert.match(flat(section), /Claude Code CLI.*?separate server/)
    assert.deepEqual(section.split('\n').filter(line => line.startsWith('| **')), [
      '| **Claude Code plugin** | `mcp__plugin_conport_conport__` |',
      '| **Claude Code CLI** | `mcp__conport__` |',
      '| **Codex** | `mcp__conport__` |',
      '| **Cursor** | `mcp__conport__` |',
      '| **Claude.ai Chat** | `mcp__claude_ai_conport__` |',
      '| **CLI without MCP** | No prefix or `init`. Read `conport ' + onboarding + '` first. ' + localCLI + ' |',
    ])
  }
  const quick = readSection(index, 'Quick Reference')
  assert.ok(quick.includes('[Call format](#call-format)'))
  assert.doesNotMatch(quick, /mcp__/)
})

test('routine_routes', () => {
  const routine = read('skills/conport-routine/SKILL.md')
  assert.doesNotMatch(routine, /mcp__/)
  assert.ok(routine.includes('[MCP Prefix](https://conport.app/docs/projects/skills/conport/start.md#mcp-prefix)'))
  assert.ok(routine.includes('Before selecting tasks, read `references/routines.md`'))
  assert.ok(routine.includes('https://conport.app/docs/projects/skills/conport-routine/references/routines.md'))
})

function hookHandlers() {
  const { hooks } = JSON.parse(read('hooks/hooks.json'))
  const handlers = Object.values(hooks).flatMap((groups) => groups.flatMap((group) => group.hooks))
  return { events: Object.keys(hooks).length, handlers }
}

test('the Claude Code page counts the hooks of hooks.json and their events', () => {
  const { events, handlers } = hookHandlers()
  const page = flat(read('docs/install/claude-code.md'))
  assert.ok(page.includes(`${handlers.length} hooks on ${events} events`), `claude-code.md does not say "${handlers.length} hooks on ${events} events"`)
})

test('the Claude Code page names the script of every hook', () => {
  const page = read('docs/install/claude-code.md')
  const missing = hookHandlers()
    .handlers.map((hook) => basename(hook.command.split(' ').at(-1)))
    .filter((script) => !page.includes(`\`${script}\``))
  assert.deepEqual(missing, [])
})

const SKILL_PAGES = ['docs/install/claude-ai.md', '.github/workflows/build-skill-zips.yml']

for (const name of SKILL_PAGES) {
  test(`${name} puts the skills under Customize → Skills`, () => {
    const page = read(name)
    assert.doesNotMatch(page, /Features → Skills/)
    assert.match(page, /Customize → Skills/)
  })
}

test('the Claude.ai page signs the connector in with OAuth and keeps no caveat that it cannot', () => {
  const page = flat(read('docs/install/claude-ai.md'))
  assert.doesNotMatch(page, /Auth caveat|Until we ship OAuth|once OAuth is live|fail at the sign-in step/)
  assert.match(page, /Customize → Connectors/)
  assert.match(page, /signs in with OAuth/)
})

test('the Claude.ai page walks both Continue steps and names the organization policy of code execution', () => {
  const page = flat(read('docs/install/claude-ai.md'))
  assert.equal(page.match(/\*\*Continue\*\*/g)?.length, 2)
  assert.match(page, /Organization settings → Plugins & skills → Policy/)
})

test('the Cursor page finds the server under Customize, not a Settings → MCP panel', () => {
  const page = flat(read('docs/install/cursor.md'))
  assert.doesNotMatch(page, /Settings → MCP|MCP panel/)
  assert.match(page, /Under \*\*Customize\*\* in the sidebar the `conport` server/)
})

test('the Codex page installs the plugin, signs in and does not depend on the hook', () => {
  const page = read('docs/install/codex.md')
  const commands = [...page.matchAll(/^(?:codex|npx) .*$/gm)].map((m) => m[0])
  assert.deepEqual(commands, [
    'codex plugin marketplace add shaurgon/conport-plugin',
    'codex plugin add conport@conport-plugin',
    'codex mcp login conport',
    'codex mcp add conport --url https://api.conport.app/mcp/ --bearer-token-env-var CONPORT_API_KEY',
    'codex plugin marketplace upgrade',
    'codex plugin add conport@conport-plugin',
    'npx skills add shaurgon/conport-plugin --skill conport --skill conport-roadmap -a codex',
  ])
  const skills = JSON.parse(read('.claude-plugin/plugin.json')).skills.map((path) => `\`${basename(path)}\``)
  const install = readSection(page, '1. Install the plugin')
  for (const skill of skills) assert.ok(install.includes(skill), skill)
  assert.match(flat(install), /Remove old copies of the skills.*`~\/\.agents\/skills\/`/)
  const hook = flat(readSection(page, '3. Trust the hook (optional)'))
  assert.match(hook, /only after you have reviewed it.*`\/hooks`/)
  assert.match(hook, /Everything works without the hook too/)
  assert.match(flat(readSection(page, 'Updating')), /until you review it again in `\/hooks`/)
  assert.ok(read('docs/install/other-agents.md').includes('[codex.md](./codex.md)'))
})

// The client has a session-start hook of its own; it is our package that ships none for it.
test('the Cursor page gives the new name of the client and does not deny its hooks', () => {
  const page = flat(read('docs/install/cursor.md'))
  assert.match(page, /^# Grok Build \(formerly Cursor\) /)
  assert.doesNotMatch(page, /has no session-start hook/)
  assert.match(page, /Our package ships no hook for Cursor/)
})

test('the changelog tells the install pages were brought up to the product', () => {
  sectionWith(read('skills/conport/CHANGELOG.md'), 'The install pages match the product again.')
})
