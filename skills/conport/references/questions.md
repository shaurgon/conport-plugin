# Questions for the user

## Answering a question

Only a person can choose an option. For delivery times and automatic
defaults see [Questions in init](#questions-in-init).

### Questions from init

The server resolves knowledge-base gaps on its own, every day. What only a person can decide reaches you as a question: `init`
returns up to three in `questions`, each with `id`, `gap_type`, `text`,
`options` (`key`, `label`, `effect` — what the server does on that answer) and
`default` (the `key` taken when nobody answers).

1. **Ask before the work starts, one question at a time,** in your own words
   and in the user's language — `text` is English with the names filled in.
   Offer the options by their `label` and `effect` and say which one is the
   default.
2. **Pass the user's choice** with
   `answer_question(project, question_id, option)` — `question_id` is the
   question's `id`, `option` the chosen `key`.
3. **Silence is not an answer.** A question the user skips or leaves unanswered
   gets no call — never answer it yourself, not even with the default. The
   server asks it again later.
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
server does on that answer) and `default` (the option taken when nobody
answers).

The agent asks them before the work starts, one at a time, in the user's
language, and passes the choice to
`answer_question(project, question_id, option)`. Silence is not an answer: a
question the user leaves unanswered gets no call. An unanswered question is
handed out again a week after its last handing out, to whoever opens a session
first. A question the same person was handed twice without answering is
settled by its default, and so is one nobody answered within 30 days of its
last handing out. A question about one task — `epic_stalled_near_close`,
`parent_done_child_todo`, `task_blocked_too_long` — goes to that task's
assignee while they are a member of the team, and to anyone when there is
none or they have not received it within a week.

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
