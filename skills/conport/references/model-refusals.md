# When a portion is refused

### Refusals of a portion

On `portion_rejected` nothing was written.
Take the action of each error and submit again.
For `portion_invalid`, correct the field named in the message.
Read [Scenarios](./scenarios.md#scenarios) for actions specific to a scenario.

| Code | When | Do exactly this |
|---|---|---|
| `unknown_entity_type` | The entity type is not one of the eight | Give the entity one of the types person, external_system, unit, component, interface, store, data, setting. |
| `unknown_relation_type` | The relation type is not one of the eight | Give the relation one of the types contains, calls, starts, reads, writes, derived_from, replaces, references. |
| `relation_endpoint_missing` | A relation names an entity neither the portion nor the model has | Name each end of the relation by a name or an alias of an entity of the portion or of `arch_names`. |
| `relation_endpoint_removed` | A non-history document relation names an endpoint removed or replaced at its source position, or a code relation names a currently retired endpoint; `replaces` permits its replaced target | Correct the relation or restore its endpoint at the document source position (current state for code), then resubmit; preserve valid earlier history. |
| `relation_pair_not_allowed` | The types of the two ends are not a pair the relation allows | Join the types the relation allows: `contains` from a unit to a component, interface, store, data or setting, from a component to a component, interface, data or setting, from a store to data; `references` from data to data; `replaces` within one type. |
| `second_owner` | Two different owners of one entity in one portion, or active owners at equal precedence after folding the proposed model. A later document may replace the earlier owner by `(created_at, id)`; that is allowed. Empty resubmission, withdrawal, document deletion and type or role changes are also refused atomically if they expose conflicting owners | Correct or withdraw conflicting ownership claims so one owner remains at each precedence. |
| `block_not_found` | The source document has no block with that ULID | Take the block ULID from `list_blocks` of the source document. |
| `entity_without_ground` | The entity has neither an anchor nor a block; or a document portion mentions (`mentioned`), without an anchor, an entity the model does not have — a mention introduces nothing | Give the entity an anchor, or in a document portion the ULID of the block that introduces it. |
| `name_collision` | A name or an alias is the name of an entity of another type | Rename the entity so that its name and aliases name one entity of its type and no other. |
| `anchor_malformed` | An anchor of an unknown kind, an absolute path or a path with a line number | Write the anchor as one of the kinds path, symbol, command, route, table with a non-empty value, a path relative to the repository root and without a line number. |
| `source_not_found` | The project has no such document, or the document is no source: its role in the model is `none`, or it has no role and is neither `spec` nor `architecture` | Name a document that is a source of the model: type spec or architecture, or a document the backfill inventory gave a role. |
| `decision_not_found` | The project has no decision of that number | Name the decision by a number `list_decisions` returns for the project. |
| `portion_too_large` | More than 150 entities for a document, more than 400 for one `code:` label | Move whole units, each with the entities it contains, or the components of a unit over 150 entities, each with what it contains, into a new `architecture` document that describes them and submit its portion first, with the blocks `list_blocks` returns for that document; then submit this portion without those entities but with all their relations, and dismiss them in `review.findings` with `resolution: dismissed` for the reason that the `architecture` document holds them, so that it carries at most 150 entities. |
| `entity_reference_missing` | `renamed_from` or `replaced_by` names no entity | Name in `renamed_from` a name of `arch_names` and in `replaced_by` an entity of the portion or of `arch_names`. |
| `code_portion_unit` | A `code:<label>` portion, `code:root` too, introduces no entity of the type unit or more than one; a part portion `code:<unit>.<part>` of an existing `code:<unit>` introduces none and takes the unit of `code:<unit>`, a nested part such as `code:<unit>.<part>.<sub>` that of the nearest ancestor that is no part itself | Introduce exactly one entity of the type unit in the portion code:<label>. |
| `unknown_scenario_kind` | The kind of a scenario, a step or a branch is not one of its set | Give the scenario one of the kinds sequence, states, activity, a step one of call, reply, async and a branch one of alt, opt, loop. |
| `unknown_node_kind` | The kind of a node of an activity is not one of the seven | Give the node one of the kinds start, end, action, decision, fork, join, wait. |
| `scenario_participant_missing` | A participant, the subject, a performer or `via` names an entity neither the portion nor the model has | Name the participant, subject, performer or `via` by a name or an alias of an entity of the portion or of `arch_names`. |
| `scenario_participant_removed` | A participant, the subject, a performer or `via` names an entity retired at the document source position (current state for code) | Correct the participant or restore it at the document source position (current state for code), then resubmit; preserve valid earlier history. |
| `scenario_ref_unknown` | A step or a transition names a key or a state the scenario lacks, or `scenario`, `takes_over`, `renamed_from` or a dismissal names no scenario | Name only the keys and states the scenario declares, the scenarios of the portion or of `arch_scenarios`, and in `renamed_from` a scenario of this source. |
| `scenario_malformed` | A rule of the scenario's kind is broken; the message names the rule and the place | Correct the scenario at the place its message names so that it keeps the rule. |
| `scenario_name_taken` | The name is the name of a scenario of another source | Submit the scenario with `takes_over` naming it when this source changes that behaviour, or leave it out when the source repeats it. |
| `scenario_too_large` | A limit of the scenario is passed | Split the scenario into parts within the limit, linked by an `action` whose `scenario` names the next part or by the name of the next part ending in (part 2). |
| `review_not_for_code` | A `code:<label>` portion carries `review` | Submit the code portion without `review`: a code portion is checked by `npx -y conport@^0.17.0 arch check`. |
| `dismissal_moved` | `dismissed` holds a finding of the kind `missing` or `invented` | Move the dismissal into `review.findings` with `resolution: dismissed` and its `reason`. |
| `review_reused` | `review` is the report `arch_source` gave back: it carries `id` or `at` | Run the reviewer on the portion again and submit it with the new report, or submit it without `review`. |
| `review_malformed` | A rule of `review` is broken or a required field of it is left out; the error names the field and the finding | Fix the named field of `review` and submit again. |
| `part_without_owner` | A document portion whose role is not `history` introduces a component, an interface, data or a setting that has no active owner once the model with the portion is folded: no active entity holds it by an active `contains`, from this portion, from another source or inferred by the server for code. An archived or replaced `structure` document is held to it too; a mentioned part is not. The action names the part in place of <name> | Claim `contains` to <name> from the entity that holds it, or leave <name> out of the portion. |
| `anchor_root_missing` | In a project of several roots a path or a symbol anchor of a document portion names no `root` | Set `root` on the anchor to the root of the project its path or symbol lies in. |
| `anchor_root_foreign` | A path or a symbol anchor of a code portion names a `root` other than the root of its source | Remove `root` from the anchor: an anchor of a code portion takes the root of its source. |
| `root_not_found` | A path or a symbol anchor names a `root` the project does not have | Add the root the anchor names: run `conport root add` with its name. |

When the end a relation names is an entity only the submitted source held and the portion no longer carries, `relation_endpoint_missing` prescribes instead: Return entity <name> to `entities` of the portion.

When a document portion mentions an entity the model does not have, `entity_without_ground` prescribes instead: Introduce the entity with the action `introduced` and the block that introduces it, or name it as `arch_names` lists it.

For a `code:` portion `portion_too_large` prescribes instead: Split the portion into one `code:` label per unit, or per component of a unit, at most 400 entities each.

For a part portion `code:<unit>.<part>` whose `code:<unit>` does not introduce exactly one unit, `code_portion_unit` prescribes instead: Submit the portion code:<unit> with exactly one entity of the type unit first.

When a part portion introduces an entity of the type unit itself, `code_portion_unit` prescribes instead: A part portion introduces no unit: leave the unit out, the part takes the unit of code:<unit>.

In a project of several roots a code source addressed without its root is
refused before this check — `code_address_needs_root`, and `root_required` or
`root_repo_mismatch` for the root of the call: *Roots* below.

For the root of the call read [Roots](./roots.md#roots). For a review error read [The review of a document portion](./model-review.md#the-review-of-a-document-portion).

## Checks

**At write time** a portion is refused as a whole, and the answer carries every
error at once, each with its code and the one action to take:

| Code | When |
|---|---|
| `unknown_entity_type`, `unknown_relation_type` | A type outside the set |
| `relation_endpoint_missing` | A relation names an entity neither the portion nor the model has |
| `relation_endpoint_removed` | A relation names a removed or replaced entity |
| `relation_pair_not_allowed` | The two types are not a pair the relation allows |
| `second_owner` | A second `contains` onto the same entity |
| `block_not_found` | The source document has no block with that ULID |
| `entity_without_ground` | Neither an anchor nor a document block; or a document portion mentions (`mentioned`), without an anchor, an entity the model does not have — a mention introduces nothing, so the entity is introduced with `introduced` or named as `arch_names` lists it |
| `name_collision` | A name or an alias is the name of an entity of another type |
| `anchor_malformed` | An unknown anchor kind, an absolute path, a path with a line number |
| `source_not_found` | No such document in the project, or it is no source: its role is `none`, or it has no role and is neither `spec` nor `architecture` |
| `decision_not_found` | No decision of that number in the project |
| `portion_too_large` | More than 150 entities for a document, more than 400 for one `code:` label |
| `entity_reference_missing` | `renamed_from` or `replaced_by` names no entity |
| `code_portion_unit` | A `code:<label>` portion, `code:root` too, introduces no entity of the type `unit` or more than one; a part portion `code:<unit>.<part>` introduces one itself, or its `code:<unit>` does not introduce exactly one |
| `unknown_scenario_kind` | The kind of a scenario, a step or a branch is outside its set |
| `unknown_node_kind` | The kind of a node of an activity is outside the seven |
| `scenario_participant_missing` | A participant, the subject, a performer or `via` names an entity neither the portion nor the model has |
| `scenario_participant_removed` | It names a removed or replaced entity |
| `scenario_ref_unknown` | A step or a transition names a key or a state the scenario lacks; `scenario`, `takes_over`, `renamed_from` or a dismissal names no scenario |
| `scenario_malformed` | A rule of the kind is broken; the message names the rule and the place |
| `scenario_name_taken` | The name is held by a scenario of another source |
| `scenario_too_large` | A limit of the scenario is passed |
| `review_not_for_code` | A `code:` portion carries `review` |
| `dismissal_moved` | `dismissed` holds a finding of the kind `missing` or `invented` |
| `review_reused` | `review` is the report `arch_source` gave back: it carries `id` or `at` |
| `review_malformed` | A rule of `review` is broken or a required field of it is left out; the message names the field and the finding (see *Review before submission*) |
| `part_without_owner` | A portion of a document whose role is not `history` introduces a component, an interface, data or a setting that has no active owner once the model with the portion is folded — from this portion, another source or the owners the server inferred for the code; an archived or replaced `structure` document is held to it too, and a mentioned part is not. The action is to claim `contains` to the part from the entity that holds it, or to leave the part out |

Read [Review before submission](./model-review.md#review-before-submission) for report fields, [Scenarios](./scenarios.md#scenarios) for the rules of each kind and [The anchor check](./model-code.md#the-anchor-check) for checks against the code.
