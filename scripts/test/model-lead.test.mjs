import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readSection } from './support/skill-routes.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const skill = name => read('../../skills/' + name + '/SKILL.md')
const refs = '../../skills/conport/references/'
const section = (page, heading) => readSection(page, heading).replace(/\s+/g, ' ')
const start = section(skill('conport'), 'After init — MANDATORY:')

test("requires a fresh lease around every debt review", () => {
  const text = section(read(refs + 'model-debts.md'), 'Debts of the model in init')
  assert.match(text, /arch_debt/)
  const take = 'arch_debt(project, op="take", debt=ref)'
  const renew = 'arch_debt(project, op="renew", debt=ref, lease_token=token)'
  const submit = 'arch_debt(project, op="submit", debt=ref, lease_token=token, portion=portion)'
  const release = 'arch_debt(project, op="release", debt=ref, lease_token=token)'
  assert.ok(text.includes(take) && text.indexOf(renew) > text.indexOf(take))
  for (const end of [submit, release]) assert.ok(text.indexOf(end) > text.indexOf(renew), end)
  assert.match(text, /every five minutes.*before a long.*before and immediately after each review and recheck/)
  assert.match(text, /15 minutes.*arch_status.*same revision.*new token/i)
  assert.match(text, /arch check --lease-file/)
  assert.match(text, /0600/)
  assert.match(text, /lost response.*uncertain write.*source too/i)
  assert.match(text, /skip busy.*stop on vanished/i)
  assert.match(text, /changed revision.*from scratch/)
  assert.match(text, /without a portion submission.*release the lease.*ordinary .*arch check.*main or master.*reread `arch_status`/i)
})

test("never infers permission from debt count or readiness", () => {
  assert.doesNotMatch(start, /take the action of each debt|take each action/)
  assert.match(start, /model_lead.*debts_total.*email.*handle.*even above five/)
  assert.match(start, /model_lead_vacant.*no default.*decline.*lead.*answer_question/)
  assert.match(start, /onboarding.*reread.*skip.*stale/)
  const vacancy = section(read(refs + 'questions.md'), 'Model lead vacancy')
  assert.match(vacancy, /ignore.*default.*no timer/i)
  assert.match(vacancy, /no second claim.*no backfill.*decline.*only for them/i)
  assert.match(vacancy, /separate approval.*inventory/i)
  assert.doesNotMatch(skill('conport-routine'), /update_active_context/)
  assert.doesNotMatch(read(refs + 'checklist.md'), /action of each debt taken/)
  for (const [page, heading] of [['task-review', 'Execution'], ['checklist', 'CHECKLIST']]) {
    const table = readSection(read(refs + page + '.md'), heading)
    const close = table.split('\n').find(line => line.includes('`update_milestone`'))
    assert.match(close, /manual.*only .*explicit user request or at the release step/i, page)
    assert.match(close, /automatic.*only .*fresh `roadmap\.current\.close_action`.*`as_model_lead=true`/i, page)
    assert.doesNotMatch(table, /Milestone finished/i)
  }
  const progress = section(read(refs + 'knowledge.md'), 'Progress')
  assert.match(progress, /open_questions.*agreed change.*current_focus.*update_active_context/)
  assert.doesNotMatch(progress, /Context has changed/)
  const routine = section(skill('conport-routine'), 'Phase 4: Execute (autonomy_level == 2 only)')
  assert.match(routine, /as_model_lead/)
  for (const text of [routine, section(skill('conport-roadmap'), 'Release')]) {
    assert.match(text, /last epic.*get_agenda.*roadmap\.current\.close_action.*update_milestone\(project, milestone_id, status="DONE", resolution=summary, as_model_lead=true\)/)
    assert.doesNotMatch(text, /ready_to_close`\)\. Close|update_milestone\(status='DONE'/)
    assert.match(text, /never retry.*manual/i)
  }
})

test("keeps both mixed installations safe", () => {
  const text = section(read(refs + 'model-debts.md'), 'Mixed installations')
  assert.match(text, /new client.*old server.*revision.*arch_debt.*backfill.*close_action/i)
  assert.match(text, /old client.*new server.*without `arch`.*without a lease.*routine.*ready_to_close/i)
})

test("documents the implemented session and milestone contracts", () => {
  // Follow each index into its own tool pages, including the generated site copy.
  for (const base of [refs, '../../../../landing/docs-src/projects/']) {
    const local = base === refs
    const index = read(base + (local ? 'command_list.md' : 'tool-reference.md'))
    function tool(group, name) {
      const path = 'tools-' + group + '.md#' + name
      assert.ok(index.includes(path + ')'), path)
      return section(read(base + (local ? '' : 'skills/conport/references/') + path.split('#')[0]), name)
    }
    const status = tool('model', 'arch_status')
    assert.match(status, /lead_is_caller/)
    for (const key of ['`lead`', 'revision', 'leased_until']) assert.ok(status.includes(key))
    const init = tool('session', 'init')
    assert.match(init, /model_lead/)
    for (const key of ['arch', 'debts_total', 'project_focus', 'current_focus', 'roadmap.current.close_action']) assert.ok(init.includes(key), key)
    assert.match(tool('session', 'update_active_context'), /manual.*current_focus/i)
    const answer = tool('knowledge', 'answer_question')
    assert.match(answer, /expected_hash/)
    assert.match(answer, /model_lead_vacant.*decline/)
    const roadmap = tool('knowledge', 'get_agenda')
    assert.match(roadmap, /close_action/)
    const milestone = tool('tasks', 'update_milestone')
    assert.match(milestone, /as_model_lead/)
  }
})
