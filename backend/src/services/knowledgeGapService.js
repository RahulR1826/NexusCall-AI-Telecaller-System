import {createHash} from 'node:crypto';
import {getCampaign,listRecords,putRecord} from '../config/database.js';
const KIND='knowledge_gaps',locks=new Map();
const bad=(message,status=400)=>Object.assign(new Error(message),{status});
async function requireCampaign(id){if(typeof id!=='string'||!await getCampaign(id))throw bad('Campaign not found',404);}
async function mutate(id,fn){
  const previous=locks.get(id)||Promise.resolve();
  const next=previous.catch(()=>{}).then(fn);locks.set(id,next);
  try{return await next;}finally{if(locks.get(id)===next)locks.delete(id);}
}
export async function listKnowledgeGaps(campaignId){
  await requireCampaign(campaignId);
  return (await listRecords(KIND)).filter(g=>g.campaignId===campaignId).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
}
export async function captureKnowledgeGap({campaignId,sessionId,question,reply,channel='web'}){
  if(!campaignId||typeof question!=='string'||!question.trim())return null;
  await requireCampaign(campaignId);
  const text=question.trim().slice(0,1000);
  const normalized=text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  if(!normalized)return null;
  const id=createHash('sha256').update(campaignId+'\0'+normalized).digest('hex').slice(0,32);
  return mutate(id,async()=>{
    const old=(await listRecords(KIND)).find(g=>g.id===id);
    const now=new Date().toISOString();
    const gap={...old,id,campaignId,question:old?.question||text,status:old?.status||'pending',answer:old?.answer||'',createdAt:old?.createdAt||now,updatedAt:now,lastAskedAt:now,occurrences:(old?.occurrences||0)+1,sessionId:String(sessionId||'').slice(0,120),channel,ariaReply:String(reply||'').slice(0,1800)};
    await putRecord(KIND,id,gap);return gap;
  });
}
export async function reviewKnowledgeGap(campaignId,id,action,answer){
  await requireCampaign(campaignId);
  if(!['approve','dismiss','reopen'].includes(action))throw bad('Invalid review action');
  if(action==='approve'&&(typeof answer!=='string'||!answer.trim()||answer.trim().length>2000))throw bad('Enter a verified answer between 1 and 2,000 characters');
  return mutate(id,async()=>{
    const gap=(await listRecords(KIND)).find(g=>g.id===id&&g.campaignId===campaignId);
    if(!gap)throw bad('Question not found in this campaign',404);
    const updated={...gap,status:{approve:'approved',dismiss:'dismissed',reopen:'pending'}[action],updatedAt:new Date().toISOString()};
    if(action==='approve'){updated.answer=answer.trim();updated.approvedAt=updated.updatedAt;}
    await putRecord(KIND,id,updated);return updated;
  });
}
export async function approvedKnowledge(campaignId){
  const gaps=(await listRecords(KIND)).filter(g=>g.campaignId===campaignId&&g.status==='approved'&&g.answer).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  return gaps.map(g=>JSON.stringify({question:g.question,approvedAnswer:g.answer})).join('\n');
}
