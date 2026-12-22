# Behaviour in a portion

Read this page before you add, replace or remove behaviour. Follow [How to submit a portion](./project-model.md#how-to-submit-a-portion) for the rest of the portion.

### Scenarios

A scenario is how the system behaves, and the Architecture section draws it as
a diagram: who sends what to whom and in which order, which states a thing
goes through, how a process runs with its branches and waits. Its
participants are entities of the model; a scenario has none of its own.
Scenarios travel in `scenarios` of the portion of their source, next to its
entities and relations: the portion of a spec submitted right after
`plan import` carries them, and so may a `code:` portion. A runbook is not a
source of scenarios. A document with the role `history` submits no scenarios,
and the reviewer raises no whole-scenario finding for it: its claims set no
current state, and a scenario is one.

- No field `scenarios` in the portion: the scenarios of the source stay as
  they are. An empty list deletes them. A list replaces them as a whole.
- A scenario submitted under the same name keeps its number; under a new name
  it keeps it only with `renamed_from` (its earlier name in this source). A
  new name without it is a new scenario, and the earlier one is deleted.
- An entity a scenario names stays in the model while the scenario names it,
  even when no claim of any source does.
- `arch_source` gives the scenarios back in the form of a submission: read the
  portion, edit it, submit it again.

These two excerpts show the difference when editing a portion read with
`arch_source`. Keep its other claims in the submission. The first excerpt
leaves the scenarios alone.

```json
{"source":"doc-N"}
```

Use the second only to delete every scenario of that source.

```json
{"source":"doc-N","scenarios":[]}
```

**Which kind:**

| What the document shows | Kind |
|---|---|
| Messages exchanged between participants: requests, replies, events | `sequence` |
| The life of one thing: its statuses and the moves between them | `states` |
| A process with branches, parallel paths and waits | `activity` |
| A process that must end in one of a set of values — an outcome, a verdict | `states`, the values as its final states |
| A set of values without moves between them | no scenario: a property of the `data` entity that holds them |

An enumeration is a `states` scenario only when the document says how one
value turns into another; a list of values alone is a property of its entity.

When no kind fits what the project needs to show, do not submit the scenario
and do not bend it into another kind: file a `missing` report as the section
*REPORTING TO THE SERVICE DEVELOPERS* says, and dismiss the reviewer's
whole-scenario finding about it (below).

**The fields.** Every scenario has `name` (in the user's language, unique in
the project case aside, apart from the names of entities), `kind`,
`description` and one ground: `block` (the ULID of the block it comes from) in
a document portion, `anchor` (`path` or `symbol`) in a `code:` portion. It may
carry `renamed_from` and `takes_over`. Then the fields of its kind:

- `sequence`: `participants` — `key`, `entity` (a name or an alias), `role`;
  one entity may take part twice under two keys. `steps` in their order —
  `from` and `to` (keys of participants), `kind` (`call` — a request,
  `reply`, `async` — a message nobody waits for), `text`, and optionally
  `via` (the `interface` entity the call goes through) and `branch` — `label`
  and `type` (`alt` — one of the alternatives, `opt` — on a condition,
  `loop` — repeated). Neighbouring steps with one label form a band; bands do
  not nest. A step from a participant to itself is allowed.
- `states`: `subject` (the entity whose states these are), `states` — `name`
  as in the code (`IN_PROGRESS`), `description`, `initial`, `final`;
  `transitions` — `from`, `to`, `text` (required), `performer` (an entity).
- `activity`: `nodes` — `key`, `kind` (`start`, `end`, `action`, `decision`,
  `fork`, `join`, `wait` — for a signal or a timer), `text`, `performer` (an
  entity; each performer has its own lane), and on an `action` `scenario` —
  the name of another scenario it runs as a nested process; `transitions` —
  `from`, `to`, `condition`.

**The rules of a kind** — `scenario_malformed` names the one broken and where:

- `sequence`: at least one step; every participant takes part in a step;
  `via` is an `interface`.
- `states`: exactly one initial state; every transition has a text; every
  state is reachable from the initial one; no transition leaves a final state;
  when there are final states, one is reachable from every state.
- `activity`: one `start` without entries and with one exit, at least one
  `end` without exits; every node is reachable from `start`, and an `end` from
  every node; an `action` and a `wait` have one exit; a `decision` has two
  exits or more, each with a condition of its own, and no other transition
  has a condition; a `fork` has one entry and two exits or more, a `join` two
  entries or more and one exit, and a `join` is reachable from every exit of a
  `fork`; every cycle passes through a `decision`; no transition repeats
  another or leads a node to itself; only an `action` names a `scenario`.
- A scenario carries its ground and the fields of its kind only: a `block` in
  a document portion, an `anchor` in a `code:` portion, no field of another
  kind, no `condition` on a transition of `states` and no `text` or
  `performer` on a transition of an `activity`.
- The keys of participants and nodes, the names of states and the names of the
  scenarios of a portion are each used once.

**The limits:** a `sequence` has at most 40 steps, 10 participants and 300
characters in the text of a step; `states` 30 states and 60 transitions; an
`activity` 60 nodes and 90 transitions; a portion 30 scenarios. A scenario
over a limit is split into parts within it: the parts of an activity are
linked by an `action` whose `scenario` names the next part; the next part of
another kind is named after the first with (part 2) at the end — `Charge a
card` and `Charge a card (part 2)`. A step text over 300 characters is
shortened, not split.

**Behaviour another source already submitted.** Read the scenarios with
`arch_scenarios` before writing yours, and never make a second scenario of the
same behaviour under a similar name. When the new document changes that
behaviour, submit the scenario with `takes_over` naming the earlier one: it
leaves its old source and keeps its number, and the name may stay the same.
When the document only repeats it, leave it out of the portion. A name another
source holds, without `takes_over`, is refused with `scenario_name_taken`.

**A document portion with a scenario of each kind** — a request refused and
retried, an outcome whose final states are the verdicts, a process with a
decision:

```json
{
  "source": "doc-N",
  "entities": [
    {"name": "Shop front", "type": "component", "action": "introduced", "block": "<block ULID>",
     "note": "Starts a payment"},
    {"name": "Payment service", "type": "component", "action": "introduced", "block": "<block ULID>",
     "note": "Charges the card and keeps the payment"},
    {"name": "Payment API", "type": "interface", "action": "introduced", "block": "<block ULID>",
     "note": "POST /payments"},
    {"name": "Payment provider", "type": "external_system", "action": "introduced", "block": "<block ULID>",
     "note": "Charges the cards"},
    {"name": "Payment events", "type": "store", "action": "introduced", "block": "<block ULID>",
     "note": "Queue of settled payments"},
    {"name": "Payment", "type": "data", "action": "introduced", "block": "<block ULID>",
     "note": "One row per payment"},
    {"name": "Support agent", "type": "person", "action": "introduced", "block": "<block ULID>",
     "note": "Handles refund claims"}
  ],
  "relations": [
    {"type": "contains", "source": "Payment service", "target": "Payment API", "action": "introduced", "block": "<block ULID>"},
    {"type": "calls", "source": "Shop front", "target": "Payment service", "action": "introduced", "block": "<block ULID>"},
    {"type": "calls", "source": "Payment service", "target": "Payment provider", "action": "introduced", "block": "<block ULID>"},
    {"type": "writes", "source": "Payment service", "target": "Payment events", "action": "introduced", "block": "<block ULID>"},
    {"type": "writes", "source": "Payment service", "target": "Payment", "action": "introduced", "block": "<block ULID>"}
  ],
  "scenarios": [
    {"name": "Charge a card", "kind": "sequence", "block": "<block ULID>",
     "description": "A payment from the order to the verdict, with retries on a refusal",
     "participants": [
       {"key": "front", "entity": "Shop front"},
       {"key": "payments", "entity": "Payment service"},
       {"key": "provider", "entity": "Payment provider"},
       {"key": "events", "entity": "Payment events"}
     ],
     "steps": [
       {"from": "front", "to": "payments", "kind": "call", "text": "Create a payment: the order and the card token", "via": "Payment API"},
       {"from": "payments", "to": "provider", "kind": "call", "text": "Charge the card",
        "branch": {"label": "retry, at most three tries", "type": "loop"}},
       {"from": "provider", "to": "payments", "kind": "reply", "text": "Refused: rate limit, retry after a pause",
        "branch": {"label": "retry, at most three tries", "type": "loop"}},
       {"from": "provider", "to": "payments", "kind": "reply", "text": "Charged",
        "branch": {"label": "charged", "type": "alt"}},
       {"from": "payments", "to": "events", "kind": "async", "text": "payment.settled",
        "branch": {"label": "charged", "type": "alt"}},
       {"from": "payments", "to": "front", "kind": "reply", "text": "Paid",
        "branch": {"label": "charged", "type": "alt"}},
       {"from": "payments", "to": "front", "kind": "reply", "text": "Declined",
        "branch": {"label": "refused three times", "type": "alt"}}
     ]},
    {"name": "Payment outcome", "kind": "states", "block": "<block ULID>", "subject": "Payment",
     "description": "Every payment ends in one of two verdicts",
     "states": [
       {"name": "PENDING", "initial": true},
       {"name": "CHARGING"},
       {"name": "RETRY_WAIT"},
       {"name": "PAID", "final": true, "description": "Verdict: the money is taken"},
       {"name": "DECLINED", "final": true, "description": "Verdict: refused for good"}
     ],
     "transitions": [
       {"from": "PENDING", "to": "CHARGING", "text": "charge starts", "performer": "Payment service"},
       {"from": "CHARGING", "to": "PAID", "text": "charged", "performer": "Payment provider"},
       {"from": "CHARGING", "to": "RETRY_WAIT", "text": "refused for now", "performer": "Payment provider"},
       {"from": "RETRY_WAIT", "to": "CHARGING", "text": "pause over, fewer than three tries", "performer": "Payment service"},
       {"from": "RETRY_WAIT", "to": "DECLINED", "text": "third refusal", "performer": "Payment service"}
     ]},
    {"name": "Refund a payment", "kind": "activity", "block": "<block ULID>",
     "description": "A refund claim from the check to the answer",
     "nodes": [
       {"key": "start", "kind": "start"},
       {"key": "check", "kind": "action", "text": "Check the claim", "performer": "Support agent"},
       {"key": "valid", "kind": "decision", "text": "Is the claim valid?", "performer": "Support agent"},
       {"key": "refund", "kind": "action", "text": "Send the refund", "performer": "Payment service"},
       {"key": "confirm", "kind": "wait", "text": "The provider confirms the refund", "performer": "Payment provider"},
       {"key": "notify", "kind": "action", "text": "Tell the customer", "performer": "Payment service"},
       {"key": "refuse", "kind": "action", "text": "Answer with the refusal", "performer": "Support agent"},
       {"key": "end", "kind": "end"}
     ],
     "transitions": [
       {"from": "start", "to": "check"},
       {"from": "check", "to": "valid"},
       {"from": "valid", "to": "refund", "condition": "valid"},
       {"from": "valid", "to": "refuse", "condition": "not valid"},
       {"from": "refund", "to": "confirm"},
       {"from": "confirm", "to": "notify"},
       {"from": "notify", "to": "end"},
       {"from": "refuse", "to": "end"}
     ]}
  ]
}
```

A `code:` portion grounds each scenario in an anchor instead of a block: see
*A code portion for one unit* below.

Read [A code portion for one unit](./model-code.md#a-code-portion-for-one-unit) for a grounded example and [Refusals of a portion](./model-refusals.md#refusals-of-a-portion) for the table of codes. Apply the scenario-specific actions here when their conditions hold.

**Refusals of a scenario** are rows of the table below, from
`unknown_scenario_kind` to `scenario_too_large`, each with its action. Their
`subject` is the name of the scenario and their `message` the rule broken and
where. A few codes the entities share prescribe another action for a scenario:

- `portion_too_large` (more than 30 scenarios): Submit at most 30 scenarios in the portion and the others in the portion of another source that describes them.
- `entity_without_ground`: Give the scenario the ULID of its block in a document portion, or an anchor of the kind path or symbol in a code portion.
- `anchor_malformed`: Write the anchor of the scenario as the kind path or symbol with a non-empty value, a path relative to the repository root and without a line number.
- `scenario_too_large` for the text of a step: Shorten the text of each step the message names to at most 300 characters.
- `scenario_participant_missing` for an entity only this source held and the portion dropped: Return entity <name> to `entities` of the portion.
- `scenario_ref_unknown` for an action that names its own scenario: Name in `scenario` of the action another scenario of the portion or of another source, never the scenario the action belongs to.
- `scenario_malformed` by the rule `history_source` (a scenario in the portion of a document with the role `history`): Submit the portion of a document with the role history again without the field `scenarios`.

For the debt table read [Debts of the model in init](./model-debts.md#debts-of-the-model-in-init).

**Debts of a scenario** are rows of the table of debts below; each carries the
`scenario_id` of its scenario.

- `step_without_relation` — a step of a `sequence` joins two entities the
  model does not relate. A step is matched when an active relation other than
  `contains`, `replaces` or `derived_from` joins its sender or any owner of the
  sender by `contains` with its receiver or any owner of the receiver, in
  either direction; or when its `via` belongs to the receiver or an owner of
  the receiver and such a relation joins the sender or an owner of the sender
  with `via`. A step from an entity to itself is matched; `states` and
  `activity` owe no such debt.
  One debt per scenario, `detail` names the steps by number. Add the relation
  to the portion, or correct the step. When the step is right and the
  relation does not belong in the model, dismiss the debt with a reason in
  `dismissed` of the next submission:

  ```json
  {"dismissed": [
    {"subject": "scenario", "kind": "step_without_relation", "name": "Charge a card",
     "reason": "The front reaches the provider through a redirect page the model leaves out"}
  ]}
  ```

  The dismissal is kept on the scenario with the steps unmatched at that
  moment, in a document portion and a `code:` portion alike, and holds while
  no other step is unmatched: a new one brings the whole debt back. The record
  is one-off: once the submission is accepted, remove the record from
  `dismissed` of your file. `arch_source` does not give it back, and
  `arch_scenario` shows it under `debt_dismissal`. The same record with the
  same reason sent again does not widen the dismissal to new steps; the steps
  unmatched now can be dismissed only with a new reason.
- `scenario_participant_gone` — an entity is removed or replaced at the
  document source position `(created_at, id)` (current state for code), or
  the scenario an action runs was deleted. A later retirement preserves a
  valid earlier document scenario. Correct the actual invalid reference
  and resubmit its source; preserve valid earlier history.
- `anchor_missing` with a scenario as its subject — the anchor check did not
  find the anchor of a scenario of a `code:` portion. Correct the anchor and
  submit that portion again.

**The reviewer** compares the scenarios of a document portion with the
document too; those of a `code:` portion are not reviewed. A finding about a
scenario has `subject: "scenario"`: `missing` — the document has a step the
scenario lacks (`name` is the scenario, `where` the text of the step);
`invented` — the other way round; `missing` with `where: "whole_scenario"` —
the document describes an order or states and the portion has no scenario of
them (`name` is the heading of the section of the document). Fix the portion,
or dismiss the finding in `review.findings` with `resolution: dismissed` and a
reason. When no scenario kind fits that behaviour, dismiss the whole-scenario
finding for that reason:

```json
{"review": {
  "reviewer": "model-reviewer@1.0.0",
  "model": "<the reviewer's model, from its answer>",
  "recheck": false,
  "findings": [
    {"subject": "scenario", "kind": "missing", "name": "Nightly reconciliation", "where": "whole_scenario",
     "evidence": "<block ULID>", "resolution": "dismissed",
     "reason": "No scenario kind fits: the section is a timing chart; reported to the service developers"}
  ]
}}
```

For the report that carries the finding read [The review of a document portion](./model-review.md#the-review-of-a-document-portion).

## Scenario diagrams

A **scenario** is a piece of behaviour the Architecture section draws as a
diagram. Its participants are entities of the model: a scenario has none of its
own. Scenarios travel in `scenarios` of the portion of their source — a spec's
portion submitted right after its plan is imported, or a `code:` portion — and
each belongs to that one source.

| Kind | What it shows | Its fields |
|---|---|---|
| `sequence` | Messages exchanged between participants, in order | `participants` (`key`, `entity`, `role`); `steps` (`from`, `to`, `kind` — `call`, `reply`, `async` — `text`, `via` — an `interface`, `branch` — `alt`, `opt`, `loop` with a label) |
| `states` | The life of one thing | `subject`; `states` (`name` as in the code, `initial`, `final`); `transitions` (`from`, `to`, `text` — required, `performer`) |
| `activity` | A process with branches, parallel paths and waits | `nodes` (`key`, `kind` — `start`, `end`, `action`, `decision`, `fork`, `join`, `wait` — `text`, `performer`, `scenario` on an action); `transitions` (`from`, `to`, `condition`) |

**Choosing a kind.** Messages between participants — `sequence`; the life of
one thing — `states`; a process with branches and waits — `activity`. A
process that must end in one of a set of values — an outcome, a verdict — is a
`states` scenario whose final states are those values. A set of values without
moves between them is no scenario but a property of its `data` entity. When no
kind fits, the agent submits no scenario and reports the missing kind to the
service developers, as the conport skill's section *REPORTING TO THE SERVICE
DEVELOPERS* says. A runbook is not a source of scenarios, nor is a document
whose role is `history`: its portion carries entities and relations only, and a
scenario in it is refused `scenario_malformed` by the rule `history_source`.

**Fields and ground.** Every scenario has a name (in the user's language,
unique in the project case aside, apart from the names of entities), a kind, a
description and one ground: the block of the document it comes from, or in a
`code:` portion an anchor of the kind `path` or `symbol`.

**Replacing.** Without the field `scenarios` the scenarios of the source stay;
an empty list deletes them; a list replaces them as a whole. A scenario
submitted under the same name, or under a new one with `renamed_from`, keeps its
number. Behaviour another source already submitted is not submitted twice: a
document that changes it submits the scenario with `takes_over` naming the
earlier one, which moves to the new source and keeps its number; a document
that repeats it leaves it out. An entity a scenario names stays in the model
while the scenario names it. `arch_source` gives the scenarios back in the form
of a submission.

**Limits.** A `sequence`: 40 steps, 10 participants, 300 characters in the text
of a step. `states`: 30 states, 60 transitions. An `activity`: 60 nodes, 90
transitions. A portion: 30 scenarios. A larger scenario is split: the parts of
an activity are linked by an action whose `scenario` names the next part, the
next part of another kind is named after the first with (part 2) at the end.

**In the dashboard** a sequence is a grid — participants as columns, steps as
rows, branches as labelled bands; `states` and `activity` are laid out as
graphs, and each performer of an activity has its own lane. Participants are
drawn by their stage, a removed or replaced one struck through, and a click
opens the entity's card; an action that runs a deleted scenario says so.

The rules of a kind: a `sequence` has a step and every participant takes part
in one, `via` is an `interface`; a `states` scenario has one initial state, a
text on every transition, every state reachable from the initial one, no exit
from a final state and, when there are final states, a final state reachable
from every state; an `activity` has one
`start` and at least one `end`, every node reachable from `start` and leading
to an `end`, one exit from an `action` and a `wait`, two conditioned exits or
more from a `decision` (and conditions nowhere else), a `fork` and a `join`
that meet, no cycle without a `decision` and no repeated or self transition.
Every scenario carries its ground and the fields of its kind only: a `block`
in a document portion, an `anchor` in a `code:` portion, no field of another
kind, no `condition` on a transition of `states` and no `text` or `performer`
on a transition of an `activity`.

If a scenario is refused, check [Refusals of a portion](./model-refusals.md#refusals-of-a-portion) and the exceptions in [Scenarios](./scenarios.md#scenarios).
