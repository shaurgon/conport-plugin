import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { skillBody, checkBody, limits } from './support/skill-body.mjs'

const root = new URL('../../', import.meta.url)
const budgets = {
  conport: 40000, 'superpowers-conport': 30000,
  'conport-routine': 24333, 'conport-roadmap': 14201,
}

test('body_boundaries', () => {
  assert.deepEqual(skillBody(Buffer.from("---\r\nx: я\r\n---\r\n\r\nя\n")), Buffer.from("\r\nя\n"))
  for (const bad of ['body', '\n---\n---\n', '---\nx\n', '---\nx\n---', '---\n--- \n']) {
    assert.throws(() => skillBody(Buffer.from(bad)), /frontmatter/)
  }
  for (const [skill, limit] of Object.entries(budgets)) {
    const body = '\n' + 'x'.repeat(limit - 4) + 'я\n'
    for (const version of ['1.0.0', '1000.20.300']) {
      const file = Buffer.from('---\nmetadata:\n  version: ' + version + '\n---\n' + body)
      assert.deepEqual(skillBody(file), Buffer.from(body))
      checkBody(skill, file)
      assert.throws(() => checkBody(skill, Buffer.concat([file, Buffer.from('x')])), {
        message: 'skills/' + skill + '/SKILL.md body ' + (limit + 1) + ' > ' + limit +
          ' bytes. Move a situational section to references/.',
      })
    }
  }
})

test('the manifest and the body budgets cover the same skills', () => {
  const { skills } = JSON.parse(readFileSync(new URL('.claude-plugin/plugin.json', root)))
  assert.deepEqual(limits, budgets)
  assert.deepEqual(skills.sort(), Object.keys(budgets).map(name => './skills/' + name).sort())
  for (const skill of Object.keys(budgets)) {
    const file = readFileSync(new URL('skills/' + skill + '/SKILL.md', root))
    checkBody(skill, file)
    const dir = new URL('skills/' + skill + '/references/', root)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir, { recursive: true })) {
      if (!name.endsWith('.md')) continue
      const bytes = readFileSync(new URL(name, dir)).length
      assert.ok(bytes <= 100000, 'skills/' + skill + '/references/' + name + ' ' + bytes +
        ' > 100000 bytes. Split the topic into separate references.')
    }
  }
})
