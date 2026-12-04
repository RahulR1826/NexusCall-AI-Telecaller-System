import { createRequire } from 'module';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Firebase ────────────────────────────────────────────────────────────────
let firebaseDb = null;

async function initFirebase() {
  try {
    const { default: admin } = await import('firebase-admin');
    const { readFileSync } = await import('fs');
    const keyPath = path.join(__dirname, '../../serviceAccountKey.json');
    if (!existsSync(keyPath)) {
      logger.warn('Firebase serviceAccountKey.json not found — using SQLite local database');
      return false;
    }
    const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
    if (!admin.apps.length) {
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    }
    const db = admin.firestore();
    db.settings({ ignoreUndefinedProperties: true });

    // Verify credentials with a fast query (timeout after 3s)
    await Promise.race([
      db.collection('health_check').limit(1).get(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Firebase ping timeout')), 3000)),
    ]);

    firebaseDb = db;
    logger.info('Firebase Firestore connected and authenticated');
    return true;
  } catch (err) {
    logger.warn(`Firebase authentication failed (${err.message}) — falling back to SQLite local database`);
    return false;
  }
}

// ─── SQLite ──────────────────────────────────────────────────────────────────
let sqliteDb = null;

async function initSqlite() {
  try {
    const dataDir = path.join(__dirname, '../../data');
    if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
    const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'voiceiq.db');
    const require = createRequire(import.meta.url);
    const Database = require('better-sqlite3');
    sqliteDb = new Database(dbPath);
    sqliteDb.pragma('journal_mode = WAL');
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS app_records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id));
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        updated_at INTEGER DEFAULT (strftime('%s','now'))
      );
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT,
        objective TEXT,
        voice TEXT,
        speaking_speed REAL DEFAULT 1.0,
        tone TEXT,
        start_date TEXT,
        timezone TEXT,
        daily_limit INTEGER DEFAULT 500,
        dnd INTEGER DEFAULT 1,
        adaptive_script INTEGER DEFAULT 1,
        status TEXT DEFAULT 'draft',
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS call_logs (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        campaign_id TEXT,
        customer_name TEXT,
        customer_phone TEXT,
        customer_company TEXT,
        customer_role TEXT,
        intent TEXT DEFAULT 'Unknown',
        sentiment TEXT DEFAULT 'Neutral',
        conversation_stage TEXT DEFAULT 'GREETING',
        duration INTEGER DEFAULT 0,
        summary TEXT,
        transcript TEXT,
        callback_requested INTEGER DEFAULT 0,
        should_end_call INTEGER DEFAULT 0,
        status TEXT DEFAULT 'active',
        start_time TEXT DEFAULT (datetime('now')),
        end_time TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);
    logger.info('SQLite local database ready at ' + dbPath);
    return true;
  } catch (err) {
    logger.warn(`SQLite init failed: ${err.message}`);
    return false;
  }
}

// ─── In-Memory Fallback ───────────────────────────────────────────────────────
const memoryStore = {
  sessions: new Map(),
  campaigns: new Map(),
  callLogs: new Map(),
};

// ─── Init ─────────────────────────────────────────────────────────────────────
let dbMode = 'memory';
const records = new Map();

export async function putRecord(kind, id, data) {
  if (dbMode === 'sqlite') sqliteDb.prepare('INSERT OR REPLACE INTO app_records(kind,id,data) VALUES(?,?,?)').run(kind,id,JSON.stringify(data));
  else if (dbMode === 'firebase') await firebaseDb.collection(`voiceiq_${kind}`).doc(id).set({ payload: JSON.stringify(data) });
  else records.set(`${kind}:${id}`, structuredClone(data));
}
export async function listRecords(kind) {
  if (dbMode === 'sqlite') return sqliteDb.prepare('SELECT data FROM app_records WHERE kind = ?').all(kind).map(r => JSON.parse(r.data));
  if (dbMode === 'firebase') return (await firebaseDb.collection(`voiceiq_${kind}`).get()).docs.map(d => JSON.parse(d.data().payload));
  return [...records.entries()].filter(([k]) => k.startsWith(`${kind}:`)).map(([,v]) => structuredClone(v));
}
export async function listSessions() {
  if (dbMode === 'sqlite') return sqliteDb.prepare('SELECT id,data FROM sessions').all().map(r => [r.id,JSON.parse(r.data)]);
  if (dbMode === 'firebase') return (await firebaseDb.collection('sessions').get()).docs.map(d => [d.id,JSON.parse(d.data().data)]);
  return [...memoryStore.sessions.entries()];
}

export async function initDatabase() {
  if (config.firebase.enabled) {
    const ok = await initFirebase();
    if (ok) { dbMode = 'firebase'; return; }
  }
  const ok = await initSqlite();
  if (ok) { dbMode = 'sqlite'; return; }

  dbMode = 'memory';
  logger.warn('Using in-memory store fallback');
}

export function getDatabaseStatus() {
  return dbMode;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function sanitizeDoc(obj) {
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    clean[k] = v === undefined ? null : v;
  }
  return clean;
}

// ─── Sessions ─────────────────────────────────────────────────────────────────
export async function saveSession(sessionId, data) {
  const payload = JSON.stringify(data);
  if (dbMode === 'firebase') {
    await firebaseDb.collection('sessions').doc(sessionId).set({ data: payload, updatedAt: new Date() });
  } else if (dbMode === 'sqlite') {
    sqliteDb.prepare('INSERT OR REPLACE INTO sessions (id, data, updated_at) VALUES (?, ?, strftime(\'%s\',\'now\'))').run(sessionId, payload);
  } else {
    memoryStore.sessions.set(sessionId, data);
  }
}

export async function getSession(sessionId) {
  if (dbMode === 'firebase') {
    const doc = await firebaseDb.collection('sessions').doc(sessionId).get();
    if (!doc.exists) return null;
    try { return JSON.parse(doc.data().data); } catch { return null; }
  } else if (dbMode === 'sqlite') {
    const row = sqliteDb.prepare('SELECT data FROM sessions WHERE id = ?').get(sessionId);
    if (!row) return null;
    try { return JSON.parse(row.data); } catch { return null; }
  } else {
    return memoryStore.sessions.get(sessionId) || null;
  }
}

// ─── Campaigns ────────────────────────────────────────────────────────────────
export async function saveCampaign(data) {
  const id = data.id || newId();
  const campaign = sanitizeDoc({ ...data, id });
  if (dbMode === 'firebase') {
    await firebaseDb.collection('campaigns').doc(id).set({ ...campaign, createdAt: new Date() });
  } else if (dbMode === 'sqlite') {
    sqliteDb.prepare(`INSERT OR REPLACE INTO campaigns 
      (id,name,type,objective,voice,speaking_speed,tone,start_date,timezone,daily_limit,dnd,adaptive_script,status,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))`).run(
      id,
      campaign.name || 'Untitled',
      campaign.type || 'Cold Outreach',
      campaign.objective || '',
      campaign.voice || 'alex',
      campaign.speakingSpeed || 1.0,
      campaign.tone || 'Consultative',
      campaign.startDate || null,
      campaign.timezone || 'IST (UTC+5:30)',
      campaign.dailyLimit || 500,
      campaign.dnd ? 1 : 0,
      campaign.adaptiveScript ? 1 : 0,
      campaign.status || 'draft'
    );
  } else {
    memoryStore.campaigns.set(id, campaign);
  }
  return id;
}

export async function getCampaigns() {
  if (dbMode === 'firebase') {
    const snap = await firebaseDb.collection('campaigns').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } else if (dbMode === 'sqlite') {
    return sqliteDb.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all().map(r => ({
      ...r, dnd: Boolean(r.dnd), adaptiveScript: Boolean(r.adaptive_script)
    }));
  } else {
    return Array.from(memoryStore.campaigns.values()).reverse();
  }
}

export async function getCampaign(id) {
  if (dbMode === 'firebase') {
    const doc = await firebaseDb.collection('campaigns').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  } else if (dbMode === 'sqlite') {
    const r = sqliteDb.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
    return r ? { ...r, dnd: Boolean(r.dnd), adaptiveScript: Boolean(r.adaptive_script) } : null;
  } else {
    return memoryStore.campaigns.get(id) || null;
  }
}

export async function updateCampaign(id, updates) {
  const allowed = new Set(['name','type','objective','voice','speakingSpeed','tone','startDate','timezone','dailyLimit','dnd','adaptiveScript','status']);
  updates = Object.fromEntries(Object.entries(updates).filter(([key]) => allowed.has(key)));
  if (!Object.keys(updates).length) return;
  if (dbMode === 'firebase') {
    await firebaseDb.collection('campaigns').doc(id).update({ ...sanitizeDoc(updates), updatedAt: new Date() });
  } else if (dbMode === 'sqlite') {
    const sanitized = Object.fromEntries(Object.entries(sanitizeDoc(updates)).map(([k,v]) => [k.replace(/([A-Z])/g, '_$1').toLowerCase(), typeof v === 'boolean' ? Number(v) : v]));
    const fields = Object.keys(sanitized).map(k => `${k} = ?`).join(', ');
    sqliteDb.prepare(`UPDATE campaigns SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...Object.values(sanitized), id);
  } else {
    const existing = memoryStore.campaigns.get(id) || {};
    memoryStore.campaigns.set(id, { ...existing, ...updates });
  }
}

// ─── Call Logs ────────────────────────────────────────────────────────────────
export async function saveCallLog(data) {
  const id = data.id || newId();
  const log = sanitizeDoc({ ...data, id });
  if (dbMode === 'firebase') {
    await firebaseDb.collection('callLogs').doc(id).set({ ...log, createdAt: new Date() });
  } else if (dbMode === 'sqlite') {
    sqliteDb.prepare(`INSERT OR REPLACE INTO call_logs 
      (id,session_id,campaign_id,customer_name,customer_phone,customer_company,customer_role,
       intent,sentiment,conversation_stage,duration,summary,transcript,callback_requested,
       should_end_call,status,start_time,end_time)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, log.sessionId || id, log.campaignId || null,
      log.customerName || null, log.customerPhone || null,
      log.customerCompany || null, log.customerRole || null,
      log.intent || 'Unknown', log.sentiment || 'Neutral',
      log.conversationStage || 'GREETING', log.duration || 0,
      log.summary || null, log.transcript ? JSON.stringify(log.transcript) : null,
      log.callbackRequested ? 1 : 0, log.shouldEndCall ? 1 : 0,
      log.status || 'active', log.startTime || new Date().toISOString(),
      log.endTime || null
    );
  } else {
    memoryStore.callLogs.set(id, log);
  }
  return id;
}

export async function updateCallLog(id, updates) {
  const sanitized = sanitizeDoc(updates);
  if (dbMode === 'firebase') {
    await firebaseDb.collection('callLogs').doc(id).update(sanitized);
  } else if (dbMode === 'sqlite') {
    const COLUMNS = new Set(['campaign_id', 'customer_name', 'customer_phone', 'customer_company', 'customer_role',
      'intent', 'sentiment', 'conversation_stage', 'duration', 'summary', 'transcript', 'callback_requested',
      'should_end_call', 'status', 'start_time', 'end_time']);
    const entries = Object.entries(sanitized)
      .map(([k, v]) => [k.replace(/([A-Z])/g, '_$1').toLowerCase(), v])
      .filter(([col]) => COLUMNS.has(col))
      .map(([col, v]) => [col, typeof v === 'boolean' ? (v ? 1 : 0)
        : (v !== null && typeof v === 'object' ? JSON.stringify(v) : v)]);
    if (!entries.length) return;
    sqliteDb.prepare(`UPDATE call_logs SET ${entries.map(([c]) => `${c} = ?`).join(', ')} WHERE id = ?`)
      .run(...entries.map(([, v]) => v ?? null), id);
  } else {
    const existing = memoryStore.callLogs.get(id) || {};
    memoryStore.callLogs.set(id, { ...existing, ...updates });
  }
}

export async function getCallLogs(filters = {}) {
  if (dbMode === 'firebase') {
    let q = firebaseDb.collection('callLogs');
    if (filters.sessionId) q = q.where('sessionId', '==', filters.sessionId);
    if (filters.status) q = q.where('status', '==', filters.status);
    const snap = await q.orderBy('createdAt', 'desc').limit(filters.limit || 100).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } else if (dbMode === 'sqlite') {
    let sql = 'SELECT * FROM call_logs';
    const params = [];
    const wheres = [];
    if (filters.sessionId) { wheres.push('session_id = ?'); params.push(filters.sessionId); }
    if (filters.status) { wheres.push('status = ?'); params.push(filters.status); }
    if (wheres.length) sql += ' WHERE ' + wheres.join(' AND ');
    sql += ' ORDER BY created_at DESC LIMIT ' + (filters.limit || 100);
    return sqliteDb.prepare(sql).all(...params).map(r => ({
      ...r, callbackRequested: Boolean(r.callback_requested),
      shouldEndCall: Boolean(r.should_end_call),
      sessionId: r.session_id, campaignId: r.campaign_id,
      customerName: r.customer_name, customerPhone: r.customer_phone,
      customerCompany: r.customer_company, customerRole: r.customer_role,
      conversationStage: r.conversation_stage, startTime: r.start_time, endTime: r.end_time,
      transcript: r.transcript ? JSON.parse(r.transcript) : [],
    }));
  } else {
    let logs = Array.from(memoryStore.callLogs.values());
    if (filters.sessionId) logs = logs.filter(l => l.sessionId === filters.sessionId);
    if (filters.status) logs = logs.filter(l => l.status === filters.status);
    return logs.slice(0, filters.limit || 100);
  }
}

export async function getAnalytics() {
  const logs = await getCallLogs({ limit: 10000 });
  const completed = logs.filter(l => l.status === 'completed');
  const total = completed.length;

  const intentCounts = {};
  const sentimentCounts = { Positive: 0, Neutral: 0, Negative: 0 };
  let totalDuration = 0;

  for (const l of completed) {
    intentCounts[l.intent] = (intentCounts[l.intent] || 0) + 1;
    if (l.sentiment) sentimentCounts[l.sentiment] = (sentimentCounts[l.sentiment] || 0) + 1;
    totalDuration += l.duration || 0;
  }

  const interested = intentCounts['Interested'] || 0;
  const conversionRate = total > 0 ? parseFloat(((interested / total) * 100).toFixed(1)) : 0;
  const avgDuration = total > 0 ? Math.round(totalDuration / total) : 0;

  return {
    totalCalls: logs.length,
    dbMode,
    completedCalls: total,
    failedCalls: logs.filter(l => ['failed','busy','no-answer','canceled','interrupted'].includes(l.status)).length,
    activeCalls: logs.filter(l => l.status === 'active').length,
    interested,
    notInterested: intentCounts['Not Interested'] || 0,
    callbackRequested: intentCounts['Callback Requested'] || 0,
    meetingRequested: intentCounts['Meeting Requested'] || 0,
    needsMoreInfo: intentCounts['Needs More Information'] || 0,
    conversionRate,
    avgDuration,
    sentimentDistribution: sentimentCounts,
    recentCalls: logs.filter(l=>l.status!=='active').slice(0, 10).map(l => ({
      id: l.id,
      sessionId: l.sessionId,
      customerName: l.customerName,
      customerCompany: l.customerCompany,
      intent: l.intent,
      status: l.status,
      sentiment: l.sentiment,
      duration: l.duration,
      endTime: l.endTime,
    })),
  };
}
