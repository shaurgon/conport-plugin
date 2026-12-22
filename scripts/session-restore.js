// SessionStart and UserPromptSubmit share one restoration clock per session.
// Without an id neither hook can tell which session received a previous hint.
'use strict';

const fs = require('fs');
const path = require('path');
const { dataDir } = require('./_common.js');

function restoreLine(hasProject) {
  return hasProject
    ? 'ConPort: load the conport skill, then call ConPort init before responding.'
    : 'ConPort: run mcp__conport__init() before responding.';
}

function sessionFlagPath(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId) return null;
  return path.join(dataDir(), 'session_logs', `${encodeURIComponent(sessionId)}_restored.flag`);
}

function shouldRestoreContext(sessionId) {
  try {
    const flag = sessionFlagPath(sessionId);
    return !flag || Date.now() - fs.statSync(flag).mtimeMs > 60 * 60 * 1000;
  } catch (_) {
    return true; // Missing or unreadable flag.
  }
}

function markSessionRestored(sessionId) {
  try {
    const flag = sessionFlagPath(sessionId);
    if (!flag) return;
    fs.mkdirSync(path.dirname(flag), { recursive: true });
    fs.writeFileSync(flag, '');
  } catch (_) {
    // A missed mark only means the next prompt can ask again.
  }
}

module.exports = { restoreLine, shouldRestoreContext, markSessionRestored };
