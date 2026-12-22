# Reviewing a document portion

Before you submit a document portion, check the draft against the source. For the submission steps read [How to submit a portion](./project-model.md#how-to-submit-a-portion).

### The review of a document portion

The reviewer is a separate agent that reads only a directory of files: the
document, its blocks, your draft, the names and scenarios of the model and the
report of the previous submission. It needs neither the network nor ConPort
and runs read-only, on the user's default model: pass it no model. It answers
with findings: `missing` — a thing the document names as part of the system and
the draft does not claim under any name; `invented` — a thing of the draft the
document does not state. The server stores the report you submit and trusts
it: no check of a portion runs on the server.

1. **Write the draft** of the portion to a file.
2. **Build the input directory**:
   `npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir>`,
   with `<dir>` outside the working tree. It holds `document.md`,
   `blocks.json`, `portion.json`, `names.json`, `scenarios.json`, `meta.json`
   and, when the document has a report, `previous-review.json`.
3. **Run the reviewer** on `<dir>`. In Claude Code dispatch the subagent
   `conport:model-reviewer` with the path of `<dir>`. A client without
   subagents starts a separate process whose prompt is the output of
   `npx -y conport@^0.17.0 agent model-reviewer` followed by the path of
   `<dir>`, and writes its answer to a file:

   ```
   PROMPT="$(npx -y conport@^0.17.0 agent model-reviewer)

   Input directory: <dir>"
   claude -p --add-dir <dir> "$PROMPT" > <answer.json>
   codex exec --sandbox read-only --output-last-message <answer.json> "$PROMPT"
   cursor-agent -p "$PROMPT" > <answer.json>
   ```

   The answer is one JSON object: `reviewer` (`model-reviewer@<version>`),
   `model` and `findings`, each finding with `subject`, `kind`, `name`, `where`
   and `evidence` (the ULID of a block or a quote of the document).
   **When the answer is not that JSON, is empty, or the run did not finish**
   (a limit, a timeout), repeat the run once. When it fails again, submit the
   portion without `review` — it owes the debt `unchecked_portion` — and tell
   the user that the portion went unreviewed and why. Never invent a report.
4. **Resolve every finding.** Fix the draft and mark the finding
   `resolution: fixed`, or mark it `resolution: dismissed` with its `reason`.
   No finding stays open. Carry each finding over with its `subject`, `kind`,
   `name`, `where` and `evidence` exactly as the reviewer gave it: never
   retell or shorten the evidence. The next review reads your dismissals in
   `previous-review.json` and does not raise a dismissed finding (the same
   `subject`, `kind` and `name`) again while its evidence stands: the quote
   word for word in `document.md`, or its ULID in `blocks.json` as the `ulid`
   of a block or of an item of a block (`attrs.items[].ulid`).
   When a dismissed finding comes back, the text of the document changed in
   that place: resolve it again. The reason explains your decision to the
   reader; it keeps no other finding away.
5. **Recheck once when something was fixed.** Write the findings with their
   resolutions to a file, build the directory again with the new draft —
   `npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir> --findings <file>`
   — and run the reviewer once more. It checks only the fixed findings: did the
   fix close the finding and break no neighbouring entity, relation or
   scenario. Resolve its findings the same way; they go into the same report,
   and `recheck` is `true`. There is no third run. When nothing was fixed —
   no findings, or all dismissed — there is no recheck and `recheck` is
   `false`.
6. **Submit the portion with `review`**: `reviewer` and `model` from the
   answer, `findings` — every finding of both runs with its `resolution` and
   `reason` — and `recheck`.

```json
{"review": {
  "reviewer": "model-reviewer@1.0.0",
  "model": "<the reviewer's model, from its answer>",
  "recheck": true,
  "findings": [
    {"subject": "entity", "kind": "missing", "name": "Payment events", "where": "",
     "evidence": "<block ULID>", "resolution": "fixed"},
    {"subject": "entity", "kind": "missing", "name": "charge_with_retry", "where": "",
     "evidence": "<block ULID>", "resolution": "dismissed",
     "reason": "A function, smaller than the model: the Payment service that runs it is in the portion"}
  ]
}}
```

**A report belongs to one submission.** Every later submission of the
portion — even one read with `arch_source` and submitted back unchanged —
goes through the review again, or the portion owes `unchecked_portion`.
`arch_source` gives the current report back under the key `review`, beside
the portion: it carries `id` and `at`, and a portion sent back with it is
refused as `review_reused` — run the reviewer again, or submit the portion
without `review`. Never strip `id` and `at` to send the old report as new.
`npx -y conport@^0.17.0 arch source <source>` prints `review` the same way, but
with `-o <file>` it writes the portion without `review`: that file submitted
back without a new review is accepted, and the portion owes `unchecked_portion`.

**The fields of `review`:**

| Field | Rule |
|---|---|
| `reviewer`, `model` | Not empty, at most 200 characters each; taken from the reviewer's answer |
| `findings` | At most 500 findings; may be empty, and empty when left out |
| `recheck` | `true` only when at least one finding is `fixed`; `false` when left out |
| `subject` | `entity` (the default) or `scenario` |
| `kind` | `missing` or `invented` |
| `name` | Not empty, at most 500 characters. A relation is named `Source type Target` with the subject `entity`; a scenario by its name, or by the heading of its section when the draft has no such scenario |
| `where` | Empty for an `entity`; for a `scenario` the text of the step or `whole_scenario`; at most 500 characters; empty when left out |
| `evidence` | Not empty, at most 500 characters |
| `resolution` | `fixed` or `dismissed` |
| `reason` | Not empty when `dismissed`, at most 1000 characters; empty when left out |

A string of spaces only counts as empty. A rule broken is `review_malformed`,
whose subject names the field and the finding, and so is a required field left
out: `reviewer` and `model` of the report, `kind`, `name`, `evidence` and
`resolution` of a finding. Any other field left out takes its default:
`findings` empty, `recheck` `false`, `subject` `entity`, `where` and `reason`
empty — so a `dismissed` finding without `reason` is `review_malformed` too.
A `code:` portion with `review`
is `review_not_for_code`. `dismissed` of a portion is only for the debt
`step_without_relation` of a scenario (*Scenarios* below): a `missing` or
`invented` finding there is `dismissal_moved` — dismiss it in
`review.findings`. A portion without `review` is accepted and owes the debt
`unchecked_portion` until it is reviewed and submitted again.

For a whole-scenario finding or a step debt read [Scenarios](./scenarios.md#scenarios). For a rejected report read [Refusals of a portion](./model-refusals.md#refusals-of-a-portion).

## Review before submission

A document portion is checked against the text of its document **before it is
submitted**, by a separate agent on the user's side — the reviewer
`model-reviewer`. The server calls no model: it takes the reviewer's report
with the portion, checks its form, keeps it and draws debts from it; it takes
the report on trust. The reviewer runs on the user's model, up to two runs per
document, and nothing of it counts in the team's usage. A `code` portion is
not reviewed: the anchor check checks it.

1. The author writes the draft portion into a file.
2. The author collects the reviewer's input into a directory outside the
   working tree with
   `npx -y conport@^0.17.0 arch review-input doc-N --portion <draft> -o <dir>`:
   the raw text of the document (`document.md`) and its blocks with their ULIDs
   (`blocks.json`), the draft (`portion.json`), every name and alias of the
   model (`names.json`), the list of the model's scenarios with each scenario
   of this document in full (`scenarios.json`), the report of the document's
   last submission with its resolutions, when there is one
   (`previous-review.json`), and the project, the document and its role
   (`meta.json`). The API key is never written into it.
3. The author runs the reviewer on that directory. The reviewer reads only the
   directory — it needs neither the network nor ConPort — so it runs in a
   read-only sandbox. In Claude Code it is the subagent `conport:model-reviewer`.
   A client without subagents starts a separate process whose prompt is the
   output of `npx -y conport@^0.17.0 agent model-reviewer` and the path to the
   directory, and writes its answer into a file: `claude -p`,
   `codex exec --sandbox read-only --output-last-message <file>` or
   `cursor-agent -p`. The role sets no model: the reviewer runs on the user's
   default one.
4. The reviewer answers with its findings. A finding it was shown dismissed in
   `previous-review.json` is not raised again while the text of the document
   there is unchanged. An answer that is no JSON of the reviewer's form, an
   empty one, or a run that did not end (a limit, a timeout) is run once more;
   when that fails too, the portion is submitted without `review`, owes the
   debt `unchecked_portion`, and the author tells the user. A report is never
   made up.
5. The author resolves every finding: fixes the portion (`fixed`) or dismisses
   the finding with its reason (`dismissed`). No finding stays open.
6. When at least one finding is fixed, the reviewer runs once more, to recheck:
   the directory is collected again from the new draft with
   `--findings <file>` — the findings of the first pass with their resolutions.
   The reviewer checks only the fixes — whether each closes its finding and
   breaks no neighbouring entity, relation or scenario — raises no dismissed
   finding and looks for nothing new. Its findings are resolved the same way
   and go into the same report. There is no third run.
7. The author submits the portion with `review`.

When there is nothing to fix — no findings, or all of them dismissed — there
is no recheck, and `recheck` is `false`.

**What the reviewer looks for.** A finding is `missing` — a thing the document
names as part of the system and the draft claims under no name; an alias the
model knows for the same entity is the same name, and a thing another source
already brought in is still missing: a portion is everything its document
says — or `invented` — a thing of the draft the document does not state. A
finding stands in one list only and carries its evidence: the ULID of a block
of the document or a verbatim quote of up to 200 characters. Only what the
document states for certain counts; a draft that matches its document gets an
empty answer. A file or a module is no entity unless the document gives the
module a duty of its own; a label of a node on a diagram is a name or an alias
of an entity the text names; behaviour is a missing scenario only when the
document gives it an order — numbered steps, arrows, "then", moves between
states. Libraries, the contents of reference lists, functions and classes are
no part of the model.

The reviewer answers with one JSON object:

```json
{
  "reviewer": "model-reviewer@<version of the role>",
  "model": "<the model the reviewer runs on>",
  "findings": [
    {"subject": "entity", "kind": "missing", "name": "...", "where": "", "evidence": "<block ULID or quote>"},
    {"subject": "scenario", "kind": "invented", "name": "<scenario name>", "where": "<text of the step or whole_scenario>", "evidence": "..."}
  ]
}
```

A finding about an entity or a relation has an empty `where`; a relation is
named `Source type Target`. A finding about a scenario names the scenario and
puts the text of the step in `where`, or `whole_scenario` — the document
describes an order or states and the draft has no scenario of them, named then
by the heading of its section in the document. A document whose role is
`history` is reviewed for its entities and relations only: it has no
scenarios.

**The field `review`** of a submission carries the report, the resolutions
added by the author:

| Field | Rule |
|---|---|
| `reviewer` | Not empty, up to 200 characters: `model-reviewer@<version of the role>`, from the reviewer's answer |
| `model` | Not empty, up to 200 characters, from the reviewer's answer |
| `findings` | Up to 500 findings; may be empty, and empty when left out |
| `recheck` | `true` only when at least one finding is `fixed`; `false` when left out |

| Field of a finding | Rule |
|---|---|
| `subject` | `entity` (the default) or `scenario` |
| `kind` | `missing` or `invented` |
| `name` | Not empty, up to 500 characters |
| `where` | Empty for an `entity`; up to 500 characters; empty when left out |
| `evidence` | Not empty, up to 500 characters |
| `resolution` | `fixed` or `dismissed` |
| `reason` | Not empty for `dismissed`; up to 1000 characters; empty when left out |

A string of spaces only counts as empty. `reviewer` and `model` of the
report, and `kind`, `name`, `evidence` and `resolution` of a finding, are
required; any other field left out takes its default: `findings` empty,
`recheck` `false`, `subject` `entity`, `where` and `reason` empty. A broken
rule or a required field left out
refuses the portion with `review_malformed`, naming the field and the finding; `review` on a `code`
portion with `review_not_for_code`; a finding of the kind `missing` or
`invented` in `dismissed` with `dismissal_moved` — `dismissed` holds only the
dismissal of the debt `step_without_relation`, and a dismissed finding goes
into `review.findings` with `resolution: dismissed` and its `reason`.

A portion without `review` is accepted and owes the debt `unchecked_portion`.
A report belongs to one submission: every later submission of the portion —
even one read with `arch_source` and sent back unchanged — is reviewed again,
or it owes the debt again. `arch_source` gives the report of the current
submission under its own key `review`, beside the portion: it is never part of
the portion and never becomes the report of a new submission. Sent again, it is
refused with `review_reused`, whose action is to run the reviewer on the
portion again and submit it with the new report, or to submit it without
`review`. `npx -y conport@^0.17.0 arch source <source>` prints `review` the
same way, but with `-o <file>` it writes the portion without `review`: that
file submitted back without a new review is accepted, and the portion owes
`unchecked_portion`.

After review return to [How to submit a portion](./project-model.md#how-to-submit-a-portion).
