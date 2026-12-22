import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, utimesSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isolatedDir, isolatedEnv } from './support/isolated.mjs'

const SCRIPTS = dirname(dirname(fileURLToPath(import.meta.url)))
const LOAD = 'ConPort: load the conport skill, then call ConPort init before responding.'
const INIT = 'ConPort: run mcp__conport__init() before responding.'
const PROJECT = { '.conport.json': '{"project_name":"prk7m2qx9d"}' }
const STAMP = 1700000000000

// Each pair of hooks shares only its temporary settings and plugin data.
function session(files = PROJECT, vars = {}) {
  const cwd = isolatedDir(files)
  const env = isolatedEnv({
    CONPORT_URL: 'http://127.0.0.1:9', CONPORT_API_KEY: '', CLAUDE_PLUGIN_OPTION_API_KEY: '', ...vars,
  })
  const logs = join(env.CLAUDE_PLUGIN_DATA, 'session_logs')
  const flag = id => join(logs, `${id}_restored.flag`)
  function stamp(id, content = '') {
    mkdirSync(logs, { recursive: true })
    writeFileSync(flag(id), content)
    utimesSync(flag(id), new Date(STAMP), new Date(STAMP))
  }
  function run(script, event, input, setup = '') {
    const out = execFileSync(process.execPath, ['-e', `${setup}\nrequire(process.argv[1])`, join(SCRIPTS, script)], {
      cwd, env, input: JSON.stringify({ cwd, ...input }), encoding: 'utf8',
    })
    const { systemMessage: user, hookSpecificOutput: agent } = out ? JSON.parse(out) : {}
    if (agent) assert.equal(agent.hookEventName, event)
    if (user) {
      assert.equal(event, 'SessionStart')
      assert.doesNotMatch(user, /before responding/)
    }
    const lines = agent?.additionalContext.split('\n') ?? []
    const commands = lines.filter(line => line.includes('before responding'))
    return { user, lines, commands }
  }
  return {
    logs, flag, stamp,
    start: (source, session_id, setup) => run('session-start.js', 'SessionStart', { source, session_id }, setup),
    prompt: (session_id, setup, prompt = 'hi') =>
      run('user-prompt-submit.js', 'UserPromptSubmit', { session_id, prompt }, setup),
  }
}

for (const [name, files, vars, expected] of [
  ['shared', PROJECT, { CONPORT_PROJECT_NAME: 'other' }, LOAD],
  ['env', {}, { CONPORT_PROJECT_NAME: 'pers/example' }, LOAD],
  ['empty', {}, {}, INIT],
  ['broken', { ...PROJECT, '.conport.local.json': '{' }, { CONPORT_PROJECT_NAME: 'other' }, INIT],
]) {
  test(`restore_matrix: SessionStart with ${name} settings`, () => {
    const { start, prompt, flag } = session(files, vars)
    const sources = ['startup', 'compact', 'clear', 'resume', 'unknown', undefined]
    const results = sources.map((source, i) => start(source, `s${i}`))
    const counts = results.map(r => r.commands.length)
    assert.deepEqual(counts, expected === LOAD ? [0, 1, 1, 0, 0, 0] : [0, 0, 0, 0, 0, 0])
    for (const [i, result] of results.entries()) {
      const id = `s${i}`
      if (counts[i]) assert.deepEqual(result.commands, [LOAD])
      if (['compact', 'clear', 'resume'].includes(sources[i]) || name === 'empty') {
        assert.equal(result.user, undefined)
      } else {
        assert.ok(result.user)
      }
      assert.equal(existsSync(flag(id)), counts[i] === 1)
      assert.deepEqual(prompt(id).commands, counts[i] ? [] : [expected])
    }
    if (name === 'broken') {
      assert.match(results[0].user, /\.conport\.local\.json is not valid JSON/)
      assert.match(results[1].lines[0], /\.conport\.local\.json is not valid JSON/)
    }
  })

  test(`restore_matrix: first prompt, exactly one hour and one millisecond later with ${name} settings`, () => {
    const { prompt, stamp } = session(files, vars)
    stamp('hour')
    const at = age => `Date.now = () => ${STAMP + age}`
    const results = [prompt('first'), prompt('hour', at(3600000)), prompt('hour', at(3600001))]
    assert.deepEqual(results.map(r => r.commands.length), [1, 0, 1])
    assert.deepEqual(results.map(r => r.lines), [[expected], [], [expected]])
    assert.deepEqual(prompt('hour').lines, [])
  })
}

test('interleaved_clear: the new window does not consume a late prompt of the old one', () => {
  const { start, prompt, stamp } = session()
  stamp('A')
  const counts = [start('clear', 'B'), prompt('A'), prompt('B')].map(r => r.commands.length)
  assert.deepEqual(counts, [1, 1, 0])
})

test('compact restores even a fresh session, resume leaves the prompt clock alone', () => {
  const { start, prompt, stamp } = session()
  assert.deepEqual(prompt('same').lines, [LOAD])
  assert.deepEqual(start('compact', 'same').commands, [LOAD])
  assert.deepEqual(prompt('same').lines, [])
  assert.deepEqual(start('resume', 'same').commands, [])
  assert.deepEqual(prompt('same').lines, [])
  stamp('same')
  assert.deepEqual(start('resume', 'same').commands, [])
  assert.deepEqual(prompt('same').lines, [LOAD])
})

test('events without an id never share a restoration flag', () => {
  const { start, prompt, logs } = session()
  const results = [start('clear'), prompt(), prompt()]
  assert.deepEqual(existsSync(logs) ? readdirSync(logs) : [], [])
  assert.deepEqual(results.map(r => r.commands), [[LOAD], [LOAD], [LOAD]])
})

test('a project mentioned only in chat or in an expired flag supplies no settings', () => {
  const { prompt, stamp } = session({})
  stamp('chat', 'prk7m2qx9d')
  assert.deepEqual(prompt('chat', '', 'work on prk7m2qx9d').lines, [INIT])
})

test('a successful write releases only the hook’s stdout error listener', () => {
  const script = `
    const assert = require('node:assert/strict')
    const { writeHookOutput } = require(process.argv[1])
    process.stdout.on('error', () => {})
    const before = process.stdout.listeners('error')
    writeHookOutput({ ok: true }).then(sent => {
      assert.equal(sent, true)
      assert.deepEqual(process.stdout.listeners('error'), before)
    })
  `
  const out = execFileSync(process.execPath, ['-e', script, join(SCRIPTS, '_common.js')], {
    cwd: isolatedDir(), env: isolatedEnv(), encoding: 'utf8',
  })
  assert.deepEqual(JSON.parse(out), { ok: true })
})

test('a failed stdout callback leaves restoration to the next prompt', () => {
  const { start, prompt, flag } = session()
  const fail = 'process.stdout.write = (_, done) => { if (done) setImmediate(done, new Error("write failed")) }'
  start('clear', 'a', fail)
  prompt('b', fail)
  assert.deepEqual([existsSync(flag('a')), existsSync(flag('b'))], [false, false])
  assert.deepEqual(prompt('a').lines, [LOAD])
  assert.deepEqual(prompt('b').lines, [LOAD])
})
