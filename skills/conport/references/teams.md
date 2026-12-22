# Team addresses and membership

## TEAMS — one key, every team

Every project belongs to exactly one team, and every member of a team sees all
of its projects. Each user has a **`Private Team`** — personal, with the user
as its only member; nobody can be invited into it — and may create or join
shared teams. Project names are unique within a team.

**One key and one address work in all of the user's teams.** An API key belongs
to its user and identifies only that user; access to a team comes from the
user's membership, not from the key. The MCP address is always
`https://api.conport.app/mcp/` — the same for a key and for OAuth, for the
`Private Team` and for every shared team.

**A project is addressed by its handle or as `<team ID>/<project>`.**

| Name | Means |
|---|---|
| `prk7m2qx9d` | the project whose handle this is, in whichever of the user's teams it lives |
| `k7m2qx9d/<project>` | the project in the shared team whose team ID is `k7m2qx9d` |
| `pers/<project>` | the project in the user's own `Private Team` |
| `<project>` | the same as `pers/<project>` |

The handle is `pr` and eight characters, fixed for the project's life — a
rename or a move to another team keeps it. `init`, `list_projects` and the
projects page of the dashboard show it. A string of digits addresses no
project: it answers like a project that does not exist.

The team ID is the eight-character identifier shown on the team's settings
page. `pers` is always the caller's own `Private Team`, so `pers/<project>` is
a different project for every user — a team's repository must carry the team ID
(or the project's handle) in `project_name` of `.conport.json`.

**The team of a call comes from the project, or from the `team` argument.**

- A tool that takes `project` works in that project's team — nothing else to
  pass. Pass the `project` that `init` returned: the project's handle.
- `init` returns `team` (`handle`, `name`, `kind`) next to `project` (the
  project's handle), and `canonical_name` — the full `<team ID>/<project>` form.
- Tools that can run without a project take a `team` argument: `list_projects`
  and `search` without `project`. Pass the `handle` that `init` returned as
  `team`.
- **Without `team`, `search` covers the `Private Team` only**, and its
  response names the `team` it ran in. An empty result from a call without
  `team` says nothing about a shared team — repeat it with `team` before
  concluding that the knowledge is not there. `list_projects`
  without `team` lists the projects of all your teams.

### Refusals — one action each

| Refusal | What it means | Do exactly this |
|---|---|---|
| `project_not_found` | No project of that name in the team the name points at. `init` created nothing. | Tell the user. Call `create_project` **only when the user says so**, then repeat `init`. Never create a project on your own after this refusal. |
| `project_name_in_other_team` | The name has no project in the `Private Team`, but one or more of the user's shared teams hold a project of that name. The answer lists them in `candidates` — the full names and the name of each team. | Show `candidates` to the user and ask them to put the chosen name into `project_name` of `.conport.json`. Do not pick one yourself, do not create a second project. |
| `team_not_found` | The team ID in the name or in `team` is not a team the user is a member of (a team that does not exist answers the same). | Ask the user to check the team ID on the team's settings page and their membership in that team. |
| `invalid_project_name` | The name is malformed: more than one `/`, an empty part, a project part made of digits only after a team prefix (`pers/11`), or a prefix that is neither `pers` nor a team ID (the prefix is case-sensitive). | Show the user the name as it is set and ask them to correct `project_name` of `.conport.json` to the project's handle, `<project>`, `pers/<project>` or `k7m2qx9d/<project>`. Do not retry with a name of your own. |
| `invalid_team_id` | The team was named by something that is not a team ID: a team's display name, a wrong-case `PERS`, or any other string in the name prefix or in `team`. | Use the short team ID from the team's settings page (for example `k7m2qx9d`) or `pers`. If it came from `project_name` of `.conport.json` (or `CONPORT_PROJECT_NAME`), ask the user to correct it there. Do not retry with a name of your own. |
| `team_context_conflict` | Two parts of one call name two different teams of the user (for example the name prefix and the `team` argument). | Name the team once and repeat the call. |
| `cross_team_link_not_supported` | A link or a linked task was requested between projects of two different teams. | Tell the user it is not supported. Do not retry. |
| `root_not_found` | The `root` passed to `init` is not a root of the project: `root` of `.conport.json` is none of the roots `project_roots` lists. Nothing was loaded. | Tell the user, and add the root — `npx -y conport@^0.17.0 root add <root>` in the repository of that root — only on the user's word; then repeat `init`. Do not retry with another root. |

`create_project(name, description?)` takes the same name forms as `init` and
creates the project in the team the name points at. It is called on the user's
word only. When Superpowers skills are available in the session, offer the
Superpowers overlay once the project exists (see *Superpowers overlay* under
*Execution*).

For the switch and setup instructions see [Superpowers overlay](./overlay-settings.md).

**Access changes apply on the next call.** A revoked key, a removed member or a
demoted admin loses access on the very next request — reconnecting is not
needed and does not restore anything. Leaving a team or being removed from it
does not revoke the user's keys: a key keeps working in the user's other teams;
calls that name that team answer `team_not_found`, its projects answer as if
they did not exist, and rejoining restores access with the same key.

**Team administration is REST and dashboard only — there are no MCP tools for
it.** Do not look for one. Point the user at the dashboard
(`https://me.conport.app`) or the REST routes under `/api/v1`:

| Action | Where |
|---|---|
| Create a shared team | Dashboard `Create New`, or `POST /api/v1/teams` with an `Idempotency-Key` header — needs a signed-in user, not an API key. A server setting can keep shared-team creation closed until team isolation is verified: `shared_teams_not_open` (403) is that state, not an error to work around — keep working in `Private Team`, do not retry |
| List your teams | `GET /api/v1/teams` — all teams of the user, with an API key as well as signed in |
| Members, roles, invitations | `/api/v1/teams/{team_id}/members`, `/api/v1/teams/{team_id}/invitations` — admins invite, remove and promote; `Private Team` refuses invitations |
| Plan and billing | `GET /api/v1/teams/{team_id}/plan` — any member; `POST /api/v1/teams/{team_id}/billing/...` (checkout, cancel, resume) — admins only |
| Your own keys | Dashboard, or `GET/POST/DELETE /api/v1/me/api-keys` — a key is the user's own and carries no team |
| Move a project to another team | Dashboard, or `POST /api/v1/projects/{project}/transfer` — see below |

From the `conport` CLI: `npx -y conport@^0.17.0 api teams <operation>`; `--project` takes the
full `k7m2qx9d/<project>` name and `--team-id` takes a team ID.

See [Moving a project to another team](#moving-a-project-to-another-team)
for the transfer requirements and the effect on links.

### Moving a project to another team

**Moving a project to another team.** An admin of the source team who is also a
member of the target team (a regular member is enough) moves it from the
dashboard, or over REST: `POST /api/v1/projects/{project}/transfer` with
`{"target_team_id": "<uuid>"}` (optionally `"name"` for a new name there) and an
`Idempotency-Key` header. The project's handle in the path names the source
team by itself; the server checks the caller's admin role in the source and
membership in the target. The answer names the project by its handle
(`project`). Repeating the request with the same `Idempotency-Key` returns
the first receipt instead of a second move. Refusals move nothing:
`project_name_taken` (409, send a `name`), `project_limit_reached` (402, the
target's plan is full), `project_busy` (409, wait 5 seconds and repeat the
same request with the same `Idempotency-Key`),
`transfer_source_admin_required` (403). The project keeps its id, items,
documents and history; links to projects that stay behind in the source team
are removed; subscription and past usage stay with the source team.

**After the move the previous name no longer finds the project.** A name
without a team ID (`<project>` or `pers/<project>`) answers
`project_name_in_other_team`, and `candidates` carries the new name. A name
that carried the source team's ID answers `project_not_found` — do not create
the project again: the new name is `<target team ID>/<project>`, and the
transfer receipt carries the target's team ID as `target_team_handle`. Either
way ask the user to put the new name into `project_name` of `.conport.json`. The
handle moves with the project: a `project_name` holding the handle needs no
change.

---

Before changing the shared file, check [Which project a session works with](./settings.md#which-project-a-session-works-with).
