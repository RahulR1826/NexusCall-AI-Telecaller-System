import { approvedKnowledge } from './knowledgeGapService.js';
import { listRecords, putRecord, getCampaign } from '../config/database.js';
const limits={callIntroduction:600,businessName:120,product:2400,offer:2400,adminName:120,knowledgeBase:20000,qualificationCriteria:2000};
export async function saveCampaignProfile(id,data){
  const old=await getCampaignProfile(id),profile={...old,id};
  for(const [key,limit] of Object.entries(limits))if(data[key]!==undefined)profile[key]=String(data[key]).trim().slice(0,limit);
  await putRecord('campaign_profiles',id,profile);return profile;
}
export async function getCampaignProfile(id){return (await listRecords('campaign_profiles')).find(p=>p.id===id)||{};}
export function productContext(profile){
  if(!profile.businessName&&!profile.product&&!profile.knowledgeBase&&!profile.offer&&!profile.callIntroduction)return {};
  return {callIntroduction:profile.callIntroduction||'',productDescription:profile.product||'',businessName:profile.businessName||'our team',productInfo:JSON.stringify({business:profile.businessName||'Not supplied',product:profile.product||'Not supplied',offer:profile.offer||'Not supplied',followUpContact:profile.adminName||'the sales team'}),knowledgeBase:profile.knowledgeBase||'',qualificationCriteria:profile.qualificationCriteria||''};
}
export async function getCampaignContext(id){
  if(!id)return {};
  const campaign=await getCampaign(id);
  if(!campaign)throw Object.assign(new Error('Campaign not found'),{status:404});
  return {businessName:'our team',productInfo:'No product facts supplied for this campaign.',...productContext(await getCampaignProfile(id)),approvedKnowledge:await approvedKnowledge(id),campaignName:campaign.name,campaignObjective:campaign.objective||'Understand customer needs',timezone:campaign.timezone||'Asia/Kolkata',tone:campaign.tone||'warm and professional'};
}
