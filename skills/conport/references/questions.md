# Questions for the user

## Answering a question

Only a person can choose an option. For delivery times and automatic
defaults see [Questions in init](#questions-in-init).

### Questions from init

The server resolves knowledge-base gaps on its own, every day. What only a person can decide reaches you as a question: `init`
returns up to three in `questions`, each with `id`, `gap_type`, `text`,
`options` (`key`, `label`, `effect` — what the server does on that answer) and
`default` (automatic only for ordinary gaps). For a model vacancy use
[the personal choice below](#model-lead-vacancy) before the ordinary rules.

1. **Ask before the work starts, one question at a time,** in your own words
   and in the user's language — `text` is English with the names filled in.
   Offer the options by their `label` and `effect` and say which one is the
   default, if any. For `doc_stale_open_question` first read
   `get_document(project, document_id, raw=true)` at the question's
   `document_id`. Locate `heading_block_ulid` and show the whole section
   before the person decides. If you need `list_blocks` to locate the heading,
   match its `document_hash` to the raw copy before showing it.
2. **Pass the user's choice** with
   `answer_question(project, question_id, option)` — `question_id` is the
   question's `id`, `option` the chosen `key`. Only for `remove` on that
   section add `expected_hash` from the raw copy shown. On `document_changed`
   reread and show the section again for a new decision. Check the resulting
   `document_hash` after removal under *POST-WRITE VERIFICATION*.
3. **Silence is not an answer.** A question the user skips or leaves unanswered
   gets no call — never answer it yourself, not even with the default. The
   server can repeat ordinary gap questions only.
4. **Read the outcome.** `outcome` is `resolved` (the server did what the
   option says), `dismissed` (left as it is for good), `deferred` (asked again
   in 30 days) or `cleared` (what it was about is gone; nothing was done). An
   `instruction` in the answer is one step for you — carry it out as part of
   this session.

For a cancelled epic, ask the question returned by init and pass the
person's choice to answer_question. Explain any loss of scenarios before the
choice, as described under [answer_question](./tools-knowledge.md#answer_question).

| Refusal | Do exactly this |
|---|---|
| `question_closed` | The question was already answered or closed: do nothing, go on |
| `unknown_option` | Ask the user the same question again with the options in `context.options`; never pick a key yourself |
| `question_not_found` | The id is not a question of this project: go on |
| `epic_not_ready` | The epic gained an open task while it was being closed: tell the user, go on |

`answer_question` can also return a refusal of the task cycle — for example
`done_needs_review` when the chosen option closes a task. Such a refusal carries
its own `message`; follow it.

## Questions in init

`init` returns up to three questions in `questions` when a person is at the
session. Each one carries `id`, `gap_type`, `text` (English, with the names
filled in), `options` (2–3, each with `key`, `label` and `effect` — what the
server does on that answer) and `default`. The automatic schedule below
applies only to ordinary gaps.

The agent asks them before the work starts, one at a time, in the user's
language, and passes the choice to
`answer_question(project, question_id, option)`, adding the condition below
for section removal. Silence is not an answer: a
question the user leaves unanswered gets no call. An unanswered ordinary gap is
handed out again a week after its last handing out, to whoever opens a session
first. A question the same person was handed twice without answering is
settled by its default, and so is one nobody answered within 30 days of its
last handing out. A question about one task — `epic_stalled_near_close`,
`parent_done_child_todo`, `task_blocked_too_long` — goes to that task's
assignee while they are a member of the team, and to anyone when there is
none or they have not received it within a week.

### Model lead vacancy

`model_lead_vacant` is a personal offer in a shared team with
`answer_question` and `arch_model_lead` available. Ask once per person per
vacancy. Ignore the compatibility field `default`. There is no timer, retry
or automatic choice, even across sessions or if debts disappear and return.
The person can return to the original offer while it remains valid.

If onboarding is also offered, explain that starting it fills a vacant
model role. After acceptance reread `arch_status` and skip a stale offer.
Send only this person's explicit answer with the issued ID. `lead` assigns
them immediately (`resolved`), with no second claim and no backfill.
`decline` dismisses the offer only for them (`dismissed`). On a closed or
unknown offer stop. Never use an old answer to replace anyone. A later
explicit request can still fill a vacancy via [arch_model_lead](tools-model.md#arch_model_lead).
Get separate approval before starting the inventory.

### Removing an open questions section

For `doc_stale_open_question`, read
`shown = get_document(project, question.document_id, raw=true)`. Locate the
section by `heading_block_ulid`. If you need `list_blocks`, check that its
`document_hash` matches the raw copy. Show the section before asking.

Only for an explicit choice of `remove` send
`answer_question(project, question_id=question.id, option='remove', expected_hash=shown.document_hash)`.
REST accepts `expected_hash` alongside `option` in the JSON body of
`POST /api/v1/projects/{project}/questions/{question_id}/answer`. Other
answers ignore the hash. The default `still_open` leaves the text intact.

On `document_changed` (409) the question stays open, even if the change
was elsewhere in the document. Reread and show the section again for a
new choice. Actual removal returns the final `document_hash` and any
`model_portion` or `warning`. After a lost reply or `expected_hash_missing`
stop and check the raw document and question state before proceeding.
Never automatically replay a removal.

### Outcomes

The answer's `outcome` is one of:

| Outcome | Meaning |
|---|---|
| `resolved` | The server did what the option says |
| `dismissed` | Left as it is, for good — the same gap is not asked about again |
| `deferred` | Asked again in 30 days at the earliest; some options also return an `instruction` — one step for the agent to carry out in the session |
| `cleared` | What the question was about is gone; nothing was done |

A refusal `question_closed` means the question was already answered or closed
— nothing to do. `unknown_option` lists the valid keys in `context.options`.

A run with no person at it — a subagent, a scheduled routine — calls
`init(questions=false)`: no question is returned or marked as asked, and
`instructions` carries no warning that filling the project model is
required (the key `arch.backfill.required` stays).

For the choices and refusals, see [Questions from init](#questions-from-init).
