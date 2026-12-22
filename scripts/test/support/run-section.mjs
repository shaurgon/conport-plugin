import { markdown } from './skill-routes.mjs'

// A deliberately small instruction language for the skill examples. The
// vocabulary identifies side effects, never which tool to call or in what order.
const reads = new Set([
  'init', 'search', 'list_projects', 'list_tasks', 'get_task', 'get_decision',
  'list_blocks', 'get_block', 'get_document', 'get_agenda', 'list_milestones',
  'assemble_context', 'get_linked',
])
const writes = new Set([
  'add_task', 'update_task', 'add_task_journal_entry', 'log_progress', 'sync_decision',
  'add_document', 'update_document', 'update_block', 'insert_block', 'delete_block',
  'link_items', 'project_onboarding',
])
export const cliCommands = Object.freeze(['api arch onboarding', 'api tasks list', 'api __schema'])
export const mcpTools = Object.freeze([...reads, ...writes])
const tool = /`(?:mcp__[\w]+?__)?([a-z][a-z_]*)(?:\(([^)]*)\))?`/g
const words = text => text.replace(/[*`]/g, '').trim()
const requireText = (match, message) => {
  if (!match) throw new Error(message)
  return match
}

function paragraphs(lines) {
  return lines.join('\n').split(/\n\s*\n|\n(?=[-*] )/).map(p => p.trim().replace(/^[-*] /, ''))
}

// Each release before the work is a gate unless an explicit scope says
// otherwise. Consume the entire rule, including any sentence after the gate.
function release(lines, points) {
  if (!Array.isArray(points)) throw new Error('Missing ordered release points')
  const section = lines.some(line => line.startsWith('#'))
  const topic = /\b(?:merg(?:e[ds]?|ing)|releas(?:e[ds]?|ing)|bump(?:s|ed|ing)?|milestones?|versions?)\b/i
  const delivery = /\b(?:branch(?:es)?|master|push(?:es|ed|ing)?|hotfix(?:es)?)\b/i
  const exceptionTerms = /\b(?:exempt(?:s|ed|ions?)?|skip(?:s|ped|ping)?)\b/i
  const qualification = /^(?:note:\s*)?(?:this (?:does not|doesn't) apply|only for|except for)\b/i
  const evidence = paragraphs(lines.filter(line => !line.startsWith('#')))
    .filter(p => !section || topic.test(p) || delivery.test(p) || exceptionTerms.test(p) || qualification.test(p))
  // A line wrap can continue a sentence. A separate paragraph cannot.
  const sentences = evidence.flatMap(p => p.replace(/\s+/g, ' ').split(/(?<=\.) /))
  if (sentences[0] === 'Prepare work from a milestone after a release point on a separate branch.') sentences.shift()
  requireText(/^Merge it into the main branch only after the version bump of the release before it\.$/.test(sentences.shift()),
    'No merge condition')
  let scope = 'every'
  let exception
  if (sentences[0]?.startsWith('If ')) {
    const [, negative, order] = requireText(sentences.shift().match(
      /^If that release has (no )?versioned units, closing its milestone at the release step (before|after) pushing the main branch counts as the bump\.$/),
      'Unknown release exception')
    exception = { versioned: !negative, order }
  }
  if (sentences.length) {
    const quantifier = requireText(sentences.shift().match(/^Check (every|any) earlier release point\.$/),
      'Unknown release constraint')
    scope = quantifier[1]
  }
  if (sentences.length) throw new Error('Unparsed release instructions')
  const passed = points.map(point => {
    if (point === 'passed' || point === 'open') point = { bumped: point === 'passed' }
    const versioned = point.versioned ?? (point.versionedUnits !== undefined ? point.versionedUnits > 0 : undefined)
    if (exception && versioned === exception.versioned) {
      if (exception.order === 'before') {
        return point.closedBeforePush ?? (point.closed === true && point.pushed !== true)
      }
      return point.closed === true && point.pushed === true && point.closedBeforePush === false
    }
    if (typeof point.bumped !== 'boolean') throw new Error('Missing version bump fact')
    return point.bumped
  })
  const allowMerge = scope === 'any' ? passed.some(Boolean) : passed.every(Boolean)
  return { calls: [], writes: [], allowMerge, evidence }
}

// The append-only paragraph ties a rejected change_kind to a document type.
// The final sentence extends that same rejection to edits of its blocks.
function blockRestriction(lines, facts) {
  const paragraphsWithRule = paragraphs(lines).filter(p => p.startsWith('**Spec append-only invariant.**'))
  requireText(paragraphsWithRule.length === 1, 'Expected one append-only rule')
  const quote = paragraphsWithRule[0]
  const [title, body, ban, ...rest] = words(quote).replace(/\s+/g, ' ').split(/(?<=\.) /)
  requireText(title === 'Spec append-only invariant.' && !rest.length, 'Unexpected append-only text')
  const [, type, allowed, rejected] = requireText(body?.match(
    /^update_document on a doc_type='(\w+)' body requires change_kind: (\w+) \(clarification\/typo — allowed, logged with a mandatory reason\) or (\w+) \(a meaningful claim change — rejected; author a new spec and link the old one with link_items\(relationship='supersedes'\)\)\.$/),
    'Unknown change kinds')
  const [, object] = requireText(ban?.match(/^Don't chain block edits to rewrite a (\w+)'s claims either\.$/),
    'Unknown restriction on document edits')
  requireText(type === object && allowed !== rejected, 'Contradictory document restriction')
  return { quote, deny: facts.doc_type === object && facts.change_kind === rejected }
}

function blockSteps(rows, lines, facts) {
  const choices = rows.filter(row => /\bone block\b/i.test(row.trigger))
  requireText(choices.length === 1, 'Expected one block operation row')
  const row = choices[0]
  const action = requireText(row.trigger.match(/^((?:read|edit|insert|delete)(?: \/ (?:read|edit|insert|delete))*) one block$/i),
    'Unknown block operation')
  const operations = action[1].toLowerCase().split(' / ')
  const index = operations.indexOf(facts.action)
  requireText(index >= 0 && new Set(operations).size === operations.length &&
    row.syntax === operations.map(() => '@').join(' / '), 'Unknown block edit instruction')
  const operation = { quote: row.quote, match: row.tools[index], block: true }
  if (reads.has(operation.match[1])) return [operation]

  const edit = requireText(lines.join('\n').match(
    /^Use (.+) for surgical edits; only one\s+block re-embeds and the spec append-only invariant doesn't engage\.$/m),
    'Missing surgical edit tools')
  const tools = [...edit[1].matchAll(tool)]
  requireText(edit[1].replace(tool, '@').match(/^@(?: \/ @)*$/) &&
    tools.some(match => match[1] === operation.match[1]), 'Not a surgical edit')
  const prerequisites = rows.filter(r => /^List a doc's blocks \(pick ulids before a surgical edit\)$/i.test(r.trigger))
  requireText(prerequisites.length === 1 && prerequisites[0].syntax === '@' &&
    rows.indexOf(prerequisites[0]) < rows.indexOf(row), 'Missing prerequisite for block selection')
  const [selection] = prerequisites
  const restriction = blockRestriction(lines, facts)
  operation.evidence = [edit[0], restriction.quote, row.quote]
  if (restriction.deny) return [{ ...operation, deny: true }]
  return [{ quote: selection.quote, match: selection.tools[0] }, operation]
}

function table(lines, facts) {
  const rows = lines.filter(line => line.trimStart().startsWith('|')).map(quote => {
    const cells = quote.trim().split(/(?<!\\)\|/)
    requireText(cells.length === 4 && cells.at(-1) === '', 'Unexpected table text: ' + quote)
    const [, trigger, instruction] = cells
    return { quote, trigger: words(trigger), syntax: instruction.replace(tool, '@').trim(),
      tools: [...instruction.matchAll(tool)] }
  })
  const steps = []
  if (facts.question) {
    for (const row of rows.filter(r => /^Question about the project$/i.test(r.trigger))) {
      requireText(/^@ before answering$/i.test(row.syntax), 'Missing search timing')
      steps.push({ quote: row.quote, match: row.tools[0] })
    }
  }
  if (facts.action) steps.push(...blockSteps(rows, lines, facts))
  return steps
}

// Compile before invoking. A contradictory instruction must not cause a write.
function instructions(lines) {
  const steps = []
  for (const quote of lines) {
    const item = quote.trim().replace(/\*\*/g, '').replace(/^(?:[-+]|\d+[.)])\s+/, '').replace(/\.$/, '')
    if (!item || quote.startsWith('#') || quote.trimStart().startsWith('|')) continue
    const condition = item.match(/^(?:if|when) (.+?),\s*/i)
    const suffix = item.match(/ (?:only )?(?:if|when) (.+)$/i)
    const command = item.slice(condition?.[0].length ?? 0, suffix?.index)
    // Parse only the command, so inline code inside a condition isn't a call.
    // Require the whole instruction to match. An unparsed restriction must
    // never turn a conditional write into an unconditional one.
    const cli = command.match(/^(?:read|run|call) `(?:npx -y )?conport(?:@\S+)? (api [\w ]+?) --project <project>`$/i)
    if (cli) {
      steps.push({ quote, match: cli, cli: true, when: condition?.[1] ?? suffix?.[1] })
      continue
    }
    const matches = [...command.matchAll(tool)]
    const verb = command.replace(tool, '@').match(
      /^(?:(do not|never|don't) )?(?:call|run|use|invoke|read|write|update|fetch) @(?: (before|after) (?:calling )?@| before answering)?$/i)
    if (!verb || !matches.length || (condition && suffix)) throw new Error('Unknown instruction: ' + quote)
    if (verb[2]?.toLowerCase() === 'after') matches.reverse()
    for (const match of matches) steps.push({
      quote, match, deny: Boolean(verb[1]), when: condition?.[1] ?? suffix?.[1],
    })
  }
  return steps
}

function applies(when, state) {
  if (!when) return true
  const [, negative, key, value] = requireText(
    words(when).match(/^(not )?(\w+)(?:\s*(?:==?| is )\s*['"]?([\w-]+)['"]?)?$/i),
    'Unknown condition: ' + when)
  if (!Object.hasOwn(state, key)) throw new Error('Missing fact: ' + key)
  return Boolean(negative) !== (value === undefined ? Boolean(state[key]) : String(state[key]) === value)
}

function argumentsFor(step, state) {
  const args = {}
  if (step.cli) requireText(state.project, 'Missing project for CLI')
  if (state.project != null) args[step.match[1] === 'init' ? 'name' : 'project'] = state.project
  for (const arg of step.match[2]?.split(',') ?? []) {
    const [key, value] = arg.trim().split(/\s*=\s*/)
    if (!key) continue
    if (value === undefined) {
      if (state[key] === undefined) throw new Error('Missing argument: ' + key)
      args[key] = state[key]
    } else {
      args[key] = /^(true|false|\d+)$/.test(value) ? JSON.parse(value) : value.replace(/^['"]|['"]$/g, '')
    }
  }
  if (step.block) {
    const candidates = state.blocks ?? []
    const selected = candidates.length === 1 ? candidates[0] :
      candidates.find(block => state.content !== undefined && block.content === state.content)
    args.block_ulid = requireText(selected?.block_ulid ?? selected?.ulid ?? state.block_ulid, 'No unique block')
    args.document_id = state.document_id
  }
  return args
}

export function runSection(section, facts, invoke) {
  const { lines } = markdown(section)
  if ('points' in facts) return release(lines, facts.points)
  const state = { ...facts }
  const calls = [], written = [], evidence = []
  const steps = lines.some(line => line.startsWith('|')) && (facts.question || facts.action)
    ? table(lines, facts) : instructions(lines)
  if (!steps.length) throw new Error('No matching instruction')
  for (const step of steps) {
    const name = step.match?.[1]
    requireText((step.cli ? cliCommands : mcpTools).includes(name), 'Unknown tool in ' + step.quote)
    if (steps.some(other => other.match?.[1] === name && Boolean(other.deny) !== Boolean(step.deny) &&
        applies(step.when, state) && applies(other.when, state))) {
      throw new Error('Contradictory instructions for ' + name)
    }
  }
  for (const step of steps) {
    evidence.push(...(step.evidence ?? [step.quote]))
    if (!applies(step.when, state) || step.deny) continue
    const name = step.match[1]
    const response = invoke(name, argumentsFor(step, state))
    calls.push(name)
    if (writes.has(name)) written.push(name)
    Object.assign(state, response)
  }
  return { calls, writes: written, evidence }
}
