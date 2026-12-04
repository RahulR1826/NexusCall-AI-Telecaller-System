import {useEffect,useState} from 'react';
import {getTeamFollowUps,completeTeamFollowUp} from '../services/api';
export default function TeamFollowUps(){
  const [items,setItems]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState('');
  useEffect(()=>{let live=true,timer;async function load(){try{const {data}=await getTeamFollowUps();if(live){setItems(data.filter(r=>r.status==='requested'));setError('');}}catch(e){if(live&&e.response?.status!==404)setError('Could not load team follow-up requests.');}finally{if(live)timer=setTimeout(load,5000);}}load();return()=>{live=false;clearTimeout(timer);};},[]);
  async function done(id){setBusy(id);try{await completeTeamFollowUp(id);setItems(rows=>rows.filter(r=>r.id!==id));}catch{setError('Could not update the follow-up request.');}finally{setBusy('');}}
  if(!items.length&&!error)return null;
  return <section className="card p-5 space-y-4"><div><h2 className="font-semibold">Team follow-up requests</h2><p className="text-xs text-slate-500 mt-2">These need a person from your team. They do not trigger automatic AI calls; contact the customer to confirm availability.</p></div>{items.map(row=><article key={row.id} className="border rounded-xl p-4 space-y-2"><p className="font-semibold text-sm">{row.customerName} · {row.phone}</p><p className="text-sm">{row.question}</p><p className="text-xs text-slate-500">{row.campaignName} · {row.reason}</p><p className="text-sm text-primary-700">Preferred time: {row.preferredTime||'Not yet confirmed; contact customer to arrange'}</p><button type="button" className="btn-ghost border" disabled={!!busy} onClick={()=>done(row.id)}>Mark contacted</button></article>)}{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}</section>;
}
