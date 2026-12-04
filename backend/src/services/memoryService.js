import { logger } from '../utils/logger.js';
import { saveSession, listSessions } from '../config/database.js';

// In-memory session store (backed by DB via callController)
const sessions = new Map();
function persist(id) { return saveSession(id, sessions.get(id)).catch(err => logger.error(`Session persistence failed: ${err.message}`)); }
export async function restoreSessions() { for (const [id, data] of await listSessions()) { if(data.metadata) { data.metadata.agentThinking=false; data.metadata.finalizing=false; } sessions.set(id, data); } }
export async function flushSession(id) { if (sessions.has(id)) await persist(id); }

function defaultSession() {
  return {
    history: [],          // { role: 'user'|'assistant', content: string }[]
    context: {},          // customer info, campaign info
    metadata: {
      startTime: new Date().toISOString(),
      intent: 'Unknown',
      sentiment: 'Neutral',
      conversationStage: 'GREETING',
      objection: null,
      callbackRequested: false,
      callLogId: null,
    },
  };
}

export function initSession(sessionId, context = {}) {
  const session = defaultSession();
  session.context = context;
  sessions.set(sessionId, session);
  persist(sessionId);
  logger.info(`Session initialized: ${sessionId}`);
  return session;
}

export function getSession(sessionId) {
  return sessions.get(sessionId) || null;
}

export function getHistory(sessionId) {
  const session = sessions.get(sessionId);
  return session ? session.history : [];
}

export function getSessionContext(sessionId) {
  const session = sessions.get(sessionId);
  return session ? session.context : {};
}

export function appendMessage(sessionId, role, content) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, defaultSession());
  }
  const session = sessions.get(sessionId);

  session.history.push({ role, content });
  persist(sessionId);
}

export function updateSessionMetadata(sessionId, updates) {
  if (!sessions.has(sessionId)) return;
  const session = sessions.get(sessionId);
  Object.assign(session.metadata, updates);
  persist(sessionId);
}

export function getSessionMetadata(sessionId) {
  const session = sessions.get(sessionId);
  return session ? session.metadata : {};
}

export function clearSession(sessionId) {
  sessions.delete(sessionId);
  logger.info(`Session cleared: ${sessionId}`);
}

export function getAllSessions() {
  return Array.from(sessions.entries()).map(([id, s]) => ({ id, ...s.metadata }));
}
