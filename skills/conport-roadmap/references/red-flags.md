# Roadmap checks before reporting

Use this table with *Check before sending the report* in conport-roadmap.
If the skill is unavailable, read the [published checklist](https://conport.app/docs/projects/skills/conport-roadmap/start.md#check-before-sending-the-report).

## Red flags

| Thought | What is actually true |
|---|---|
| "This acceptance is only possible after the deploy, let it hang in the epic for now" | The epic cannot close before the release, the release cannot happen before the epic closes. Move it out now. |
| "I'll move the whole epic to the milestone after the release" | Its done tasks are the content of the release. Split it. |
| "No code tails left, I'll remind the user about the bump" | The release milestone still has open children — say nothing about the bump and work. |
| "The spec says the CLI ships as 0.14.0, so the epic sets that" | The number is not the spec's: the release step picks it after the merge into the main branch, from the versions there. The spec says only which units the release raises. |
| "I'll do this task after the bump command" | Read its acceptance: most likely its branch or edit can be prepared now. |
| "It waits for the sync to finish" | Not checked. `get_task`, the dependencies, the counterpart task. |
| "I found that the number the user named does not fit" | Carry it out as written; the user already rejected that point or will decide it. |
| "The milestone after the release stands before the release one, but that is how it turned out" | The milestone order is wrong — fix it with `update_milestone(sequence=…)`. |
| "I'll make an ordinary milestone for the work and a release point after it" | The preferred shape is one release milestone with its epics. Two milestones only on the user's word. |
| "The waiting epic spoils the release picture — I'll detach it or cancel the waiting milestone" | The waiting and backlog milestones are standing lists; their epics belong there. Leave them. |
| "I'll attach the measurement to the release milestone, it is about this release" | Waiting work in a release milestone cannot close before the release. The waiting milestone only. |
| "The epic is ready, here are N findings for the report" | A finding is fixed, not filed. Each one goes into a fix round — of its task, or of the epic's final-review task; one outside the epic's goal goes to the tails epic of the release. The epic is not ready, the work goes on. |
| "This is after the release, I'll put it into the next milestone or the backlog" | A finding or a check right after the push — into the tails epic of the release, taken first after the push. Work that waits on someone else, a date or a measurement — the waiting milestone. |
