// The session start as Codex runs it, `session-start.js --client codex`: the
// project, the root, the settings, codegraph and the overlay are said as in
// Claude Code, the lines about Superpowers are not (they come from the plugin
// registry of Claude Code, which says nothing about Codex). Without the flag
// nothing changes. The real script runs in a child process, in a temporary
// repository, with a home of its own and a local stand-in for the REST API.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { chmodSync, existsSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isolatedDir, isolatedEnv } from './support/isolated.mjs'
import { overlayNotice } from './support/overlay-notice.mjs'

const SCRIPT = join(dirname(dirname(fileURLToPath(import.meta.url))), 'session-start.js')
const PROJECT = 'ConPort project: prk7m2qx9d (from .conport.json)'
const ROOT = 'ConPort root: prk7m2qx9d:backend (from .conport.json)'
const RESTORE = 'ConPort: load the conport skill, then call ConPort init before responding.'
const CODEGRAPH = 'No codegraph index in this working tree'
const SUPERPOWERS = /Superpowers is |`plugins\.superpowers` is not set/

function repo(settings) {
  const dir = isolatedDir({ '.conport.json': JSON.stringify({ project_name: 'prk7m2qx9d', ...settings }) })
  execFileSync('git', ['-C', dir, 'init', '-q'], { env: isolatedEnv(), stdio: 'ignore' })
  return dir
}

// One run of the hook: what it printed, the requests it sent, its home and its
// data folder. No API key and no ~/.claude; codegraph is on the PATH.
async function run(cwd, source, args = ['--client', 'codex']) {
  const requests = []
  const server = createServer((req, res) => {
    requests.push(req.url)
    res.end('{"conventions": []}')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const home = isolatedDir()
    const bin = isolatedDir({ codegraph: '', 'codegraph.CMD': '' })
    chmodSync(join(bin, 'codegraph'), 0o755)
    const env = isolatedEnv({
      HOME: home, USERPROFILE: home, CONPORT_URL: `http://127.0.0.1:${server.address().port}`,
    })
    env.PATH = bin + (process.platform === 'win32' ? ';' : ':') + env.PATH
    for (const name of ['CLAUDE_CONFIG_DIR', 'CONPORT_API_KEY', 'CLAUDE_PLUGIN_OPTION_API_KEY']) delete env[name]
    const { code, out, err } = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [SCRIPT, ...args], { cwd, env })
      let out = ''
      let err = ''
      child.stdout.on('data', (d) => { out += d })
      child.stderr.on('data', (d) => { err += d })
      child.on('error', reject)
      child.on('close', (code) => resolve({ code, out, err }))
      child.stdin.end(JSON.stringify({ session_id: 's1', source, cwd, hook_event_name: 'SessionStart' }))
    })
    assert.equal(code, 0, err)
    assert.equal(err, '')
    const { systemMessage = null, hookSpecificOutput } = JSON.parse(out)
    assert.equal(hookSpecificOutput.hookEventName, 'SessionStart')
    return { user: systemMessage, agent: hookSpecificOutput.additionalContext, requests, home, data: env.CLAUDE_PLUGIN_DATA }
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

test('startup tells the user and the agent the project, the root and codegraph, nothing of Superpowers', async () => {
  const { user, agent } = await run(repo({ root: 'backend' }), 'startup')
  assert.equal(user, agent)
  const lines = agent.split('\n')
  assert.deepEqual(lines.slice(0, 2), [PROJECT, ROOT])
  assert.equal(lines.length, 3)
  assert.ok(lines[2].startsWith(CODEGRAPH), lines[2])
  assert.doesNotMatch(agent, SUPERPOWERS)
})

test('with the overlay on Codex gets the notice and still no line about the Superpowers plugin', async () => {
  const { user, agent } = await run(repo({ plugins: { superpowers: true, codegraph: false } }), 'startup')
  assert.equal(user, PROJECT)
  assert.equal(agent, `${PROJECT}\n\n${overlayNotice()}`)
})

test('compact restores the context and tells the user nothing again', async () => {
  const { user, agent } = await run(repo({ plugins: { codegraph: false } }), 'compact')
  assert.equal(user, null)
  assert.equal(agent, `${PROJECT}\n${RESTORE}`)
})

test('fork carries the conversation: the agent gets the project, the user nothing, init is not asked for', async () => {
  const { user, agent } = await run(repo({ plugins: { codegraph: false } }), 'fork')
  assert.equal(user, null)
  assert.equal(agent, PROJECT)
})

test('Codex has no hook that reads the kept state: nothing is requested and nothing is written', async () => {
  for (const source of ['startup', 'compact']) {
    const { requests, home, data } = await run(repo(), source)
    assert.deepEqual(requests, [])
    assert.ok(!existsSync(join(home, '.claude')))
    assert.deepEqual(readdirSync(data), [])
  }
})

test('without the flag the hook works as in Claude Code', async () => {
  const cwd = repo({ plugins: { codegraph: false } })
  for (const args of [[], ['--client'], ['--client', 'other']]) {
    const { user, agent, requests, data } = await run(cwd, 'fork', args)
    assert.equal(user, agent)
    assert.match(agent, SUPERPOWERS)
    assert.deepEqual(requests, ['/api/v1/hooks/conventions?project=prk7m2qx9d'])
    assert.deepEqual(readdirSync(data).sort(), ['deny-list_prk7m2qx9d.json', 'hook_state'])
  }
})
