import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
  withCredentials:true,
});
api.interceptors.response.use(r=>r,error=>{if(error.response?.status===401&&!error.config?.url?.startsWith('/auth/'))window.dispatchEvent(new Event('voiceiq:unauthorized'));return Promise.reject(error);});

// ── Health ────────────────────────────────────────────────────────────────────
export const getHealth = () => api.get('/health');
export const getPhoneStatus = () => api.get('/twilio/status');
export const dialPhone = (data) => api.post('/twilio/call', data);
export const hangupPhone = (sessionId) => api.post('/twilio/hangup', { sessionId });
export const getPhoneSession = (id) => api.get(`/twilio/session/${id}`);
export const uploadContacts = (id, csv) => api.post(`/campaign/${id}/contacts`, { csv });
export const getFeedback = () => api.get('/feedback');
export const saveFeedback = (data) => api.post('/feedback', data);
export const getCallLogs = () => api.get('/analytics/calls');

// ── Call endpoints ────────────────────────────────────────────────────────────
export const startCall = (data) => api.post('/call/start', data);
export const sendMessage = (message, sessionId) => api.post('/call', { message, sessionId });
export const endCall = (sessionId) => api.post('/call/summary', { sessionId });
export const getCallHistory = (sessionId) => api.get(`/call/history/${sessionId}`);
export const transcribeAudio = (audioData, contentType) =>
  api.post('/call/stt', { audioData, contentType });

// ── Voice endpoints ───────────────────────────────────────────────────────────
export const textToSpeech = (text, voiceId) =>
  api.post('/voice/tts', { text, voiceId });

// ── Campaign endpoints ────────────────────────────────────────────────────────
export const createCampaign = (data) => api.post('/campaign', data);
export const getCampaigns = () => api.get('/campaign');
export const getCampaign = (id) => api.get(`/campaign/${id}`);
export const updateCampaign = (id, data) => api.put(`/campaign/${id}`, data);
export const startCampaign = (id) => api.post(`/campaign/${id}/start`);
export const pauseCampaign = (id) => api.post(`/campaign/${id}/pause`);
export const stopCampaign = (id) => api.post(`/campaign/${id}/stop`);

// ── Analytics endpoint ────────────────────────────────────────────────────────
export const getAnalytics = () => api.get('/analytics');

// Keep legacy compat name
export { getCampaigns as getCampaigns_legacy };
export { getAnalytics as getAnalytics_legacy };

export default api;

// Owner-reviewed campaign knowledge.
export const getKnowledgeGaps=(campaignId)=>api.get('/knowledge-gaps/'+encodeURIComponent(campaignId),{timeout:5000});
export const reviewKnowledgeGap=(campaignId,id,action,answer)=>api.post('/knowledge-gaps/'+encodeURIComponent(campaignId)+'/'+encodeURIComponent(id)+'/'+action,{answer});

export const getCallbacks=()=>api.get('/callbacks',{timeout:5000});
export const changeCallback=(id,action,data={})=>api.post('/callbacks/'+encodeURIComponent(id)+'/'+action,data);

export const getTeamFollowUps=()=>api.get('/callbacks/team',{timeout:5000});
export const completeTeamFollowUp=(id)=>api.post('/callbacks/team/'+encodeURIComponent(id)+'/contacted');
