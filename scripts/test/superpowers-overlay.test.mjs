// The Superpowers overlay switch and the SessionStart notice that names its rules.
// overlayEnabled() reads plugins.superpowers of the project settings
// (.conport.json, .conport.local.json over it, the personal file of the main
// worktree when the current one has none); the old flag in
// `.superpowers/config.json` is no longer read. The SessionStart hook adds a
// short notice naming the rules file to additionalContext when the overlay is
// on, whether or not a ConPort project is configured. Every git repository
// is built under the OS temp dir, outside this repository.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve, win32 } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isolatedEnv } from './support/isolated.mjs'
import { bridgeTopic, readSection, resolveTopic } from './support/skill-routes.mjs'
import { overlayNotice, SHOWN_BYTES, START_CONTEXT_BUDGET } from './support/overlay-notice.mjs'

const SCRIPTS = dirname(dirname(fileURLToPath(import.meta.url)))
const RULES = join(SCRIPTS, '..', 'skills', 'conport', 'references', 'superpowers-overlay.md')
const require = createRequire(import.meta.url)
const {
  overlayEnabled, worktreeRoot, mainWorktreeRoot, overlaySwitch, OVERLAY_SOURCES, overlayNoticeText,
  START_CONTEXT_BUDGET: HOOK_BUDGET, startContext,
} = require(join(SCRIPTS, '_common.js'))

const ON = { plugins: { superpowers: true } }
const OLD_ON = { conport: { superpowers: true } }

// An environment free of git and ConPort variables a calling hook may have
// exported, with this repository forbidden as a settings root, so every git
// command and child script reads the repository it is pointed at.
const BASE_ENV = isolatedEnv()
function cleanEnv(extra = {}) {
  const env = {}
  for (const [k, v] of Object.entries(BASE_ENV)) {
    // The forbidden root and the stretched hook budgets of isolatedEnv stay.
    if (k.startsWith('CONPORT_') && k !== 'CONPORT_SETTINGS_FORBID_ROOT' && k !== 'CONPORT_HOOK_TIME_SCALE') continue
    if (k !== 'CLAUDE_PLUGIN_OPTION_API_KEY') env[k] = v
  }
  return { ...env, ...extra }
}

function git(dir, ...args) {
  const hooks = mkdtempSync(join(tmpdir(), 'conport-nohooks-'))
  try {
    return execFileSync('git', ['-C', dir, '-c', `core.hooksPath=${hooks}`, ...args], {
      env: cleanEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    })
  } finally {
    rmSync(hooks, { recursive: true, force: true })
  }
}

// The project settings file `name` at `root`.
function writeSettings(root, value, name = '.conport.json') {
  writeFileSync(join(root, name), typeof value === 'string' ? value : JSON.stringify(value))
}

// The personal settings file at `root`, ignored by git there.
function writeLocal(root, value) {
  writeFileSync(join(root, '.gitignore'), '.conport.local.json\n')
  writeSettings(root, value, '.conport.local.json')
}

// The old switch, which no release reads any more.
function writeOldSwitch(root, value) {
  mkdirSync(join(root, '.superpowers'), { recursive: true })
  writeFileSync(join(root, '.superpowers', 'config.json'),
    typeof value === 'string' ? value : JSON.stringify(value))
}

// A temp directory holding a repository with one commit at `<tmp>/main`.
function withRepo(fn) {
  const tmp = mkdtempSync(join(tmpdir(), 'conport-overlay-'))
  const main = join(tmp, 'main')
  mkdirSync(main)
  git(main, 'init', '-q')
  git(main, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false',
    'commit', '-q', '--allow-empty', '-m', 'init')
  return Promise.resolve()
    .then(() => fn({ tmp, main }))
    .finally(() => rmSync(tmp, { recursive: true, force: true }))
}

function addWorktree(main, tmp) {
  const wt = join(tmp, 'linked')
  git(main, 'worktree', 'add', '-q', '-b', 'linked', wt)
  return wt
}

// --- overlayEnabled / worktreeRoot -----------------------------------------

// git names the top level with forward slashes on Windows (`C:/…`); the root is
// only ever joined and resolved, so it is compared resolved.
test('worktreeRoot names the top level of the worktree, from a subdirectory too, on windows paths too', () => withRepo(({ main }) => {
  mkdirSync(join(main, 'sub', 'deep'), { recursive: true })
  assert.equal(resolve(worktreeRoot(main)), realpathSync(main))
  assert.equal(resolve(worktreeRoot(join(main, 'sub', 'deep'))), realpathSync(main))
}))

test('worktreeRoot is null outside git and for a missing directory', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'conport-nogit-'))
  try {
    assert.equal(worktreeRoot(tmp), null)
    assert.equal(worktreeRoot(join(tmp, 'absent')), null)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('the overlay is on when .conport.json at the worktree root sets it, also seen from a subdirectory', () => withRepo(({ main }) => {
  assert.equal(overlayEnabled(main), false)
  writeSettings(main, ON)
  mkdirSync(join(main, 'backend'))
  assert.equal(overlayEnabled(main), true)
  assert.equal(overlayEnabled(join(main, 'backend')), true)
}))

test('a linked worktree without a personal file of its own reads the one of the main worktree', () => withRepo(({ tmp, main }) => {
  const wt = addWorktree(main, tmp)
  assert.equal(overlayEnabled(wt), false)
  writeLocal(main, ON)
  assert.equal(overlayEnabled(wt), true)
  // A personal file in the linked worktree itself is read first.
  writeLocal(wt, { plugins: { superpowers: false } })
  assert.equal(overlayEnabled(wt), false)
}))

test('the old switch in .superpowers/config.json is not read, in the worktree or in the main one', () => withRepo(({ tmp, main }) => {
  const wt = addWorktree(main, tmp)
  writeOldSwitch(main, OLD_ON)
  writeOldSwitch(wt, OLD_ON)
  assert.equal(overlayEnabled(main), false)
  assert.equal(overlayEnabled(wt), false)
  // Beside a .conport.json without the key too.
  writeSettings(main, { project_name: 'prk7m2qx9d' })
  assert.equal(overlayEnabled(main), false)
  assert.deepEqual(overlaySwitch({ root: main, mainRoot: null, settings: { plugins: {} } }), { on: false, from: null })
}))

test('any value other than literal true leaves the overlay off', () => withRepo(({ main }) => {
  for (const value of [
    { plugins: { superpowers: 'yes' } },
    { plugins: { superpowers: 1 } },
    { plugins: { superpowers: false } },
    { plugins: { superpowers: null } },
    { plugins: true },
    { superpowers: true },
    OLD_ON,
  ]) {
    writeSettings(main, value)
    assert.equal(overlayEnabled(main), false, JSON.stringify(value))
  }
}))

test('a broken settings file leaves the overlay off without throwing', () => withRepo(({ main }) => {
  writeSettings(main, '{"plugins": {"superpowers": true')
  assert.equal(overlayEnabled(main), false)
  writeSettings(main, '')
  assert.equal(overlayEnabled(main), false)
}))

// A git older than 2.31 does not know `--path-format`: rev-parse echoes the
// unknown flag and prints the rest as it would without it. The stand-in drops
// the flag the same way and passes every other call to the real git.
function withOldGit(fn) {
  const bin = mkdtempSync(join(tmpdir(), 'conport-oldgit-'))
  const realGit = execFileSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
  writeFileSync(join(bin, 'git'), '#!/bin/sh\n' +
    'for a do\n  shift\n  case "$a" in --path-format=*) printf \'%s\\n\' "$a" ;; *) set -- "$@" "$a" ;; esac\ndone\n' +
    `exec '${realGit}' "$@"\n`)
  chmodSync(join(bin, 'git'), 0o755)
  const saved = process.env.PATH
  process.env.PATH = `${bin}:${saved}`
  try {
    return fn()
  } finally {
    process.env.PATH = saved
    rmSync(bin, { recursive: true, force: true })
  }
}

// The old git is a shell script, which Windows does not start without a shell.
const NO_SHELL_STAND_IN = process.platform === 'win32' &&
  'the old git stand-in is a shell script, which Windows does not start without a shell'
test('the main worktree is found from a relative common dir, without --path-format', { skip: NO_SHELL_STAND_IN }, () => withRepo(({ tmp, main }) => {
  mkdirSync(join(main, 'sub'))
  const wt = addWorktree(main, tmp)
  writeLocal(main, ON)
  withOldGit(() => {
    // From a subdirectory of the main worktree git names the common dir `../.git`.
    assert.equal(git(join(main, 'sub'), 'rev-parse', '--git-common-dir').trim(), join('..', '.git'))
    assert.equal(realpathSync(mainWorktreeRoot(join(main, 'sub'))), realpathSync(main))
    assert.equal(realpathSync(mainWorktreeRoot(wt)), realpathSync(main))
    assert.equal(overlayEnabled(wt), true)
  })
}))

test('outside git only the directory itself is read', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'conport-nogit-'))
  try {
    const child = join(tmp, 'child')
    mkdirSync(child)
    writeSettings(tmp, ON)
    assert.equal(overlayEnabled(tmp), true)
    assert.equal(overlayEnabled(child), false)
    assert.equal(overlayEnabled(join(tmp, 'absent')), false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

// --- SessionStart hook ------------------------------------------------------

// Fake ConPort API answering the conventions fetch; records each request.
async function startApi() {
  const api = { requests: [] }
  const server = createServer((req, res) => {
    api.requests.push(req.url)
    res.setHeader('content-type', 'application/json')
    res.end('{"deny":[]}')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  api.url = `http://127.0.0.1:${server.address().port}`
  api.close = () => new Promise((resolve) => server.close(resolve))
  return api
}

function runSessionStart({ stdin, cwd, env = {}, scripts = SCRIPTS }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(scripts, 'session-start.js')], {
      cwd, env: cleanEnv({ CONPORT_URL: 'http://127.0.0.1:9', ...env }),
    })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    child.on('error', reject)
    child.on('close', (code) => resolve({ code, out }))
    child.stdin.end(stdin)
  })
}

const rulesText = () => readFileSync(RULES, 'utf8')
const MOVE_LINE = 'ConPort settings are in the old places (conport in .superpowers/config.json): ' +
  'move them to .conport.json — https://conport.app/docs/projects/project-settings.md'

// The overlay notice is the agent's whole context and names the settings files
// as its source.
function assertInjected(out) {
  const parsed = JSON.parse(out)
  assert.equal(parsed.hookSpecificOutput.hookEventName, 'SessionStart')
  assert.equal(parsed.hookSpecificOutput.additionalContext, overlayNotice())
}

const injectsNoRules = (out) => !out || !(JSON.parse(out).hookSpecificOutput?.additionalContext ?? '').includes('ConPort Superpowers overlay: on')

test('the rules file ships with the visibility line and the versioned CLI', () => {
  const text = rulesText()
  assert.match(text, /\[CONPORT\] Superpowers overlay: on/)
  assert.match(text, /npx -y conport@\^0\.23\.0 plan import/)
  assert.match(text, /<!-- conport-pull-tail -->/)
  assert.doesNotMatch(text, /\b(decision|doc|task)-\d+/)
})

test('the spec is reviewed and gap-hunted as a draft, approved, then uploaded once', () => {
  const flow = rulesText().split('## The flow')[1].split('\n## ')[0]
  const steps = [...flow.matchAll(/^(\d+)\. \*\*([^*]+)\*\*/gm)]
  assert.deepEqual(steps.map((s) => Number(s[1])), steps.map((_, i) => i + 1), 'steps numbered 1..N')
  const texts = steps.map((s, n) => flow.slice(s.index, steps[n + 1]?.index ?? flow.length))
  const uploads = texts.filter((t) => /documents upload/.test(t))
  assert.equal(uploads.length, 1, 'exactly one step uploads the spec')
  for (const t of texts) {
    if (!/spec review|gap hunt/i.test(t)) continue
    assert.doesNotMatch(t, /ConPort document|doc-N|documents get/, `a review or gap hunt on the uploaded spec:\n${t}`)
  }
  const at = (re) => {
    const i = texts.findIndex((t) => re.test(t))
    assert.ok(i >= 0, `no step matches ${re}`)
    return i
  }
  const review = at(/conport:sdd-gap-hunter/)
  const approve = at(/approves the draft/)
  const upload = at(/documents upload <draft> --doc-type spec/)
  const plan = at(/plan import <draft> --spec doc-N/)
  assert.ok(review < approve && approve < upload && upload < plan, `order: ${[review, approve, upload, plan]}`)
  assert.match(texts[review], /\.superpowers\/drafts\/<date>-<topic>-design\.md/)
  assert.match(texts[review], /goal\s+as\s+the\s+user\s+stated\s+it/, 'the gap hunter gets the goal from the user, not from the draft')
})

// The cycle of a piece of work: an idea task before the design, the approved spec
// uploaded with the tag awaiting-plan and closing the idea, the epic created by
// the import of the plan.
test('an idea task comes before the design, the spec closes it with awaiting-plan, the plan import creates the epic', () => {
  const oneLine = (text) => text.replace(/\s+/g, ' ')
  const flow = rulesText().split('## The flow')[1].split('\n## ')[0]
  const steps = [...flow.matchAll(/^(\d+)\. \*\*([^*]+)\*\*/gm)]
  const step = (title) => {
    const n = steps.findIndex((s) => s[2].startsWith(title))
    assert.ok(n >= 0, `no step ${title}`)
    return oneLine(flow.slice(steps[n].index, steps[n + 1]?.index ?? flow.length))
  }

  const brainstorming = step('Brainstorming')
  assert.match(brainstorming, /one task \(`kind='task'`\)/)
  assert.match(brainstorming, /no epic yet/)
  assert.match(brainstorming, /the design needs none/)

  const upload = step('Upload the spec')
  assert.match(upload, /`npx -y conport@\^0\.23\.0 documents upload <draft> --doc-type spec --tags awaiting-plan`/)
  assert.match(upload, /link_items\(project=<project>, source_type='doc', source_id=N, target_type='task', target_id=<the idea task>, relationship='clarifies'\)/)
  assert.match(upload, /update_task\(project=<project>, task_id=<the idea task>, status='DONE', resolution=/)
  assert.match(upload, /close the idea task with a resolution naming the spec/)
  assert.match(upload, /Writing the plan means building right after it\. Plan and build now\?/)
  assert.match(upload, /the import of the plan creates the epic/)
  assert.doesNotMatch(upload, /kind='epic'/, 'no epic is created with the spec')
  assert.doesNotMatch(upload, /add_task\(/, 'no task is created with the spec')
  assert.doesNotMatch(upload, /no plan and no tasks is a normal state/i)
  assert.ok(upload.indexOf('documents upload') < upload.indexOf("relationship='clarifies'"), 'the link follows the upload')
  assert.ok(upload.indexOf("relationship='clarifies'") < upload.indexOf("status='DONE'"), 'the idea is closed after the link')
  assert.ok(upload.indexOf("status='DONE'") < upload.indexOf('Plan and build now?'), 'the question comes last')

  const plan = step('Plan')
  assert.match(plan, /`npx -y conport@\^0\.23\.0 plan import <draft> --spec doc-N --milestone <id>`/)
  assert.match(plan, /the import of the plan creates the epic/)
  assert.match(plan, /roadmap rules/)
  assert.match(plan, /`spec_has_epic`/)
  assert.match(plan, /`npx -y conport@\^0\.23\.0 plan import <draft> --spec doc-N --epic <id>`/, 'the epic of the former chain takes its plan by --epic')
  assert.ok(plan.indexOf('--milestone <id>`') < plan.indexOf('--epic <id>`'), 'the new epic comes first')
  assert.doesNotMatch(plan, /\[--epic <id>\]/, 'the epic of a designed plan is not optional')
})

test('the skill and the bridge follow the same cycle', () => {
  const oneLine = (text) => text.replace(/\s+/g, ' ')
  const planning = readSection(conportTopic('Planning'), 'Planning')
  const row = (re) => {
    const found = planning.split('\n').filter((l) => l.startsWith('|') && re.test(l))
    assert.equal(found.length, 1, `one Planning row matches ${re}, got ${found.length}`)
    return found[0]
  }
  assert.match(row(/^\| Work that needs a design/), /`add_task` \(`kind='task'`\).*no epic/)
  const spec = row(/^\| The spec is approved/)
  assert.match(spec, /--doc-type spec --tags awaiting-plan/)
  assert.match(spec, /`link_items`.*the idea task.*`relationship='clarifies'`/)
  assert.match(spec, /close the idea task with a resolution naming the spec/)
  assert.match(spec, /no epic/)
  assert.doesNotMatch(spec, /kind='epic'/)
  const planRow = row(/^\| The plan is approved/)
  assert.match(planRow, /plan import <draft> --spec doc-N --milestone <id>/)
  assert.match(planRow, /the import of the plan creates the epic/)

  // Every `plan import` the bridge prescribes with the overlay on for a plan with a spec
  // names the milestone of the epic it creates.
  const dir = join(SCRIPTS, '..', 'skills', 'superpowers-conport')
  let commands = 0
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!name.endsWith('.md')) continue
    const page = readFileSync(join(dir, name), 'utf8')
    for (const [cmd] of page.matchAll(/plan import [^`,\n]+? --spec doc-N\b[^`,\n]*/g)) {
      assert.match(cmd, / --milestone <id> -p <project> \[--team-id <team>\]$/, `${name}: ${cmd}`)
      commands++
    }
  }
  assert.ok(commands >= 4, `expected at least four plan import commands with a spec, found ${commands}`)
  const overlay = readSection(bridgeTopic('Overlay mode'), 'Overlay mode')
  assert.match(oneLine(overlay), /the import of the plan creates the epic/)
  // With the overlay off the bridge takes the epic the spec already has instead of a second one.
  const bridge = bridgeTopic('import')
  const epicStep = oneLine(readSection(bridge, '4. Import plan as epic + tasks').split('**Tasks:**')[0])
  assert.match(epicStep, /get_linked\(\{ project, item_type: 'doc', item_id: <doc_id>, relationship: 'clarifies', direction: 'outgoing', after: 0 \}\)/)
  assert.match(epicStep, /never a second epic/)
  assert.match(epicStep, /title and description stay as they are/)
  // A re-import through the anchor never rewrites the epic the spec made, and still
  // refreshes the epic the bridge made. The sign is the bridge's own `Full plan:` line:
  // the `clarifies` link cannot be it, because step 5 links every epic, the bridge's included.
  const step5 = oneLine(readSection(bridge, '5. Link spec → epic'))
  assert.match(step5, /relationship: 'clarifies'/, 'step 5 links the spec to every epic')
  const anchorFound = epicStep.slice(epicStep.indexOf('- Anchor found'), epicStep.indexOf('- Anchor not found'))
  assert.doesNotMatch(anchorFound, /get_linked/, 'the clarifies link step 5 writes cannot tell the spec epic from the bridge epic')
  assert.match(anchorFound, /get_task\(\{ project, task_id: <epic_id> \}\)/)
  assert.match(anchorFound, /description carries `Full plan: <plan_path>`: the bridge made this epic.*update_task\(\{ project, task_id: <epic_id>, title: <H1>, description: <short summary, ending with `See spec: doc-<doc_id>\. Full plan: <plan_path>\.`, ≤ 2000 chars> \}\)/)
  assert.match(anchorFound, /description carries no `Full plan: <plan_path>`: an epic of the earlier chain, made with its spec before this flow.*leave its title and description as they are; no `update_task` on the epic/)
  // The bridge's own epic carries the sign from its creation; the spec's epic never gets it.
  const created = epicStep.slice(epicStep.indexOf('- Anchor not found, and the spec has no epic'))
  assert.match(created, /add_task\(\{ project, title: <H1>, description: <short summary, ending with `See spec: doc-<doc_id>\. Full plan: <plan_path>\.`>, kind: 'epic'/)
  const specEpic = epicStep.slice(epicStep.indexOf('- Anchor not found, and the spec already clarifies an epic — one made with its spec before this flow'), epicStep.indexOf('- Anchor not found, and the spec has no epic'))
  assert.match(specEpic, /title and description stay as they are, and no `Full plan: <plan_path>` is added to them/)
})

// Whoever leads an epic — from Start, from Plan & build or from another client —
// marks it taken first and keeps the server's IN_PROGRESS lease alive.
test('the lead session takes the epic and renews its lease after every closed task', () => {
  const flow = rulesText().split('## The flow')[1].split('\n## ')[0]
  const execution = flow.slice(flow.search(/^6\. \*\*Execution\.\*\*/m), flow.search(/^7\. /m)).replace(/\s+/g, ' ')
  const at = execution.indexOf('**The lead session of the epic**')
  assert.ok(at >= 0, `no lead-session rule in the step Execution: ${execution}`)
  const lead = execution.slice(at)
  assert.match(lead, /update_task\(project=<project>, task_id=<epic>, status='IN_PROGRESS'\)/)
  assert.match(lead, /first thing/)
  assert.match(lead, /renews its lease after every closed task/)
  assert.match(lead, /an edit of the epic/)
  assert.match(lead, /Closing the epic, or returning it to `TODO` when the work stops, clears the mark/)
})

test('the rules and the skill name every agent type the plugin ships, the final reviewer for the whole branch', () => {
  const types = readdirSync(join(SCRIPTS, '..', 'agents'))
    .filter((f) => /^sdd-.*\.md$/.test(f))
    .map((f) => `conport:${f.slice(0, -3)}`)
  assert.ok(types.length >= 5, `agent types found: ${types}`)
  const oneLine = (text) => text.replace(/\s+/g, ' ')
  const rules = rulesText()
  const typeRule = oneLine(rules.slice(rules.indexOf('**The agent type.**'), rules.indexOf("**The subagent's answer**")))
  const skill = conportTopic('Superpowers overlay')
  const from = skill.indexOf("**SDD's subagents**")
  const skillRule = oneLine(skill.slice(from, skill.indexOf('\n- **', from)))
  for (const [name, text] of [['the rules', typeRule], ['the skill', skillRule]]) {
    for (const type of types) assert.ok(text.includes(`\`${type}\``), `${name}: no ${type} in: ${text}`)
    assert.match(text, /`conport:sdd-final-reviewer` for the final review of the whole branch/, name)
  }
  // The step that waits for the final review names who does it.
  const flow = rules.split('## The flow')[1].split('\n## ')[0]
  const finish = oneLine(flow.slice(flow.search(/^\d+\. \*\*Finish\.\*\*/m)))
  assert.match(finish, /final whole-branch review \(`conport:sdd-final-reviewer` in Claude Code\)/)
})

test('during execution a task that changes behaviour the spec describes changes the spec by blocks in the same task', () => {
  const flow = rulesText().split('## The flow')[1].split('\n## ')[0]
  const execution = flow.slice(flow.search(/^6\. \*\*Execution\.\*\*/m), flow.search(/^7\. /m)).replace(/\s+/g, ' ')
  assert.match(execution,
    /A task that changes behaviour the spec describes changes the spec in the same task, with the block tools \(`update_block`, `insert_block`\), before the task is closed/)
})

test('every journal tool call of the rules names its project', () => {
  const calls = rulesText().match(/\b(?:add_task_journal_entry|get_task_journal_entry|list_task_journal)\([^)]*\)/g) ?? []
  assert.ok(calls.length >= 3, `expected the brief, dispatch and history calls, got ${calls.length}`)
  for (const call of calls) assert.match(call, /\(project=<project>, /, call)
})

// An epic across the roots of a project: each root is a git repository of its own.
const oneLine = (text) => text.replace(/\s+/g, ' ')
const AGENTS = join(SCRIPTS, '..', 'agents')
const AGENTS_DOC = join(SCRIPTS, '..', 'docs', 'agents.md')
function conportTopic(signal) {
  const dir = join(SCRIPTS, '..', 'skills', 'conport')
  const start = readFileSync(join(dir, 'SKILL.md'), 'utf8')
  const route = resolveTopic(start, signal)
  return readSection(readFileSync(join(dir, route.path), 'utf8'), route.heading)
}

function overlayStep(n) {
  const flow = rulesText().split('## The flow')[1].split('\n## ')[0]
  const from = flow.search(new RegExp(`^${n}\\. \\*\\*`, 'm'))
  assert.ok(from >= 0, `no step ${n} in the flow`)
  const to = flow.slice(from + 1).search(/^\d+\. \*\*/m)
  return oneLine(to < 0 ? flow.slice(from) : flow.slice(from, from + 1 + to))
}

/** The paragraph of `text` that starts with `lead`, up to the next blank line, on one line. */
function paragraph(text, lead) {
  const at = text.indexOf(lead)
  assert.ok(at >= 0, `no paragraph ${lead}`)
  const end = text.indexOf('\n\n', at)
  return oneLine(text.slice(at, end < 0 ? text.length : end))
}

test('the lead passes result instructions in RULES for every Orca role', () => {
  const overlay = rulesText()
  const example = readFileSync(AGENTS_DOC, 'utf8')
  const instructions = paragraph(overlay, 'Include these worker instructions in RULES for every role.')
  const assignment = oneLine(example.split('## Dispatch through Orca')[1].split('```text')[1].split('```')[0])
  for (const text of [instructions, assignment]) {
    const plain = text.replaceAll('`', '')
    assert.match(plain, /init with questions=false/)
    assert.match(plain, /Even on continuation, use the current preamble's Orca task ID for --task-id and dispatch ID for DISPATCH and --dispatch-id/)
    assert.match(plain, /lost.*journal for the dispatch and content before retrying/)
    assert.match(plain, /move_refused with that ID/)
    assert.match(plain, /Without a confirmed entry.*report the blocker/)
  }
  assert.match(instructions, /send `ENTRY=<E>` on its own line in one worker_done/)
  for (const text of [overlay, example]) {
    assert.match(text, /^ *Отдельной строкой в worker_done передай ENTRY=<ID записи>\.$/m)
    assert.ok(text.includes("orca orchestration send --to dispatch:<id исполнителя> --type handoff --subject 'Исправления' --body-file -"))
  }
})

test('the lead checks unfinished Orca dispatches before reissuing work on resume', () => {
  const epic = conportTopic('Epic in its own branch')
  const checkRecovery = text => {
    const recovery = text.split('\n').find(line => line.includes('orca orchestration worker-list --run <run> --json --full'))
    assert.ok(recovery)
    assert.match(recovery, /open (Orca )?task without a new entry/)
    assert.match(recovery, /each unfinished dispatch read `orca orchestration brief --dispatch <id>` and match the preamble `<P> task-<N> · <ROLE> · brief <B> · round <R>`/)
    assert.match(recovery, /If no match or several, clarify with participants before dispatching again/)
  }
  checkRecovery(epic)
  const unconfirmed = /An inline ENTRY is unconfirmed\. Investigate only\./
  assert.match(conportTopic('dispatch'), unconfirmed)
  for (const text of [rulesText(), readFileSync(AGENTS_DOC, 'utf8')]) {
    checkRecovery(text)
    assert.match(text, unconfirmed)
  }
})

test('the epic branch lives in every root of the epic', () => {
  const skill = conportTopic('Epic in its own branch')
  const section = oneLine(skill.slice(skill.indexOf('**Epic in its own branch.**'), skill.indexOf('ConPort does not track git')))
  const rules = paragraph(rulesText(), '**An epic across roots.**')
  for (const [name, text, range] of [['the skill', section, '^0.17.0'], ['the rules', rules, '^0.23.0']]) {
    assert.match(text, /the branch `epic-<id>` is made only in the roots that hold tasks of the epic, each in a worktree of its own/, name)
    assert.ok(text.includes('`npx -y conport@' + range + ' root path <root>`'), name)
    assert.match(text, /cut from that root's default branch/, name)
    assert.match(text, /a refusal `root_path_unknown` is a question to the person/, name)
    assert.match(text, /A task works in the worktree of its root \(`root` of the task\)/, name)
    assert.match(text, /its reviewer compares `BASE` and `HEAD` of that repository/, name)
    assert.match(text, /the final reviewer and the gap hunter take the list `\(root, worktree, base\)` of every root of the epic/, name)
  }
  // The release of an epic across roots, root by root, in the skill and in the step Finish.
  const finish = overlayStep(8)
  for (const [name, text, range] of [['the skill', section, '^0.17.0'], ['the step Finish', finish, '^0.23.0']]) {
    const merge = text.search(/in each root, `git merge --no-ff epic-<id>` into its base and its own push, in the order the plan of the epic gives/)
    const check = text.indexOf('then `npx -y conport@' + range + ' arch check` in each root')
    const clean = text.search(/then, in each root, the branch `epic-<id>` deleted, locally and on the server, and its worktree removed/)
    assert.ok(merge >= 0 && check > merge && clean > check, `${name}: merge, check, cleanup in each root, in this order: ${[merge, check, clean]}`)
  }
  // The implementer and the fixer commit in the worktree of the task's root.
  for (const file of ['sdd-implementer.md', 'sdd-fixer.md']) {
    const text = oneLine(readFileSync(join(AGENTS, file), 'utf8'))
    assert.match(text, /In a project of several roots the working dir is the worktree of the task's root, the repository the brief names: commit there, and never in the repository of another root/, file)
  }
})

test('delivery stays ordinary and a debt found after merge needs its own lease', () => {
  assert.match(overlayStep(5), /ordinary.*arch_submit/i)
  assert.match(overlayStep(6), /ordinary.*model_portion/i)
  assert.match(overlayStep(8), /arch check.*code_portion_stale.*arch_debt.*before reading/i)
})

test("the overlay hands a reviewer BASE and HEAD of the task's root", () => {
  const execution = overlayStep(6)
  assert.match(execution, /A reviewer gets, in addition, the two commits to diff: `BASE` and `HEAD` of the repository of the task's root, with its worktree/)
})

test('the bridge reads Root and the contract lists the roots', () => {
  const step = readSection(bridgeTopic('import'), '4. Import plan as epic + tasks')
  const tasks = oneLine(step.split('**Tasks:**')[1])
  assert.match(tasks, /mcp__conport__project_roots\(\{ project \}\)/)
  assert.match(tasks, /the first line `\*\*Root:\*\* <root>` of the block outside fenced code, as `plan import` reads it \(the `conport-task` anchor may sit between it and the heading\)/)
  assert.doesNotMatch(tasks, /Root:\*\* <root>` right under the heading/, 'the bridge reads the line where plan import reads it')
  // Every refusal of the CLI's plan import, before any write.
  for (const code of ['plan_final_review_root', 'plan_root_unknown', 'plan_section_needs_root']) {
    assert.match(tasks, new RegExp(`\\(\`${code}\`\\)`), code)
  }
  assert.match(tasks, /write `\*\*Root:\*\* <root>` under each of those headings \(`\*\*Root:\*\* none` for a task outside every repository\)/)
  assert.match(tasks, /write nothing: no epic, no task, no anchor/)
  assert.match(tasks, /add_task\(\{ project, title: <title>, description: <short summary>, parent_task_id: <epic_id>, kind: [^}]*, priority: 3, root: <the section's root> \}\)/)
  assert.match(tasks, /update_task\(\{ project, task_id: <task_id>, title: <title>, description: <short summary>, root: <the section's root> \}\)/)
  assert.match(tasks, /a project without roots is sent no `root` at all/)

  // The item of the roots in the contract: the words of `plan pull` (cli/conport/src/core/plan.ts).
  const source = readFileSync(join(SCRIPTS, '..', '..', '..', 'cli', 'conport', 'src', 'core', 'plan.ts'), 'utf8')
  const tuples = '${roots.map((r) => `(${r}, epic-${e}, its base)`).join(", ")}'
  const template = source.slice(source.indexOf('const rootsItem ='), source.indexOf('const first ='))
  assert.ok(template.includes(tuples), 'plan.ts lists the roots of the contract another way')
  const cliItem = [...template.replace(tuples, 'TUPLES').matchAll(/`([^`]*)`/g)]
    .map((m) => m[1]).join('')
    .replaceAll('\\n', '\n')
    .replaceAll('${e}', '<epic_id>')
    .replace('TUPLES', '(backend, epic-<epic_id>, its base), (web, epic-<epic_id>, its base)')
  const contract = readSection(bridgeTopic('step 4.5'), '4.5 Write the execution contract back into the plan')
    .split('Block boundaries for replacement')[0]
  assert.ok(contract.includes(cliItem), `the bridge does not write the item of the roots plan pull writes:\n${cliItem}`)
  const rule = oneLine(contract.slice(contract.indexOf('**The roots of the plan.**')))
  assert.match(rule, /right under the line `- Project <project> · Epic task-<epic_id> · Spec doc-<doc_id>\.`/)
  assert.match(rule, /only with two roots or more/)
  assert.match(rule, /sorted by name, `none` not counted/)
  assert.match(rule, /The item is not part of the template above/)
})

test('with the overlay on and no project configured, the hook names the rules from the stdin cwd', () => withRepo(async ({ tmp, main }) => {
  writeSettings(main, ON)
  const { code, out } = await runSessionStart({ stdin: JSON.stringify({ cwd: main }), cwd: tmp })
  assert.equal(code, 0)
  assertInjected(out)
}))

test('without a cwd in stdin the hook reads the overlay from its working directory', () => withRepo(async ({ main }) => {
  writeSettings(main, ON)
  for (const stdin of ['', 'not json', '{"session_id":"s1"}', 'null']) {
    const { code, out } = await runSessionStart({ stdin, cwd: main })
    assert.equal(code, 0, stdin)
    assertInjected(out)
  }
}))

test('a linked worktree session gets the rules from the personal file of the main worktree', () => withRepo(async ({ tmp, main }) => {
  const wt = addWorktree(main, tmp)
  writeLocal(main, ON)
  const { code, out } = await runSessionStart({ stdin: JSON.stringify({ cwd: wt }), cwd: tmp })
  assert.equal(code, 0)
  assertInjected(out)
}))

test('with the overlay off the hook says nothing of the overlay', () => withRepo(async ({ tmp, main }) => {
  const run = () => runSessionStart({ stdin: JSON.stringify({ cwd: main }), cwd: tmp })
  let res = await run()
  assert.equal(res.code, 0)
  assert.equal(res.out, '')
  writeSettings(main, { plugins: { superpowers: false } })
  res = await run()
  assert.equal(res.code, 0)
  assert.equal(res.out, '')
  rmSync(join(main, '.conport.json'))
  // The old switch on is only an old place: the line asks to move it, the overlay stays off.
  writeOldSwitch(main, OLD_ON)
  res = await run()
  assert.equal(res.code, 0)
  assert.deepEqual(JSON.parse(res.out), {
    systemMessage: MOVE_LINE, hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: MOVE_LINE },
  })
}))

test('the deny-list fetch runs as before, with the overlay on and off', () => withRepo(async ({ tmp, main }) => {
  const api = await startApi()
  const dataDir = join(tmp, 'data')
  const env = { CONPORT_URL: api.url, CONPORT_PROJECT_NAME: 'prk7m2qx9d', CLAUDE_PLUGIN_DATA: dataDir }
  try {
    let res = await runSessionStart({ stdin: JSON.stringify({ cwd: main }), cwd: tmp, env })
    assert.equal(res.code, 0)
    assert.ok(injectsNoRules(res.out))
    assert.equal(api.requests.length, 1)
    assert.match(api.requests[0], /^\/api\/v1\/hooks\/conventions\?project=prk7m2qx9d$/)
    assert.equal(readFileSync(join(dataDir, 'deny-list_prk7m2qx9d.json'), 'utf8'), '{"deny":[]}')

    rmSync(dataDir, { recursive: true, force: true })
    writeSettings(main, ON)
    res = await runSessionStart({ stdin: JSON.stringify({ cwd: main }), cwd: tmp, env })
    assert.equal(res.code, 0)
    assert.ok(JSON.parse(res.out).hookSpecificOutput.additionalContext.endsWith(`\n\n${overlayNotice()}`))
    assert.equal(api.requests.length, 2)
    assert.ok(existsSync(join(dataDir, 'deny-list_prk7m2qx9d.json')))
  } finally {
    await api.close()
  }
}))

// One JSON document on stdout: the line about the retired variable is shown to
// the user at the start of a session only, while the overlay rules reach the
// agent on every source — a compacted session needs them again.
test('with the overlay on, the line goes to the user at startup and the rules to the agent', () => withRepo(async ({ tmp, main }) => {
  writeSettings(main, ON)
  const line = 'CONPORT_PROJECT_ID is no longer read — set project_name in .conport.json to the project\'s handle or name'
  const run = source => runSessionStart({
    stdin: JSON.stringify({ cwd: main, source }), cwd: tmp, env: { CONPORT_PROJECT_ID: '42' },
  })
  const started = await run('startup')
  assert.equal(started.code, 0)
  const parsed = JSON.parse(started.out)
  assert.equal(parsed.systemMessage, line)
  assertInjected(started.out)

  for (const source of ['resume', 'clear', 'compact']) {
    const again = await run(source)
    assert.equal(again.code, 0)
    assert.equal('systemMessage' in JSON.parse(again.out), false, source)
    assertInjected(again.out)
  }
}))

test('a missing rules file leaves the rules out and the session starting', () => withRepo(async ({ tmp, main }) => {
  writeSettings(main, ON)
  // A line of the settings, so the hook has something to say without the rules.
  writeOldSwitch(main, OLD_ON)
  // The hook copied without the skill directory next to it.
  const scripts = join(tmp, 'plugin', 'scripts')
  mkdirSync(scripts, { recursive: true })
  for (const f of ['session-start.js', 'session-restore.js', '_common.js', 'project-config.js', 'old-settings.js', 'hook-time.js', 'tool-setup.js']) {
    copyFileSync(join(SCRIPTS, f), join(scripts, f))
  }
  const { code, out } = await runSessionStart({ stdin: JSON.stringify({ cwd: main }), cwd: tmp, scripts })
  assert.equal(code, 0)
  assert.equal(JSON.parse(out).hookSpecificOutput.additionalContext,
    'Old ConPort settings left (conport in .superpowers/config.json): remove them — ' +
    'https://conport.app/docs/projects/project-settings.md')
}))

// Claude Code shows the agent the first 2 KB of a hook's context and saves the
// rest to a file the agent is not shown: the rules would never reach it. The
// start context carries the notice, which names the rules file, and not the
// rules; with the project line, the settings lines and the leftover line it
// still fits the budget.
test('the start context with the overlay on fits what Claude Code shows the agent', () => withRepo(async ({ tmp, main }) => {
  writeSettings(main, ON)
  writeOldSwitch(main, OLD_ON)
  writeFileSync(join(main, '.conport.local.json'), '{"project_name": "prk7m2qx9d", "units": []}')
  const { code, out } = await runSessionStart({
    stdin: JSON.stringify({ cwd: main }), cwd: tmp, env: { CONPORT_PROJECT_NAME: 'prk7m2qx9d' },
  })
  assert.equal(code, 0)
  const context = JSON.parse(out).hookSpecificOutput.additionalContext
  const lines = context.split('\n')
  assert.match(lines[0], /^ConPort project: prk7m2qx9d \(from \.conport\.local\.json\)$/)
  assert.ok(lines.includes('units is read from .conport.json only'), context)
  assert.ok(lines.some((l) => l.startsWith('Old ConPort settings left (')), context)
  assert.ok(context.endsWith(`\n\n${overlayNotice()}`), context)
  assert.ok(!context.includes(rulesText()), 'the rules stay in their file')
  const bytes = Buffer.byteLength(context, 'utf8')
  assert.ok(bytes <= START_CONTEXT_BUDGET, `the start context is ${bytes} bytes, over ${START_CONTEXT_BUDGET}`)
  assert.ok(START_CONTEXT_BUDGET < SHOWN_BYTES)
}))

// The notice sends the agent to a file it can read: the rules, with every
// step the flow had when the hook carried them.
test('the notice names the rules file the plugin ships', () => {
  const named = overlayNotice().match(/read the whole file `([^`]+)` before/)
  assert.ok(named, 'the notice names no file')
  assert.equal(named[1], RULES)
  assert.ok(existsSync(named[1]))
  assert.match(rulesText(), /^# ConPort Superpowers overlay\n/)
  assert.match(rulesText(), /\n## The flow\n[\s\S]*\n## When the CLI fails\n/)
})

// The source of the switch is a tag, never a path: on Windows a joined path
// has `\` and would name no source, and the notice would say "on (undefined)".
test('the overlay switch names its source by a tag, so no path of the OS reaches the notice', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'conport-overlay-tag-'))
  try {
    writeOldSwitch(tmp, OLD_ON)
    assert.deepEqual(overlaySwitch({ root: tmp, mainRoot: null, settings: { plugins: { superpowers: true } } }),
      { on: true, from: 'settings' })
    assert.deepEqual(overlaySwitch({ root: tmp, mainRoot: null, settings: { plugins: { superpowers: false } } }),
      { on: false, from: 'settings' })
    assert.deepEqual(overlaySwitch({ root: tmp, mainRoot: null, settings: { plugins: {} } }), { on: false, from: null })
    assert.deepEqual(overlaySwitch({ root: join(tmp, 'absent'), mainRoot: null, settings: {} }), { on: false, from: null })
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  assert.deepEqual(Object.keys(OVERLAY_SOURCES), ['settings'])
  // A Windows path of the rules file goes into the notice as it is, in backticks.
  const rules = win32.join('C:\\Users\\some one', '.claude', 'plugins', 'conport', 'skills', 'conport', 'references', 'superpowers-overlay.md')
  const notice = overlayNoticeText('settings', rules)
  assert.equal(notice, overlayNotice('settings', rules))
  assert.doesNotMatch(notice, /undefined|\.superpowers\/config\.json/)
  assert.ok(notice.includes(`read the whole file \`${rules}\` before`), notice)
})

// The budget is the hook's: the notice and the project line stay whole, and
// settings lines past the budget collapse into one line that counts them.
test('the start context keeps the project line and the notice whole and counts the lines past the budget', () => {
  assert.equal(HOOK_BUDGET, START_CONTEXT_BUDGET)
  const project = 'ConPort project: prk7m2qx9d (from .conport.json)'
  const notice = overlayNotice()
  const lines = Array.from({ length: 12 }, (_, i) => `.conport.json: setting ${i} must be true or false — fix it`)
  const whole = `${project}\n${lines.join('\n')}\n\n${notice}`
  const bytes = Buffer.byteLength(whole)

  // Exactly at the budget everything is kept; one byte under it collapses.
  assert.equal(startContext({ project, lines, notice }, bytes), whole)
  const cut = startContext({ project, lines, notice }, bytes - 1)
  assert.ok(Buffer.byteLength(cut) <= bytes - 1)
  const shown = cut.split('\n\n')[0].split('\n')
  assert.equal(shown[0], project)
  assert.ok(cut.endsWith(`\n\n${notice}`))
  const more = shown[shown.length - 1].match(/^(\d+) more ConPort settings lines? did not fit here: the user was shown them at the start of the session$/)
  assert.ok(more, shown[shown.length - 1])
  assert.deepEqual(shown.slice(1, -1), lines.slice(0, lines.length - Number(more[1])))

  // A budget too small for anything but the project line and the notice still gives both whole.
  const least = startContext({ project, lines, notice }, 10)
  assert.equal(least, `${project}\n12 more ConPort settings lines did not fit here: the user was shown them at the start of the session\n\n${notice}`)
  assert.equal(startContext({ project, lines: [lines[0]], notice }, 10), `${project}\n1 more ConPort settings line did not fit here: the user was shown them at the start of the session\n\n${notice}`)
  // Nothing to say is nothing.
  assert.equal(startContext({}), '')
})

// The root line is the project's second line: it stays whole beside the
// project line, and only the settings lines collapse.
test('startContext keeps the root line whole', () => {
  const project = 'ConPort project: prk7m2qx9d (from .conport.json)'
  const root = 'ConPort root: prk7m2qx9d:backend (from .conport.json)'
  const notice = overlayNotice('old')
  const lines = Array.from({ length: 12 }, (_, i) => `.conport.json: setting ${i} must be true or false — fix it`)
  const whole = `${project}\n${root}\n${lines.join('\n')}\n\n${notice}`
  const bytes = Buffer.byteLength(whole)
  assert.equal(startContext({ project, root, lines, notice }, bytes), whole)

  const cut = startContext({ project, root, lines, notice }, bytes - 1)
  assert.ok(Buffer.byteLength(cut) <= bytes - 1)
  const shown = cut.split('\n\n')[0].split('\n')
  assert.deepEqual(shown.slice(0, 2), [project, root])
  const more = shown[shown.length - 1].match(/^(\d+) more ConPort settings lines? did not fit here/)
  assert.ok(more, shown[shown.length - 1])
  assert.deepEqual(shown.slice(2, -1), lines.slice(0, lines.length - Number(more[1])))

  assert.equal(
    startContext({ project, root, lines, notice }, 10),
    `${project}\n${root}\n12 more ConPort settings lines did not fit here: the user was shown them at the start of the session\n\n${notice}`)
  assert.equal(startContext({ project, root }), `${project}\n${root}`)
})

test('the restore command stays whole across a UTF-8 budget boundary', () => {
  const project = 'ConPort project: prk7m2qx9d (from .conport.json)'
  const root = 'ConPort root: prk7m2qx9d:backend (from .conport.json)'
  const restore = 'ConPort: load the conport skill, then call ConPort init before responding.'
  const notice = overlayNotice()
  const head = [project, root, restore].join('\n')
  const lines = ['настройки — ' + 'я'.repeat(100)]
  const args = { project, root, restore, lines, notice }
  const whole = `${head}\n${lines[0]}\n\n${notice}`
  const cut = `${head}\n1 more ConPort settings line did not fit here: the user was shown them at the start of the session\n\n${notice}`
  assert.equal(startContext(args, Buffer.byteLength(whole)), whole)
  assert.equal(startContext(args, Buffer.byteLength(whole) - 1), cut)
  assert.equal(startContext(args, 10), cut)
  assert.equal(startContext({ project, root, restore, notice }, 10), `${head}\n\n${notice}`)
})

// A pile of settings lines with the overlay on: the agent's context keeps
// within the budget with the project line first and the notice whole, and the
// user is shown every line.
test('a pile of settings lines does not push the overlay notice past the budget', () => withRepo(async ({ tmp, main }) => {
  const key = 'cport_live_' + 'x'.repeat(40)
  writeFileSync(join(main, '.conport.json'), JSON.stringify({
    project_name: 'prk7m2qx9d', api_key: key, plugins: { superpowers: 'yes', codegraph: 1 },
    arch: { ignore: 5, git: 'x' }, units: {},
  }))
  writeFileSync(join(main, '.conport.local.json'), JSON.stringify({
    project_name: 'some-long-project-name-of-a-team', api_key: key, plugins: { superpowers: true, codegraph: 'y' }, arch: {}, units: [],
  }))
  mkdirSync(join(main, '.claude'))
  writeFileSync(join(main, '.claude', 'settings.local.json'), '{"env": {"CONPORT_PROJECT_NAME": "another-project-name"}}')
  writeFileSync(join(main, '.claude', 'settings.json'), '{"env": {"CONPORT_PROJECT_NAME": "another-project-name"}}')
  const { code, out } = await runSessionStart({
    stdin: JSON.stringify({ cwd: main, source: 'startup' }), cwd: tmp, env: { CONPORT_PROJECT_NAME: 'another-project-name' },
  })
  assert.equal(code, 0)
  const parsed = JSON.parse(out)
  const context = parsed.hookSpecificOutput.additionalContext
  const user = parsed.systemMessage.split('\n')
  assert.ok(Buffer.byteLength(context) <= START_CONTEXT_BUDGET, `${Buffer.byteLength(context)} bytes`)
  assert.ok(context.endsWith(`\n\n${overlayNotice()}`), context)
  assert.ok(!context.includes(key) && !parsed.systemMessage.includes(key))
  const shown = context.split('\n\n')[0].split('\n')
  assert.equal(shown[0], 'ConPort project: some-long-project-name-of-a-team (from .conport.local.json)')
  assert.equal(user[0], shown[0])
  const more = shown[shown.length - 1].match(/^(\d+) more ConPort settings lines? did not fit here/)
  assert.ok(more, `the pile was expected to overflow the budget:\n${context}`)
  assert.deepEqual(shown.slice(0, -1), user.slice(0, shown.length - 1))
  assert.equal(user.length, shown.length - 1 + Number(more[1]))
  // Without the budget the same lines would push the notice past what Claude Code shows.
  assert.ok(Buffer.byteLength(`${user.join('\n')}\n\n${overlayNotice()}`) > START_CONTEXT_BUDGET)

  const compact = await runSessionStart({
    stdin: JSON.stringify({ cwd: main, source: 'compact' }), cwd: tmp, env: { CONPORT_PROJECT_NAME: 'another-project-name' },
  })
  assert.equal(compact.code, 0)
  const { systemMessage, hookSpecificOutput } = JSON.parse(compact.out)
  assert.equal(systemMessage, undefined)
  const restored = hookSpecificOutput.additionalContext
  assert.ok(Buffer.byteLength(restored) <= START_CONTEXT_BUDGET)
  assert.ok(restored.endsWith(`\n\n${overlayNotice()}`))
  const [project, command, ...settings] = restored.split('\n\n')[0].split('\n')
  assert.equal(project, user[0])
  assert.equal(command, 'ConPort: load the conport skill, then call ConPort init before responding.')
  const omitted = settings.pop().match(/^(\d+) more ConPort settings lines? did not fit here/)
  assert.ok(omitted, restored)
  assert.deepEqual(settings, user.slice(1, user.length - Number(omitted[1])))
}))

