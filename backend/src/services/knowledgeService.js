// Select evidence only; the language model composes every normal customer reply.
const terms=text=>new Set(String(text).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]);
export function selectKnowledge(notes='',query='',budget=6500){
  const text=String(notes).slice(0,20000);
  if(text.length<=budget)return text;
  const chunks=text.match(/[^\n]+(?:\n|$)/g)||[text];
  const pieces=chunks.flatMap(c=>c.match(/[\s\S]{1,900}/g)||[]);
  const wanted=terms(query);
  const ranked=pieces.map((text,index)=>({text,index,score:[...terms(text)].filter(t=>wanted.has(t)).length})).sort((a,b)=>b.score-a.score||a.index-b.index);
  let used=0;const selected=[];
  for(const chunk of ranked)if(used+chunk.text.length<=budget){selected.push(chunk);used+=chunk.text.length;}
  return selected.sort((a,b)=>a.index-b.index).map(c=>c.text).join('\n');
}
export function conversationMessages(history,message){
  const clean=history.filter(m=>['user','assistant'].includes(m.role)&&typeof m.content==='string');
  if(clean.at(-1)?.role==='user'&&clean.at(-1).content===message)clean.pop();
  const recent=clean.slice(-8).map(m=>({role:m.role,content:m.content.slice(0,1200)}));
  const older=clean.slice(0,-8).filter(m=>m.role==='user').map(m=>m.content);
  // Preserve earlier needs and numbers even after they leave the recent turn window.
  const recall=selectKnowledge(older.join('\n'),message,1200);
  return {recent,recall};
}
