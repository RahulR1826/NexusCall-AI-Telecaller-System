import {getCallback,saveCallback,completeCallback} from './callbackService.js';
import { getCampaignContext } from './campaignProfileService.js';
import { randomUUID } from 'crypto';
import { getTwilioStatus, normalizeNumber, createOutboundCall, hangupCall, fetchRemoteCall } from './twilioService.js';
import { initSession, getSession, getHistory, getSessionContext, getSessionMetadata, updateSessionMetadata, getAllSessions } from './memoryService.js';
import { saveCallLog, updateCallLog } from '../config/database.js';
import { generateCallSummary } from './conversationService.js';
import { updateContact, isDoNotCall } from './contactService.js';

export const TERMINAL = new Set(['completed','busy','no-answer','failed','canceled','interrupted']);
const finalizing = new Map();
let reconciling = false;
export async function reconcilePhoneCalls() {
  if (reconciling || !getTwilioStatus().configured) return;
  reconciling=true;
  try { for (const meta of getAllSessions()) {
    if (meta.channel!=='phone' || meta.finalized || !meta.callSid) continue;
    try {
      const remote=await fetchRemoteCall(meta.callSid);
      if (TERMINAL.has(remote.status)) await finalizePhoneCall(meta.id,{status:remote.status,duration:remote.duration ? Number(remote.duration) : undefined});
      else updateSessionMetadata(meta.id,{phoneStatus:remote.status});
    } catch { /* Keep the current state; a transient network failure is not a hangup. */ }
  } } finally { reconciling=false; }
}
const dialingNumbers=new Set();
export async function placePhoneCall(args){
  const number=normalizeNumber(args.phone||args.customerInfo?.phone);
  if(number&&(dialingNumbers.has(number)||getAllSessions().some(s=>s.channel==='phone'&&!s.finalized&&getSessionContext(s.id).customerPhone===number)))throw Object.assign(new Error('This customer already has an active call. Wait for it to finish.'),{status:409,code:'ACTIVE_CALL'});
  if(number)dialingNumbers.add(number);
  try{return await placePhoneCallInternal(args);}finally{dialingNumbers.delete(number);}
}
async function placePhoneCallInternal({ phone, customerInfo = {}, campaignId = null, contactId = null,callbackId=null,callbackReason='',callbackTimeZone=null }) {
  const status = getTwilioStatus();
  if (!status.ready) throw Object.assign(new Error('Phone calling needs valid Twilio credentials and a public HTTPS tunnel. Check System Status.'), { status: 503 });
  const to = normalizeNumber(phone || customerInfo.phone);
  if (!to) throw Object.assign(new Error('Enter a valid phone number, e.g. +918148645121'), { status: 400 });
  if (await isDoNotCall(to)) throw Object.assign(new Error('This number requested Do Not Call and is blocked.'), { status: 409 });
  const sessionId = randomUUID();
  const context = { customerName: customerInfo.name || 'there', customerPhone: to, customerCompany: customerInfo.company || '', customerRole: customerInfo.role || '', campaignId, agentName: 'Aria', campaignName: customerInfo.campaignName || 'NexusCall Demo', campaignObjective: customerInfo.campaignObjective || 'introduce NexusCall and book a 15-minute demo' };
  if(customerInfo.businessName)context.businessName=String(customerInfo.businessName).slice(0,120);
  if(customerInfo.productInfo)context.productInfo=String(customerInfo.productInfo).slice(0,3000);
  Object.assign(context,await getCampaignContext(campaignId));
  context.timezone=callbackTimeZone||context.timezone||customerInfo.timezone||'Asia/Kolkata';
  context.callbackReason=String(callbackReason).slice(0,180);
  context.callbackId=callbackId;
  initSession(sessionId,context);
  const callLogId = await saveCallLog({ sessionId, campaignId, customerName: context.customerName, customerPhone: to, customerCompany: context.customerCompany, customerRole: context.customerRole, status: 'active', startTime: new Date().toISOString() });
  updateSessionMetadata(sessionId, { callLogId, contactId,callbackId, channel: 'phone', phoneStatus: 'initiating', emptyTurns: 0 });
  try {
    if(callbackId){const row=await getCallback(callbackId);if(row)await saveCallback({...row,callbackSessionId:sessionId,updatedAt:new Date().toISOString()});}
    // Attach the session before dialing so fast callbacks cannot outrun the contact link.
    if (contactId) await updateContact(contactId, { sessionId, status: 'dialing' });
    const call = await createOutboundCall(to, sessionId);
    const current = getSessionMetadata(sessionId);
    updateSessionMetadata(sessionId, { callSid: call.sid, ...(current.phoneStatus === 'initiating' ? { phoneStatus: call.status || 'queued' } : {}) });
    if (contactId) await updateContact(contactId, { callSid: call.sid });
    return { sessionId, callSid: call.sid, to, status: getSessionMetadata(sessionId).phoneStatus };
  } catch (err) {
    updateSessionMetadata(sessionId, { error: err.message });
    await finalizePhoneCall(sessionId, { status: 'failed', duration: 0 });
    throw err;
  }
}
export async function finalizePhoneCall(sessionId, { status = 'completed', duration } = {}) {
  if (!getSession(sessionId)) return;
  if (finalizing.has(sessionId)) return finalizing.get(sessionId);
  if (getSessionMetadata(sessionId).finalized) return;
  const work = (async () => {
    const meta = getSessionMetadata(sessionId);
    const dur = duration ?? (meta.answeredAt ? Math.max(0, Math.round((Date.now() - Date.parse(meta.answeredAt)) / 1000)) : 0);
    updateSessionMetadata(sessionId, { phoneStatus: status, finalizing: true, duration: dur, agentThinking: false });
    const history = getHistory(sessionId);
    const summary = history.some(m => m.role === 'user')
      ? await generateCallSummary(sessionId, history, getSessionContext(sessionId))
      : { summary: meta.error || `Call ended: ${status}. No customer speech recorded.`, outcome: status, customerInterest: 'None', nextAction: status === 'completed' ? 'Review call' : 'Review number and retry manually' };
    await updateCallLog(meta.callLogId, { status, duration: dur, summary: JSON.stringify(summary), transcript: JSON.stringify(history), endTime: new Date().toISOString(), intent: meta.intent, sentiment: meta.sentiment, conversationStage: meta.conversationStage, callbackRequested: Boolean(meta.callbackRequested) });
    if (meta.contactId) await updateContact(meta.contactId, { status, duration: dur, intent: meta.intent, sentiment: meta.sentiment, error: meta.error || null, endTime: new Date().toISOString() });
    await completeCallback(meta.callbackId,{status:'completed',phoneStatus:status,duration:dur});
    updateSessionMetadata(sessionId, { finalized: true, finalizing: false, summary });
  })();
  finalizing.set(sessionId, work);
  try { await work; } finally { finalizing.delete(sessionId); }
}
export async function endPhoneCall(sessionId) {
  const meta = getSessionMetadata(sessionId);
  if (!meta.callSid) throw Object.assign(new Error('Call not found'), { status: 404 });
  if (meta.finalized) return;
  // Never claim a remote call ended when Twilio rejected hangup.
  await hangupCall(meta.callSid);
  await finalizePhoneCall(sessionId, { status: meta.answeredAt ? 'completed' : 'canceled' });
}
