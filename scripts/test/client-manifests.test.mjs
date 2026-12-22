// The manifests that carry the package to Codex and to Cursor. Codex takes a
// manifest of its own: the skills, one session-start hook and the MCP server
// by its address alone. Without that manifest it would load the hooks of
// Claude Code. Cursor is given no hook: an absent `hooks` key would make it
// pick up hooks/hooks.json, which is in the format of Claude Code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sectionWith } from './support/changelog.mjs'

const PLUGIN = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const read = (path) => readFileSync(join(PLUGIN, path), 'utf8')
const json = (path) => JSON.parse(read(path))
const claude = json('.claude-plugin/plugin.json')

test('the Codex manifest points at files of the package and carries its version', () => {
  const codex = json('.codex-plugin/plugin.json')
  assert.equal(codex.name, 'conport')
  assert.equal(codex.version, claude.version)
  for (const key of ['skills', 'hooks', 'mcpServers']) {
    assert.match(codex[key], /^\.\//, key)
    assert.ok(existsSync(join(PLUGIN, codex[key])), `${key}: ${codex[key]}`)
  }
  assert.ok(statSync(join(PLUGIN, codex.skills)).isDirectory())
  assert.deepEqual(readdirSync(join(PLUGIN, codex.skills)).sort(), claude.skills.map((path) => basename(path)).sort())
})

test('Codex runs one hook, the session start, on every source and within a time limit', () => {
  const { hooks } = json(json('.codex-plugin/plugin.json').hooks)
  assert.deepEqual(Object.keys(hooks), ['SessionStart'])
  assert.equal(hooks.SessionStart.length, 1)
  const [group] = hooks.SessionStart
  assert.equal(group.matcher, 'startup|resume|clear|compact|fork')
  assert.equal(group.hooks.length, 1)
  const [hook] = group.hooks
  assert.equal(hook.type, 'command')
  assert.equal(hook.command, 'node "${PLUGIN_ROOT}/scripts/session-start.js" --client codex')
  assert.ok(existsSync(join(PLUGIN, hook.command.match(/\$\{PLUGIN_ROOT\}\/([^"]+)"/)[1])))
  assert.ok(Number.isInteger(hook.timeout) && hook.timeout > 0, 'the hook has no timeout')
})

test('the MCP server of Codex is an address alone, with no key and no header', () => {
  const { mcpServers } = json(json('.codex-plugin/plugin.json').mcpServers)
  assert.deepEqual(mcpServers, { conport: { url: json('.mcp.json').mcpServers.conport.url } })
})

test('the Cursor manifest sets empty hooks in the format of Cursor and names no MCP server', () => {
  const cursor = json('.cursor-plugin/plugin.json')
  assert.deepEqual(cursor.hooks, { version: 1, hooks: {} })
  assert.ok(!Object.hasOwn(cursor, 'mcpServers'))
})

test('the changelog tells of the Codex plugin', () => {
  const entry = sectionWith(read('skills/conport/CHANGELOG.md'), 'Codex installs ConPort as a plugin').replace(/\s+/g, ' ')
  for (const needle of ['`codex plugin add conport@conport-plugin`', '`/hooks`', '`codex mcp login conport`']) {
    assert.ok(entry.includes(needle), needle)
  }
})
