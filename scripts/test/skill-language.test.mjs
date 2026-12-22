import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { test } from 'node:test'

const root = new URL('../../../../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n')
const skills = 'plugins/conport-plugin/skills/'
const entries = JSON.parse(read('landing/scripts/skill-docs/russian-literals.json'))
// Match longer templates before a shorter message they contain.
const literals = entries.map(entry => entry.text).sort((a, b) => b.length - a.length)
const cyrillic = /[\u0400-\u052f\u1c80-\u1c8f\u2de0-\u2dff\ua640-\ua69f\u{1e030}-\u{1e08f}]/u
const inlineQuote = /“[^“”]*”|(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/g

const pages = new Map()
for (const path of readdirSync(new URL(skills, root), { recursive: true })) {
  if (!path.endsWith('.md') || basename(path) === 'CHANGELOG.md') continue
  const file = join(skills, path)
  pages.set(file, read(file))
}

test('each Russian literal is verbatim in its source and used in a skill', () => {
  assert.ok(entries.length)
  assert.equal(new Set(literals).size, entries.length)
  const roots = {
    'cli-message': ['cli/conport/src/', 'plugins/conport-orca/src/'],
    template: [skills],
  }
  for (const { text, kind, source } of entries) {
    assert.match(text, cyrillic)
    assert.ok(roots[kind]?.some(prefix => source.startsWith(prefix)) && !source.split('/').includes('..'), source)
    assert.ok(read(source).includes(text), source + ' does not contain ' + text)
    assert.ok([...pages.values()].some(body => body.includes(text)), 'Unused literal: ' + text)
  }
})

// The same rule checks the published copies of these pages.
// Mask only verbatim matches, keeping line numbers and nearby prose intact.
function languageErrors(file, body, allowed) {
  function mask(quoted) {
    for (const text of allowed) {
      if (quoted.includes(text)) quoted = quoted.replaceAll(text, text.replace(/[^\n]/g, '\0'))
    }
    return quoted
  }

  const lines = body.split('\n')
  const checked = lines.slice()
  let fence, start
  for (const [i, line] of lines.entries()) {
    const marker = line.trimEnd().match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (fence) {
      // Only a bare run of the same marker, at least as long, closes the block.
      if (marker && marker[1].startsWith(fence) && !marker[2]) {
        const sample = mask(lines.slice(start, i).join('\n'))
        if (i > start) checked.splice(start, i - start, ...sample.split('\n'))
        fence = undefined
      }
    } else if (marker && (marker[1].startsWith('~') || !marker[2].includes('`'))) {
      fence = marker[1]
      start = i + 1
    } else if (cyrillic.test(line)) {
      checked[i] = line.replace(inlineQuote, mask)
    }
  }
  return checked.flatMap((line, i) => cyrillic.test(line) ? [file + ':' + (i + 1) + ': ' + lines[i].trim()] : [])
}

test('skills use Cyrillic only in quoted CLI messages and templates', () => {
  const errors = [...pages].flatMap(([file, body]) => languageErrors(file, body, literals))
  assert.deepEqual(errors, [], errors.join('\n'))
})

test('unquoted or unlisted Cyrillic fails even next to a valid quote', () => {
  for (const [sample, errorLine] of [
    ['English проверено', 1],
    ['“план без спеки” проверено', 1],
    ['план без спеки', 1],
    ['`Точка входа (cli/conport)`', 1],
    ['“Точка входа”', 1],
    ['“план без спеки проверено”', 1],
    ['```\nпроверено\n```', 2],
    ['~~~\nплан без спеки\n~~~\nплан без спеки', 4],
    ['    ```\nплан без спеки\n```', 2],
    ['```x``` text\nплан без спеки\n```', 2],
  ]) {
    const errors = languageErrors('example.md', sample, ['план без спеки'])
    const fragment = sample.split('\n')[errorLine - 1].trim()
    assert.deepEqual(errors, ['example.md:' + errorLine + ': ' + fragment], sample)
  }
})

test('listed literals may appear in quotes, inline code and fenced blocks', () => {
  for (const sample of [
    '“план без спеки”',
    '`план без спеки`',
    '``план без спеки``',
    '```text\nплан без спеки\n```',
    '   ~~~`x`\nплан без спеки\n   ~~~',
    '~~~~\n~~~\n```\nплан без спеки\n~~~~~',
  ]) {
    assert.deepEqual(languageErrors('example.md', sample, ['план без спеки']), [], sample)
  }
})
