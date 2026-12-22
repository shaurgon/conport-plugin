#!/usr/bin/env node
// SessionStart hook: work out the session's ConPort settings once and keep
// them for the other hooks, tell the session the project, the lines of its
// settings and where old settings are still kept, say that CONPORT_PROJECT_ID
// is no longer read when it is set, name each tool of the project
// (Superpowers, codegraph) that is not connected with the one action that
// connects it, tell the agent the Superpowers overlay is on and which file
// holds its rules when it is, then fetch the deny-list from ConPort. Graceful
// degradation on failure.
//
// `--client codex` (.codex-plugin/hooks.json) runs it for Codex, where it is
// the only hook: it says the same but for the Superpowers plugin, keeps
// nothing on disk and fetches no deny-list. No flag is Claude Code.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  CONPORT_URL, parseProject, sessionSettings, retiredProjectIdNotice, denyListPath, authHeader,
  request, readStdin, overlaySwitch, overlayNoticeText, startContext, writeHookOutput,
} = require('./_common.js');
const { restoreLine, markSessionRestored } = require('./session-restore.js');
const { projectLine, rootLine } = require('./project-config.js');
const { findOldPlaces, oldSettingsLine } = require('./old-settings.js');
const { budgetMs } = require('./hook-time.js');
const { toolFacts, toolLines } = require('./tool-setup.js');

const args = process.argv.slice(2);
const IN_CODEX = args[0] === '--client' && args[1] === 'codex';

const OVERLAY_RULES = path.join(
  __dirname, '..', 'skills', 'conport', 'references', 'superpowers-overlay.md');

// The hook input as an object; empty or invalid input is not an error.
function hookInput(raw) {
  try {
    const input = JSON.parse(raw);
    return input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  } catch (_) {
    return {};
  }
}

// The overlay notice (`overlayNoticeText`), or null when the overlay is off.
// Said whether or not a ConPort project is configured; with the rules file
// missing or unreadable nothing is said: the notice would send the agent to
// nothing.
function overlayNotice(settings) {
  const overlay = overlaySwitch(settings);
  if (!overlay.on) return null;
  try {
    fs.accessSync(OVERLAY_RULES, fs.constants.R_OK);
  } catch (_) {
    return null;
  }
  return overlayNoticeText(overlay.from, OVERLAY_RULES);
}

// The line about settings still kept in the old places, or null. Without a
// root (git failed) there is no place to look at.
function oldPlacesLine(settings) {
  if (!settings.root) return null;
  const places = findOldPlaces({ root: settings.root, mainRoot: settings.mainRoot, env: process.env });
  const hasShared = fs.existsSync(path.join(settings.root, '.conport.json'));
  return oldSettingsLine({ hasShared, places });
}

// The lines about the tools the project works with (`toolLines`), said only
// for a session with a ConPort project: without one the plugin has nothing to
// connect them to. (When git does not answer, no file is read and no project
// is named, so there is always a root here.) `plugins.superpowers` is the
// Superpowers key; the old flag in `.superpowers/config.json` is not read.
// Whether Superpowers is installed is read from the registry of Claude Code,
// which says nothing about Codex: there the line is left out, as for a
// declined tool, and the skill has the agent look at its own skills instead.
function toolSetupLines(settings) {
  if (!settings.project) return [];
  const plugins = (settings.settings && settings.settings.plugins) || {};
  const facts = toolFacts({ root: settings.root, mainRoot: settings.mainRoot, env: process.env, home: os.homedir() });
  return toolLines({
    superpowers: IN_CODEX ? false : plugins.superpowers, codegraph: plugins.codegraph, facts,
  });
}

// What the session start says about its settings: the project and its
// source, the root of this repository, then the lines of the settings, the
// line about old places and the lines about the tools.
function settingsLines(settings) {
  return {
    project: projectLine(settings),
    root: rootLine(settings),
    lines: [...settings.lines, oldPlacesLine(settings), ...toolSetupLines(settings)].filter(Boolean),
  };
}

// The sources on which the hook runs again inside a session already told.
// Codex also names a fork: it opens with the conversation of its parent, the
// lines shown there included. The context is whole, so a fork, like a resume,
// restores nothing.
const REENTRY_SOURCES = new Set(['resume', 'clear', 'compact', ...(IN_CODEX ? ['fork'] : [])]);
// Resume keeps the prompt's usual one-hour check. Context loss always restores.
const RESTORE_SOURCES = new Set(['clear', 'compact']);

// What the session is told, as one JSON document. The settings lines and the
// overlay notice go to the agent on every source: a compacted context needs
// them again. The agent's part keeps within START_CONTEXT_BUDGET
// (`startContext`): settings lines past it are counted, not shown, while the
// user's part carries them all. The user is shown the line about the retired variable and the
// settings lines, except on a known re-entry — a resumed, cleared or
// compacted session has been told already. Any other source, none at all or
// unreadable input still gets them: silence there would hide them for good.
// Nothing to say prints nothing.
async function tellSession(input, settings, hasProject) {
  const { project, root, lines } = settingsLines(settings);
  const notice = overlayNotice(settings);
  const user = REENTRY_SOURCES.has(input.source) ? [] : [retiredProjectIdNotice(), project, root, ...lines].filter(Boolean);
  const restore = hasProject && RESTORE_SOURCES.has(input.source) ? restoreLine(true) : null;
  const agent = startContext({ project, root, restore, lines, notice });
  if (!user.length && !agent) return;
  const sent = await writeHookOutput({
    ...(user.length ? { systemMessage: user.join('\n') } : {}),
    ...(agent ? { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: agent } } : {}),
  });
  if (sent && restore) markSessionRestored(input.session_id);
}

async function main() {
  const input = hookInput(await readStdin());
  // The settings record and the restoration flag are kept by session id for the
  // other hooks. Codex runs none: without the id nothing is written.
  if (IN_CODEX) delete input.session_id;
  const settings = sessionSettings(input, { fresh: true });
  const project = parseProject(settings.project);
  await tellSession(input, settings, Boolean(project));
  // The deny-list is for the command check, which Codex does not run.
  if (!project || IN_CODEX) process.exit(0);

  const target = denyListPath(project);
  const url = `${CONPORT_URL}/api/v1/hooks/conventions?project=${encodeURIComponent(project.raw)}`;

  try {
    const res = await request('GET', url, {
      headers: { Accept: 'application/json', ...authHeader() },
      timeoutMs: budgetMs(5000),
    });
    if (res.status >= 200 && res.status < 300 && res.body) {
      fs.writeFileSync(target, res.body);
    }
  } catch (_) {
    // offline / 401 / timeout — degrade silently
  }
  process.exit(0);
}

main();
