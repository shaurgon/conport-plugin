import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Offsets are string offsets. The migration checker also needs the complete
// span of each fence so it can reject maps that cut through a template.
export function markdown(text) {
  const headings = [], fences = [], lines = [], stack = []
  let fence
  for (const { 0: raw, index } of text.matchAll(/[^\n]*\n|[^\n]+$/g)) {
    const line = raw.trimEnd()
    const marker = line.match(/^[ \t]*(`{3,}|~{3,})(.*)$/)
    if (fence) {
      if (marker && !marker[2] && marker[1].startsWith(fence.marker)) {
        fences.push({ start: fence.start, end: index + raw.length })
        fence = undefined
      }
      continue
    }
    if (marker) {
      fence = { start: index, marker: marker[1] }
      continue
    }
    lines.push(line)
    const match = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*$/)
    if (!match) continue
    const level = match[1].length
    while (stack.length && stack.at(-1).level >= level) stack.pop().end = index
    const name = match[2]
    const entry = { level, name, chain: [...stack.map(h => h.name), name], start: index, end: text.length }
    headings.push(entry)
    stack.push(entry)
  }
  if (fence) throw new Error('Unclosed fence at offset ' + fence.start)
  return { headings, fences, lines }
}

export function findSections(headings, heading) {
  const chain = Array.isArray(heading) ? heading : heading.split(' > ')
  return headings.filter(h => chain.every((part, i) =>
    h.chain.at(i - chain.length) === part.replace(/^#+\s+/, '')))
}

export function readSection(text, heading) {
  const matches = findSections(markdown(text).headings, heading)
  if (matches.length !== 1) throw new Error('Expected one section for ' + heading)
  return text.slice(matches[0].start, matches[0].end)
}

const clean = value => value.replace(/[`*]/g, '').trim()

// | signal(s) | action | references/file.md | [Heading](URL) |
// The last cell may also be a bare URL with the heading in the action
// ("Read Heading") or in a fifth cell. A shared URL prefix can precede the map.
export function resolveTopic(start, signal) {
  const { lines } = markdown(start)
  const rows = lines.filter(line => line.trim().startsWith('|')).map(line =>
    line.trim().slice(1).split(/(?<!\\)\|/).map(clean))
  const found = rows.filter(([signals]) =>
    signals.split(/,|;|<br\s*\/?>|\s+\/\s+/).some(s => s.trim() === signal))
  if (found.length !== 1) throw new Error('Expected one route for ' + signal)
  const [, action, local, address, title] = found[0]
  const link = address?.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  const path = local?.match(/(?:^|[\s(])(?:\.\/)?(references\/[\w.-]+\.md)(?=$|[#)\s])/u)?.[1]
  const base = lines.filter(line => !line.trim().startsWith('|')).join('\n')
    .match(/https:\/\/conport\.app\/docs\/projects\/skills\/[\w-]+\/(?![\w./-])/u)?.[0]
  const href = link?.[2] ?? address?.replace(/^<|>$/g, '')
  const heading = title || link?.[1] || action?.replace(/^Read\s+/i, '')
  if (!path || !heading || !href) throw new Error('Incomplete route for ' + signal)
  const url = new URL(href, base)
  if (!/^https:\/\/conport\.app\/docs\/projects\/skills\/[\w-]+\/references\/[\w.-]+\.md$/.test(
    url.origin + url.pathname) || !url.pathname.endsWith('/' + path)) {
    throw new Error('Unmatched route for ' + signal)
  }
  return { path, url: url.href, heading }
}

export function bridgeTopic(signal) {
  const root = new URL('../../../skills/superpowers-conport/', import.meta.url)
  const start = readFileSync(new URL('SKILL.md', root), 'utf8')
  const route = resolveTopic(start, signal)
  assert.equal(route.url, 'https://conport.app/docs/projects/skills/superpowers-conport/' + route.path)
  const page = readFileSync(new URL(route.path, root), 'utf8')
  assert.deepEqual(markdown(page).headings.filter(h => h.level === 1).map(h => h.name), [route.heading])
  return readSection(page, route.heading)
}
