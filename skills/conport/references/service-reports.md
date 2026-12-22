# Reporting a service problem

Read this procedure before filing an issue or posting a comment. Follow
the specific action in a refusal first. If you have no permission to post,
keep the draft private.

## REPORTING TO THE SERVICE DEVELOPERS

A problem of the service itself goes to the conport service developers as a
GitHub issue in the public repository `shaurgon/conport-plugin`. The issue is
**public** and is read by the service developers — not by the team and not by
the project owner.

**When to file:**

| Case | Kind |
|---|---|
| No scenario kind fits what the project needs to show — do not submit the scenario | `missing` |
| An entity type or a link type the work needs does not exist | `missing` |
| A refusal does not say what to do, or its action did not help | `unclear-refusal` |
| A tool behaves differently from its description | `defect` |
| A call fails again on a database or server error after the one retry the error asks for | `defect` |

**What goes in.** Describe the service's behaviour: what was called, what was
expected, what came back. Never put project content (texts of decisions,
documents, code, task titles), client or person names, or secrets into it —
replace them with placeholders (`<handle>`, `<task id>`, `<title>`).

**How:**

Every report's title starts with `[agent-report] `: the title, not a label,
marks an agent report — GitHub drops labels an outside author sets. One
problem — one issue.

1. **Write it.** The title `[agent-report] <tool>: <what went wrong>`, the body
   laid out by the form's fields:

   ```
   ### Kind
   <defect | missing | unclear-refusal>
   ### What was called
   <tool or command and its parameters, project content replaced>
   ### What was expected
   …
   ### What came back
   <the answer, or the refusal code and its text>
   ### Refusal code
   <code, or _No response_>
   ### Skill version and client
   <installed skill, version and client>
   ```

2. **No person at the run** (a routine, a subagent, a scheduled run) → never file and never comment: put the report's title and body into the run's summary and stop.
   A session with a person that finds such a report in a subagent's or a run's summary → takes it through steps 3–5.
3. **Ask.** Show the user the title and the body; file or comment only after the user agrees.
4. **With `gh`.** Search the open agent reports:
   `gh issue list -R shaurgon/conport-plugin --state open --search "[agent-report] <words> in:title"`.
   A match → `gh issue comment <number> -R shaurgon/conport-plugin --body "…"`;
   no match → `gh issue create -R shaurgon/conport-plugin --title "[agent-report] <tool>: <what went wrong>" --body "…"`.
   Tell the user in one line the issue you filed or commented on, with its URL.
   `gh` refuses — not logged in, no network or a sandbox block, `403`, a rate limit → do not retry the call; take the path without `gh` (step 5).
5. **Without `gh`.** First the search link of the open agent reports:
   `https://github.com/shaurgon/conport-plugin/issues?q=is%3Aissue+is%3Aopen+in%3Atitle+%22%5Bagent-report%5D%22+<url-encoded words>`.
   You can read the web → open it yourself; otherwise give it to the user. A
   match you found → give the user its URL and the body to add there as a
   comment; never claim the comment was posted. A match the user found → they
   comment on it with the body instead of filing. No match →
   give the user the link with every field of the form filled, each value
   URL-encoded:
   `https://github.com/shaurgon/conport-plugin/issues/new?template=agent-report.yml&title=<title>&kind=<kind>&called=<call>&expected=<expectation>&returned=<answer>&refusal_code=<code>&client=<version-and-client>`
   A link too long to open → the link with `template` and `title` only, and
   the text of each field to paste into it. Tell the user the report is not
   sent until they submit it; never claim the report was sent.

**A slip.** GitHub keeps an edited text's earlier version in its edit history,
visible to every reader, and only its web page deletes a revision: an edit
alone removes nothing, and `gh` cannot remove it. A secret got into an issue or
a comment → tell the user to revoke and rotate it at once, then to take it out
as below. Project content in a comment posted for the report → tell the user to
delete the comment. Project content in an issue filed for the report → tell the
user to edit it out and delete the earlier revision in the issue's edit history
on its web page; they cannot → ask for its deletion. Project content in someone
else's issue → ask for its removal; the repository's owner removes it. To ask:
write a comment that asks for it, never repeating the content, show it to the
user and post it only after they agree — with `gh`:
`gh issue comment <issue URL> --body "…"`; without `gh`, or when `gh` refuses
(do not retry it), give the user the issue's URL and the text to post; never
claim it was posted.

---

For a run without a person, include the sanitized draft only in the run summary.
