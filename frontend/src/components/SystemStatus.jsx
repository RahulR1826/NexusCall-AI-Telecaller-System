import { useEffect, useState } from 'react';
import { getHealth } from '../services/api';
export default function SystemStatus() {
  const [health,setHealth] = useState(null), [error,setError] = useState(false);
  useEffect(() => { let live = true, timer; const load = async () => {
    try { const {data} = await getHealth(); if(live) { setHealth(data.services); setError(false); } }
    catch { if(live) setError(true); }
    finally { if(live) timer=setTimeout(load,5000); }
  }; load(); return () => {live=false;clearTimeout(timer);}; },[]);
  const items = health ? [
    ['API',!error,'Local API'], ['LLM',health.llm.configured,`${health.llm.provider} / ${health.llm.model} (configuration check)`],
    ['Twilio',health.twilio.configured,'Twilio credentials configured'], ['Tunnel',Boolean(health.twilio.publicUrl),health.twilio.publicUrl || 'Set NGROK_AUTHTOKEN or PUBLIC_URL'],
    ['DB',health.database.mode !== 'memory',health.database.mode], ['Phone voice',health.twilio.ttsEngine==='polly' ? health.twilio.configured : health.tts.configured,health.twilio.ttsEngine==='polly'?'Twilio Polly; no ElevenLabs required':'ElevenLabs configured']
  ] : [['API',false,error ? 'Backend unavailable' : 'Connecting']];
  return <div className="flex flex-wrap items-center gap-2" aria-label="System status">{items.map(([name,ok,title]) => <span key={name} title={title} className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${ok && !error ? 'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-800'}`}><span className={`w-1.5 h-1.5 rounded-full ${ok && !error ? 'bg-emerald-500':'bg-amber-500'}`}/>{name}</span>)}</div>;
}
