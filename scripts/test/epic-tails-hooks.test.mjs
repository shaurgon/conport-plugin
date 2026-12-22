// The session-epic tails loop: PostToolUse records the epics a session
// changed, Stop holds the turn while their children are open, and
// UserPromptSubmit prints the [TAILS] block only when its composition changed
// and leaves the first prompt to init when the session has an id.
// Every hook runs as the real script in a child process, in a temporary folder
// outside this repository, against a local stand-in for the ConPort REST API.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isolatedDir, isolatedEnv } from './support/isolated.mjs'

const SCRIPTS = dirname(dirname(fileURLToPath(import.meta.url)))
const TOOL_ADD = 'mcp__plugin_conport_conport__add_task'
const TOOL_UPDATE = 'mcp__plugin_conport_conport__update_task'

// Fake API: `children` is the task table (parent_task_id per row; `assignee`
// a card where the team shows assignees), `me` the caller's handle that the
// list filter assignee=me answers by (`mineFails`: that read answers 500), `tails`
// the body of GET /epic-tails, sent after `tailsDelayMs`. Every request is
// recorded. An epic read whose failure is `hang` is never answered; one whose
// failure is `held` is kept open until `holdUntil` reads are held at once, and
// then all of them get 500; `mostHeld` is the most held at once.
async function startApi() {
  const api = {
    children: [], me: null, mineFails: false,
    progress: {}, detailFailures: {}, tails: [], tailsDelayMs: 0, milestones: null, requests: [],
    held: [], holdUntil: 0, mostHeld: 0,
  }
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    api.requests.push(url)
    res.setHeader('content-type', 'application/json')
    if (url.pathname === '/api/v1/projects/prk7m2qx9d/tasks') {
      const parents = (url.searchParams.get('parent_task_ids') || '').split(',').map(Number)
      const mine = url.searchParams.get('assignee') === 'me'
      if (mine && api.mineFails) {
        res.statusCode = 500
        res.end('{}')
        return
      }
      const rows = api.children.filter((c) => parents.includes(c.parent_task_id))
        .filter((c) => !mine || c.assignee?.handle === api.me)
      const offset = Number(url.searchParams.get('offset') || 0)
      const limit = Number(url.searchParams.get('limit') || 50)
      res.end(JSON.stringify({ tasks: rows.slice(offset, offset + limit), total: rows.length }))
    } else if (/^\/api\/v1\/projects\/prk7m2qx9d\/tasks\/\d+$/.test(url.pathname)) {
      const id = Number(url.pathname.split('/').at(-1))
      if (api.detailFailures[id] === 'hang') {
        return
      }
      if (api.detailFailures[id] === 'held') {
        api.held.push(res)
        api.mostHeld = Math.max(api.mostHeld, api.held.length)
        if (api.held.length < api.holdUntil) return
        for (const r of api.held.splice(0)) {
          r.statusCode = 500
          r.end('{}')
        }
        return
      }
      if (api.detailFailures[id]) {
        res.statusCode = api.detailFailures[id]
        res.end('{}')
        return
      }
      res.end(JSON.stringify({ id, kind: 'epic', epic_progress: {
        epic_id: id, plan_tasks: 10, ordinary_added: 0, bugs: 0,
        growth_ceiling: 3, ...api.progress[id],
      } }))
    } else if (url.pathname === '/api/v1/projects/prk7m2qx9d/milestones' && api.milestones) {
      res.end(JSON.stringify(api.milestones))
    } else if (url.pathname === '/api/v1/projects/prk7m2qx9d/epic-tails') {
      const body = JSON.stringify({ tails: api.tails })
      if (api.tailsDelayMs) setTimeout(() => res.end(body), api.tailsDelayMs)
      else res.end(body)
    } else {
      res.statusCode = 404
      res.end('{}')
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  api.url = `http://127.0.0.1:${server.address().port}`
  api.close = () => new Promise((resolve) => server.close(resolve))
  return api
}

// The project comes from CONPORT_PROJECT_NAME: the folder the hook runs in
// holds no settings. `vars` is laid over the environment.
function runHook(script, payload, { api, dataDir, cwd }, vars = {}) {
  const env = isolatedEnv({
    CLAUDE_PLUGIN_DATA: dataDir,
    CONPORT_URL: api.url,
    CONPORT_API_KEY: 'cport_test_key',
    CONPORT_PROJECT_NAME: 'prk7m2qx9d',
    ...vars,
  })
  delete env.CLAUDE_PLUGIN_OPTION_API_KEY
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(SCRIPTS, script)], { env, cwd })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    child.on('error', reject)
    child.on('close', (code) => resolve({ code, out }))
    child.stdin.end(JSON.stringify(payload))
  })
}

// An MCP tool result as the harness hands it over: content blocks of JSON text.
const mcpResult = (obj) => [{ type: 'text', text: JSON.stringify(obj) }]

const child = (id, parent, status, extra = {}) => ({
  id, parent_task_id: parent, status, kind: 'task', title: `child ${id}`,
  created_at: '2026-09-01T10:00:00Z', started_at: null, ...extra,
})

async function withEnv(fn) {
  const api = await startApi()
  try {
    await fn({ api, dataDir: isolatedDir(), cwd: isolatedDir() })
  } finally {
    await api.close()
  }
}

const addUnderEpic = (ctx, session, epicId, taskId, title = `Epic ${epicId}`) =>
  runHook('track-session-epics.js', {
    session_id: session,
    tool_name: TOOL_ADD,
    tool_input: { project: 'prk7m2qx9d', title: `child ${taskId}`, parent_task_id: epicId },
    tool_response: mcpResult({
      id: taskId, summary: 'created',
      epic_progress: { epic_id: epicId, epic_title: title, open_children: 1, total_children: 1 },
    }),
  }, ctx)

const stop = (ctx, session, extra = {}, vars = {}) =>
  runHook('stop-epic-tails.js', { session_id: session, stop_hook_active: false, ...extra }, ctx, vars)

test('a session that grew its epic past three open children gets the whole list at Stop', () => withEnv(async (ctx) => {
  for (const id of [51, 52, 53, 54, 55]) await addUnderEpic(ctx, 's1', 50, id, 'Review follow-ups')
  ctx.api.children = [51, 52, 53, 54, 55].map((id) => child(id, 50, 'TODO'))
    .concat([child(56, 50, 'DONE')])

  const { code, out } = await stop(ctx, 's1')
  assert.equal(code, 0)
  const verdict = JSON.parse(out)
  assert.equal(verdict.decision, 'block')
  assert.match(verdict.reason, /task-50 Review follow-ups — 5 open/)
  for (const id of [51, 52, 53, 54, 55]) assert.match(verdict.reason, new RegExp(`task-${id} \\[TODO\\]`))
  assert.doesNotMatch(verdict.reason, /task-56/)
}))

test('the Stop reason says the epic is not done and orders each open child dispatched or its blocker named', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  const [first, ...rest] = JSON.parse((await stop(ctx, 's1')).out).reason.split('\n')
  assert.match(first, /^\[TAILS\] /)
  assert.ok(first.includes('the epic is not done: dispatch these now, or name the reason each cannot start'), first)
  // The old wording made the hold conditional and let the turn end with the work left.
  assert.doesNotMatch(first, /If this turn reports|end the turn as planned|name them to the user/)
  for (const line of rest) assert.doesNotMatch(line, /Finish|then close/)
}))

test('an epic with a single open child is listed too — no near-closing threshold for session epics', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 40, 41)
  ctx.api.children = [child(41, 40, 'IN_PROGRESS')]
  const verdict = JSON.parse((await stop(ctx, 's1')).out)
  assert.match(verdict.reason, /task-41 \[IN_PROGRESS\]/)
}))

const ME = { handle: 'usme000000', email: 'me@example.com', former_member: false }
const ANN = { handle: 'usann00000', email: 'ann@example.com', former_member: false }
const BOB = { handle: 'usbob00000', email: null, former_member: false }

test('a child another member leads is named with its lead and never ordered dispatched', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.me = ME.handle
  ctx.api.children = [
    child(51, 50, 'TODO', { assignee: null }),
    child(52, 50, 'IN_PROGRESS', { assignee: ME }),
    child(53, 50, 'IN_PROGRESS', { assignee: ANN }),
    child(54, 50, 'TODO', { assignee: BOB }),
  ]
  const verdict = JSON.parse((await stop(ctx, 's1')).out)
  assert.equal(verdict.decision, 'block')
  const lines = verdict.reason.split('\n')
  assert.ok(lines.includes('  · task-51 [TODO] child 51'), verdict.reason)
  assert.ok(lines.includes('  · task-52 [IN_PROGRESS] child 52'), verdict.reason)
  assert.ok(lines.includes('  · task-53 [IN_PROGRESS] child 53 — led by ann@example.com, not yours to dispatch'), verdict.reason)
  assert.ok(lines.includes('  · task-54 [TODO] child 54 — led by usbob00000, not yours to dispatch'), verdict.reason)
}))

test('tails whose open children all have another lead hold nothing', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 53)
  ctx.api.me = ME.handle
  ctx.api.children = [child(53, 50, 'IN_PROGRESS', { assignee: ANN }), child(56, 50, 'DONE', { assignee: ME })]
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('a child that becomes free is held again', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 53)
  ctx.api.me = ME.handle
  ctx.api.children = [child(53, 50, 'IN_PROGRESS', { assignee: ANN })]
  assert.equal((await stop(ctx, 's1')).out, '')
  ctx.api.children = [child(53, 50, 'TODO', { assignee: null })]
  assert.equal(JSON.parse((await stop(ctx, 's1')).out).decision, 'block')
}))

test('the own-children read is skipped where no child has an assignee', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  await stop(ctx, 's1')
  assert.ok(!ctx.api.requests.some((u) => u.searchParams.get('assignee')), 'no assignee=me read')
}))

test('when the own-children read fails every assigned child counts as led by another', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.me = ME.handle
  ctx.api.mineFails = true
  ctx.api.children = [child(51, 50, 'TODO', { assignee: null }), child(52, 50, 'IN_PROGRESS', { assignee: ME })]
  const lines = JSON.parse((await stop(ctx, 's1')).out).reason.split('\n')
  assert.ok(lines.includes('  · task-51 [TODO] child 51'))
  assert.ok(lines.includes('  · task-52 [IN_PROGRESS] child 52 — led by me@example.com, not yours to dispatch'))
}))

test('a session that changed no epic gets nothing at Stop and spends no request', () => withEnv(async (ctx) => {
  // A write on a root task: the server echoes no epic_progress.
  await runHook('track-session-epics.js', {
    session_id: 's1', tool_name: TOOL_UPDATE,
    tool_input: { project: 'prk7m2qx9d', task_id: 7, status: 'DONE' },
    tool_response: mcpResult({ id: 7, status: 'DONE', summary: 'closed' }),
  }, ctx)
  ctx.api.children = [child(51, 50, 'TODO')]
  const { code, out } = await stop(ctx, 's1')
  assert.equal(code, 0)
  assert.equal(out, '')
  assert.equal(ctx.api.requests.length, 0)
}))

test("another session's epics are not this session's tails", () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 'other', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('Stop stays silent once every child of the session epics is closed', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'DONE'), child(52, 50, 'CANCELLED')]
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('Stop holds a turn only once per stop cycle', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal((await stop(ctx, 's1', { stop_hook_active: true })).out, '')
}))

// GET /epic-tails rows as the server builds them: open_tasks in the order it
// sends them, closable exactly when none is open, and an imperative
// suggested_action either way.
const openTail = (id, openIds) => ({
  epic_id: id, title: `Epic ${id}`, milestone_id: null, closable: false,
  open_tasks: openIds.map((t) => ({ id: t, title: `child ${t}`, status: 'TODO' })),
  suggested_action: `Finish ${openIds.map((t) => `task-${t}`).join(', ')}, then close epic task-${id} with a resolution`,
})
const closableTail = (id) => ({
  epic_id: id, title: `Epic ${id}`, milestone_id: null, closable: true, open_tasks: [],
  suggested_action: `Close epic task-${id} with a resolution`,
})

const INIT = /^ConPort: load the conport skill, then call ConPort init before responding\.$/m
const tailsCache = (ctx) => join(ctx.dataDir, 'hook_state', 'epic_tails_prk7m2qx9d.json')
const promptContext = async (ctx, session = 's1', vars) => {
  const { code, out } = await runHook('user-prompt-submit.js', { session_id: session ?? undefined, prompt: 'hi' }, ctx, vars)
  assert.equal(code, 0)
  return out ? JSON.parse(out).hookSpecificOutput.additionalContext : ''
}
const tailLines = (context) => context.split('\n').filter((l) => l.startsWith('[TAILS]'))
// The first prompt of a session is init's turn; spend it with no tails so the
// next prompt is an ordinary one that may print the block.
const pastFirstPrompt = async (ctx, session = 's1') => {
  const tails = ctx.api.tails
  ctx.api.tails = []
  assert.match(await promptContext(ctx, session), INIT)
  ctx.api.tails = tails
  rmSync(tailsCache(ctx))
}

const held = async (ctx, session) => {
  const { code, out } = await stop(ctx, session)
  assert.equal(code, 0)
  return out ? JSON.parse(out).decision === 'block' : false
}

test('Stop does not hold a later turn on the same composition of tails', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO'), child(52, 50, 'IN_PROGRESS')]
  assert.equal(await held(ctx, 's1'), true)
  assert.equal((await stop(ctx, 's1')).out, '')                   // next turn, same tails
  ctx.api.children = [child(51, 50, 'TODO', { title: 'renamed' }), child(52, 50, 'IN_PROGRESS')]
  assert.equal(await held(ctx, 's1'), false)                      // a title is not composition
  assert.equal(await held(ctx, 's2'), false)                      // s2 changed no epic
  await addUnderEpic(ctx, 's2', 50, 51)
  assert.equal(await held(ctx, 's2'), true)                       // per-session memory
}))

test('Stop holds again once the composition of tails changes', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO'), child(52, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), true)

  ctx.api.children = [child(51, 50, 'IN_PROGRESS'), child(52, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), false)                      // a status move is not a new tail

  ctx.api.children = [child(51, 50, 'IN_PROGRESS'), child(52, 50, 'DONE')]
  assert.equal(await held(ctx, 's1'), true)                       // a child closed
  assert.equal(await held(ctx, 's1'), false)

  ctx.api.children.push(child(53, 50, 'TODO'))
  assert.equal(await held(ctx, 's1'), true)                       // a new child appeared
  assert.equal(await held(ctx, 's1'), false)

  await addUnderEpic(ctx, 's1', 60, 61)
  ctx.api.children.push(child(61, 60, 'TODO'))
  const reason = JSON.parse((await stop(ctx, 's1')).out).reason   // a new epic joined
  assert.match(reason, /task-50 Epic 50 — 2 open/)
  assert.match(reason, /task-60 Epic 60 — 1 open/)
  assert.equal(await held(ctx, 's1'), false)
}))

const milestone = (sequence, epicIds, isRelease = false) => ({
  sequence, is_release: isRelease, status: 'OPEN',
  epics: epicIds.map((id) => ({ task_id: id })),
})
const NO_RELEASE = /has no release milestone/

test('Stop lists only the epics the nearest release waits for', () => withEnv(async (ctx) => {
  for (const [epic, task] of [[50, 51], [60, 61], [70, 71], [80, 81]]) await addUnderEpic(ctx, 's1', epic, task)
  ctx.api.children = [child(51, 50, 'TODO'), child(61, 60, 'TODO'), child(71, 70, 'TODO'), child(81, 80, 'TODO')]
  // 50 before the release, 60 on the release point, 70 after it, 80 on no milestone
  ctx.api.milestones = [milestone(3, [70]), milestone(1, [50]), milestone(2, [60], true)]
  const reason = JSON.parse((await stop(ctx, 's1')).out).reason
  assert.match(reason, /task-50 /)
  assert.match(reason, /task-60 /)
  assert.doesNotMatch(reason, /task-70 /)
  assert.doesNotMatch(reason, /task-80 /)
  assert.doesNotMatch(reason, NO_RELEASE)
}))

test('Stop stays silent when every open tail is past the nearest release', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 70, 71)
  ctx.api.children = [child(71, 70, 'TODO')]
  ctx.api.milestones = [milestone(1, [], true), milestone(2, [70])]
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('a roadmap with no release point lists every tail and says to create one', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  await addUnderEpic(ctx, 's1', 80, 81)
  ctx.api.children = [child(51, 50, 'TODO'), child(81, 80, 'TODO')]
  ctx.api.milestones = [milestone(1, [50])]
  const reason = JSON.parse((await stop(ctx, 's1')).out).reason
  assert.match(reason, /task-50 /)
  assert.match(reason, /task-80 /)
  assert.match(reason, NO_RELEASE)
  assert.equal(await held(ctx, 's1'), false)                      // same composition
  ctx.api.milestones = [milestone(1, [50]), milestone(2, [], true)]
  const after = JSON.parse((await stop(ctx, 's1')).out).reason    // release created: new composition
  assert.match(after, /task-50 /)
  assert.doesNotMatch(after, /task-80 /)
  assert.doesNotMatch(after, NO_RELEASE)
}))

test('no release point and nothing open: no hold just to nag', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'DONE')]
  ctx.api.milestones = []
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('an unreadable roadmap lists every tail without the release reminder', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]                      // milestones route answers 404
  const reason = JSON.parse((await stop(ctx, 's1')).out).reason
  assert.match(reason, /task-50 /)
  assert.doesNotMatch(reason, NO_RELEASE)
}))

test('a child reopened after every tail closed is held again', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), true)
  ctx.api.children = [child(51, 50, 'DONE')]
  assert.equal(await held(ctx, 's1'), false)                      // nothing open
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), true)                       // reopened: a change
  assert.equal(await held(ctx, 's1'), false)
}))

test('a failed Stop fetch neither holds nor resets the held composition', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), true)
  const url = ctx.api.url
  ctx.api.url = 'http://127.0.0.1:1'                             // outage
  assert.equal(await held(ctx, 's1'), false)
  ctx.api.url = url
  assert.equal(await held(ctx, 's1'), false)                      // back, unchanged: still quiet
}))

// chmod makes a folder unwritable only under POSIX permissions: on Windows the
// memory stays writable and the test would pass without its subject.
const NO_POSIX_MODES = process.platform === 'win32' && 'chmod does not make a folder unwritable on windows'
test('an unwritable Stop memory still holds the turn rather than losing it', { skip: NO_POSIX_MODES }, () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  const state = join(ctx.dataDir, 'hook_state')
  chmodSync(state, 0o500)
  try {
    assert.equal(await held(ctx, 's1'), true)
  } finally {
    chmodSync(state, 0o700)
  }
}))

test('the Stop hold and the UserPromptSubmit [TAILS] block keep separate memories', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  assert.match(await promptContext(ctx), /\[TAILS\] task-50/)
  assert.equal(await held(ctx, 's1'), true)                       // the prompt block did not count
  assert.doesNotMatch(await promptContext(ctx), /\[TAILS\]/)      // the hold did not reset it
  assert.equal(await held(ctx, 's1'), false)                      // nor the prompt the hold
}))

test('an unreadable Stop memory counts as changed, so the turn is held rather than lost', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 50, 51)
  ctx.api.children = [child(51, 50, 'TODO')]
  assert.equal(await held(ctx, 's1'), true)
  writeFileSync(join(ctx.dataDir, 'hook_state', 'stop_tails_held_s1.json'), 'not json')
  assert.equal(await held(ctx, 's1'), true)
  assert.equal(await held(ctx, 's1'), false)
}))

test('an epic that grew after work started is listed first', () => withEnv(async (ctx) => {
  await addUnderEpic(ctx, 's1', 60, 61)   // touched first, did not grow
  await addUnderEpic(ctx, 's1', 70, 71)   // grew after its first child started
  ctx.api.children = [
    child(61, 60, 'TODO', { created_at: '2026-09-01T10:00:00Z' }),
    child(62, 60, 'DONE', { created_at: '2026-09-01T10:00:00Z', started_at: '2026-09-02T10:00:00Z' }),
    child(71, 70, 'TODO'),
    child(72, 70, 'DONE', { created_at: '2026-09-01T10:00:00Z', started_at: '2026-09-02T10:00:00Z' }),
  ]
  ctx.api.progress[70] = { ordinary_added: 1 }
  const reason = JSON.parse((await stop(ctx, 's1')).out).reason
  const grown = reason.indexOf('[TAILS] task-70')
  const plain = reason.indexOf('[TAILS] task-60')
  assert.ok(grown > -1 && plain > -1, reason)
  assert.ok(grown < plain, reason)
  assert.match(reason, /task-70 Epic 70 \(grew after work started\)/)
  assert.doesNotMatch(reason, /task-60 Epic 60 \(grew/)
}))

test('a child status change recorded from a plain-object result makes its epic a session epic', () => withEnv(async (ctx) => {
  await runHook('track-session-epics.js', {
    session_id: 's1', tool_name: TOOL_UPDATE,
    tool_input: { project: 'prk7m2qx9d', task_id: 81, status: 'IN_PROGRESS' },
    tool_response: { id: 81, status: 'IN_PROGRESS', epic_progress: { epic_id: 80, epic_title: 'Epic 80' } },
  }, ctx)
  ctx.api.children = [child(81, 80, 'IN_PROGRESS')]
  assert.match(JSON.parse((await stop(ctx, 's1')).out).reason, /task-80 Epic 80/)
}))

// The project of a tool call is its `project` argument, recorded as it was given;
// a call that names none — the `project_id` of an earlier surface included —
// leaves no record.
test('the session record holds the project the tool call named in `project`', () => withEnv(async (ctx) => {
  const record = (session, input) => runHook('track-session-epics.js', {
    session_id: session, tool_name: TOOL_UPDATE, tool_input: { task_id: 81, status: 'IN_PROGRESS', ...input },
    tool_response: { id: 81, status: 'IN_PROGRESS', epic_progress: { epic_id: 80, epic_title: 'Epic 80' } },
  }, ctx)
  await record('s1', { project: 'k7m2qx9d/my-proj' })
  await record('s2', { project_id: 99 })
  await record('s3', { project: '' })
  const file = (session) => join(ctx.dataDir, 'hook_state', `session_epics_${session}.jsonl`)
  assert.deepEqual(JSON.parse(readFileSync(file('s1'), 'utf8')), { project: 'k7m2qx9d/my-proj', epic_id: 80, title: 'Epic 80' })
  assert.equal(existsSync(file('s2')), false)
  assert.equal(existsSync(file('s3')), false)
}))

test('an unreadable add_task result still records the epic named in its input', () => withEnv(async (ctx) => {
  // Content blocks as the harness hands them over, carrying non-JSON text.
  await runHook('track-session-epics.js', {
    session_id: 's1', tool_name: TOOL_ADD,
    tool_input: { project: 'prk7m2qx9d', title: 'x', parent_task_id: 90 },
    tool_response: [{ type: 'text', text: 'created task-91' }],
  }, ctx)
  ctx.api.children = [child(91, 90, 'TODO')]
  assert.match(JSON.parse((await stop(ctx, 's1')).out).reason, /\[TAILS\] task-90 — 1 open\n {2}· task-91/)
}))

test('a readable add_task payload without the epic echo records nothing, even with a parent in the input', () => withEnv(async (ctx) => {
  await runHook('track-session-epics.js', {
    session_id: 's1', tool_name: TOOL_ADD,
    tool_input: { project: 'prk7m2qx9d', title: 'x', parent_task_id: 90 },
    tool_response: mcpResult({ id: 91, summary: 'created' }),
  }, ctx)
  ctx.api.children = [child(91, 90, 'TODO')]
  assert.equal((await stop(ctx, 's1')).out, '')
}))

test('without a project the first prompt keeps the short init reminder and makes no tails request', () => withEnv(async (ctx) => {
  const vars = { CONPORT_PROJECT_NAME: '' }
  assert.equal(await promptContext(ctx, 's1', vars), 'ConPort: run mcp__conport__init() before responding.')
  assert.equal(await promptContext(ctx, 's1', vars), '')
  assert.deepEqual(ctx.api.requests, [])
}))

test('the first prompt of a session leaves the [TAILS] block to init but remembers its composition', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  const first = await promptContext(ctx)
  assert.match(first, INIT)
  assert.doesNotMatch(first, /\[TAILS\]/)
  rmSync(tailsCache(ctx))
  const second = await promptContext(ctx)
  assert.doesNotMatch(second, INIT)
  assert.doesNotMatch(second, /\[TAILS\]/)                         // same composition: still quiet
  ctx.api.tails = [openTail(50, [51, 52])]
  rmSync(tailsCache(ctx))
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-50 Epic 50 — open: task-51, task-52'])
}))

test('without a session id repeated init reminders still allow changed tails through', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  const first = await promptContext(ctx, null)
  assert.match(first, INIT)
  assert.deepEqual(tailLines(first), ['[TAILS] task-50 Epic 50 — open: task-51'])
  const same = await promptContext(ctx, null)
  assert.match(same, INIT)
  assert.deepEqual(tailLines(same), [])
  ctx.api.tails = [openTail(50, [51, 52])]
  rmSync(tailsCache(ctx))
  const changed = await promptContext(ctx, null)
  assert.match(changed, INIT)
  assert.deepEqual(tailLines(changed), ['[TAILS] task-50 Epic 50 — open: task-51, task-52'])
}))

test('a closable tail keeps the close action the server suggests', () => withEnv(async (ctx) => {
  ctx.api.tails = [closableTail(60)]
  await pastFirstPrompt(ctx)
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-60 Epic 60 — Close epic task-60 with a resolution'])
}))

test('a tail with no open children listed prints the server action, never an empty "open:"', () => withEnv(async (ctx) => {
  const { open_tasks: _, ...noList } = closableTail(70)
  ctx.api.tails = [
    { ...closableTail(60), closable: false },                     // flag says open, list is empty
    { ...noList, closable: undefined },                          // neither flag nor list
  ]
  await pastFirstPrompt(ctx)
  const context = await promptContext(ctx)
  assert.deepEqual(tailLines(context), [
    '[TAILS] task-60 Epic 60 — Close epic task-60 with a resolution',
    '[TAILS] task-70 Epic 70 — Close epic task-70 with a resolution',
  ])
  assert.doesNotMatch(context, /open:/)
}))

test('a tail with open children is a reference to them, never an order to finish them', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [52, 51]), closableTail(60)]
  await pastFirstPrompt(ctx)
  const context = await promptContext(ctx)
  assert.deepEqual(tailLines(context), [
    '[TAILS] task-50 Epic 50 — open: task-52, task-51',             // in the order the server sent
    '[TAILS] task-60 Epic 60 — Close epic task-60 with a resolution',
  ])
  assert.doesNotMatch(context, /Finish/)
}))

// Which tails are the caller's — their own epics and free ones in a shared
// team — is the route's filter: the hook prints what the route answers and
// adds nothing of its own.
test('prints only the tails the route answers', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  const context = await promptContext(ctx)
  assert.deepEqual(tailLines(context), ['[TAILS] task-50 Epic 50 — open: task-51'])
  const reads = ctx.api.requests.filter((u) => u.pathname === '/api/v1/projects/prk7m2qx9d/epic-tails')
  assert.ok(reads.length > 0)
  for (const url of reads) assert.equal(url.searchParams.get('assignee'), null)
}))

test('a tails cache written in the old ready-made line format is not served', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  writeFileSync(tailsCache(ctx), JSON.stringify({
    fetched_at: Date.now(), ok: true,
    lines: ['[TAILS] task-50 Epic 50 — Finish task-51, then close epic task-50 with a resolution'],
  }))
  const context = await promptContext(ctx)
  assert.deepEqual(tailLines(context), ['[TAILS] task-50 Epic 50 — open: task-51'])
  assert.doesNotMatch(context, /Finish/)
}))

test('the UserPromptSubmit [TAILS] block is printed only when its composition changes', () => withEnv(async (ctx) => {
  const cache = tailsCache(ctx)
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  assert.match(await promptContext(ctx), /\[TAILS\] task-50/)
  assert.doesNotMatch(await promptContext(ctx), /\[TAILS\]/)       // cached, unchanged
  rmSync(cache)
  assert.doesNotMatch(await promptContext(ctx), /\[TAILS\]/)       // re-fetched, unchanged
  assert.doesNotMatch(await promptContext(ctx, 's2'), /\[TAILS\]/) // a new session: init shows it
  assert.doesNotMatch(await promptContext(ctx, 's2'), /\[TAILS\]/) // and it stays quiet after

  ctx.api.tails = [closableTail(50)]
  rmSync(cache)
  assert.match(await promptContext(ctx), /\[TAILS\] task-50 Epic 50 — Close epic task-50/)
  assert.ok(JSON.parse(readFileSync(cache, 'utf8')).ok)
}))

// A task write changes the tails at once; the cached rows would keep naming a
// child closed a moment ago for the rest of the cache's life.
const writeTask = (ctx, toolName, toolInput, toolResponse) => runHook('track-session-epics.js', {
  session_id: 's1', tool_name: toolName, tool_input: toolInput, tool_response: toolResponse,
}, ctx)

test('closing a child drops the cached tails, so the next prompt no longer names it open', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-50 Epic 50 — open: task-51'])
  ctx.api.tails = [closableTail(50)]                              // task-51 closed on the server
  await writeTask(ctx, TOOL_UPDATE, { project: 'prk7m2qx9d', task_id: 51, status: 'DONE' },
    mcpResult({ id: 51, status: 'DONE', summary: 'closed', epic_progress: { epic_id: 50, epic_title: 'Epic 50' } }))
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-50 Epic 50 — Close epic task-50 with a resolution'])
}))

test('any conport task write drops every cached tails file, an epic write without the echo included', () => withEnv(async (ctx) => {
  ctx.api.tails = [closableTail(60)]
  await pastFirstPrompt(ctx)
  await promptContext(ctx)
  const other = join(ctx.dataDir, 'hook_state', 'epic_tails_k7m2qx9d%2Fmy-proj.json')
  writeFileSync(other, JSON.stringify({ fetched_at: Date.now(), ok: true, tails: [] }))
  assert.equal(existsSync(tailsCache(ctx)), true)
  // Closing the epic itself: the server echoes no epic_progress for a root task.
  await writeTask(ctx, TOOL_UPDATE, { project: 'prk7m2qx9d', task_id: 60, status: 'DONE' },
    mcpResult({ id: 60, status: 'DONE', summary: 'closed' }))
  assert.equal(existsSync(tailsCache(ctx)), false)
  assert.equal(existsSync(other), false)                          // the cache of a project named another way
}))

test('deleting the last open child drops the cached tails, so the next prompt no longer names it open', () => withEnv(async (ctx) => {
  ctx.api.tails = [openTail(50, [51])]
  await pastFirstPrompt(ctx)
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-50 Epic 50 — open: task-51'])
  ctx.api.tails = [closableTail(50)]                              // task-51 deleted on the server
  await writeTask(ctx, 'mcp__plugin_conport_conport__delete_task', { project: 'prk7m2qx9d', task_id: 51 },
    mcpResult({ message: 'Task #51 deleted successfully', deleted: true, id: 51,
      epic_progress: { epic_id: 50, epic_title: 'Epic 50' } }))
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-50 Epic 50 — Close epic task-50 with a resolution'])
}))

test('the PostToolUse matcher sends every task write the hook tracks to it', () => {
  const hooks = JSON.parse(readFileSync(join(dirname(SCRIPTS), 'hooks', 'hooks.json'), 'utf8'))
  const [entry] = hooks.hooks.PostToolUse.filter((e) => e.hooks.some((h) => h.command.includes('track-session-epics.js')))
  const matcher = new RegExp(entry.matcher)
  for (const tool of ['add_task', 'update_task', 'delete_task']) {
    assert.match(`mcp__plugin_conport_conport__${tool}`, matcher)
  }
  assert.doesNotMatch('mcp__plugin_conport_conport__log_progress', matcher)
})

test('a tool that writes no task leaves the cached tails alone', () => withEnv(async (ctx) => {
  ctx.api.tails = [closableTail(60)]
  await pastFirstPrompt(ctx)
  await promptContext(ctx)
  await writeTask(ctx, 'mcp__plugin_conport_conport__log_progress', { project: 'prk7m2qx9d', title: 'x' },
    mcpResult({ id: 5, summary: 'logged' }))
  await writeTask(ctx, 'mcp__other__update_task', { project: 'prk7m2qx9d', task_id: 60, status: 'DONE' },
    mcpResult({ id: 60, status: 'DONE', summary: 'closed' }))
  assert.equal(existsSync(tailsCache(ctx)), true)
}))

test('a failed tails fetch neither prints nor resets what the session was shown', () => withEnv(async (ctx) => {
  const cache = tailsCache(ctx)
  ctx.api.tails = [closableTail(50)]
  await pastFirstPrompt(ctx)
  assert.match(await promptContext(ctx), /\[TAILS\] task-50/)
  rmSync(cache)
  const url = ctx.api.url
  ctx.api.url = 'http://127.0.0.1:1'                             // outage
  assert.doesNotMatch(await promptContext(ctx), /\[TAILS\]/)
  ctx.api.url = url
  rmSync(cache)
  assert.doesNotMatch(await promptContext(ctx), /\[TAILS\]/)       // back, unchanged: still quiet
}))

for (const [label, progress, marked] of [
  ['Bug-only growth', { ordinary_added: 0, bugs: 2 }, false],
  ['ordinary growth', { ordinary_added: 1, bugs: 2 }, true],
  ['outside ceiling scope', { ordinary_added: 1, growth_ceiling: null }, false],
  ['no growth despite late creation', { ordinary_added: 0 }, false],
]) {
  test('Stop reads epic_progress: ' + label, () => withEnv(async ctx => {
    await addUnderEpic(ctx, 's1', 60, 61)
    ctx.api.children = [
      child(61, 60, 'TODO', { created_at: '2026-09-05T10:00:00Z' }),
      child(62, 60, 'DONE', { started_at: '2026-09-02T10:00:00Z' }),
      child(63, 60, 'TODO', { kind: 'bug' }),
    ]
    ctx.api.progress[60] = progress
    assert.ok(ctx.api.children.every(c => !('attached_at' in c)))
    const reason = JSON.parse((await stop(ctx, 's1')).out).reason
    assert.ok(reason.includes('child 63'), 'Bugs remain visible as open work')
    assert.equal(/grew after work started/.test(reason), marked)
    assert.ok(ctx.api.requests.some(u => u.pathname.endsWith('/tasks/60')))
  }))
}

// The epic reads run side by side, so together they take one read's budget,
// not three. `held` pins it without a stopwatch: the server answers none of
// the three until all three are open at once, which reads one after another
// never are — those would wait out the stretched budget of the first, and the
// test's own timeout fails them.
for (const failure of [500, 'held']) {
  test('Stop retains all open tails when parallel epic reads fail: ' + failure, { timeout: 30000 }, () => withEnv(async ctx => {
    for (const id of [60, 70, 80]) {
      await addUnderEpic(ctx, 's1', id, id + 1)
      ctx.api.children.push(child(id + 1, id, 'TODO'))
      ctx.api.detailFailures[id] = failure
    }
    ctx.api.holdUntil = 3
    const { out } = await stop(ctx, 's1')
    const verdict = JSON.parse(out)
    assert.equal(verdict.decision, 'block')
    for (const id of [60, 70, 80]) {
      assert.ok(verdict.reason.includes('child ' + (id + 1)))
      assert.ok(ctx.api.requests.some(u => u.pathname.endsWith('/tasks/' + id)))
    }
    assert.doesNotMatch(verdict.reason, /grew after work started/)
    if (failure === 'held') assert.equal(ctx.api.mostHeld, 3, 'the three epic reads were open at once')
  }))
}

// An epic read that never answers is ended by its own budget, and the open
// child is still listed. The budgets are shrunk to half (1.5 s a read, 3 s in
// all) so the wait stays short; the reads before it are answered at once. The
// test's own timeout turns a read the budget does not end into a failure, not
// a hang.
test('Stop lists the open tails when an epic read never answers', { timeout: 30000 }, () => withEnv(async ctx => {
  await addUnderEpic(ctx, 's1', 60, 61)
  ctx.api.children.push(child(61, 60, 'TODO'))
  ctx.api.detailFailures[60] = 'hang'
  const { out } = await stop(ctx, 's1', {}, { CONPORT_HOOK_TIME_SCALE: '0.5' })
  const verdict = JSON.parse(out)
  assert.equal(verdict.decision, 'block')
  assert.ok(verdict.reason.includes('child 61'))
  assert.ok(ctx.api.requests.some(u => u.pathname.endsWith('/tasks/60')))
  assert.doesNotMatch(verdict.reason, /grew after work started/)
}))

// The tails budget is scaled like every hook budget: stretched (the default of
// the tests) it waits for an answer that takes longer than the 500 ms the hook
// has unscaled, and the block is printed.
test('a stretched tails budget waits for an answer the unscaled one would miss', () => withEnv(async (ctx) => {
  ctx.api.tails = [closableTail(60)]
  await pastFirstPrompt(ctx)
  ctx.api.tailsDelayMs = 1000
  assert.deepEqual(tailLines(await promptContext(ctx)), ['[TAILS] task-60 Epic 60 — Close epic task-60 with a resolution'])
}))
