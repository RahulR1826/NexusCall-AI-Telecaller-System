const aliases={'IST (UTC+5:30)':'Asia/Kolkata',IST:'Asia/Kolkata','EST (UTC-5)':'America/New_York','PST (UTC-8)':'America/Los_Angeles','GMT (UTC+0)':'Europe/London',UTC:'UTC'};
export function callbackTimezone(zone){const value=aliases[zone]||zone||'Asia/Kolkata';try{new Intl.DateTimeFormat('en',{timeZone:value}).format();return value;}catch{throw Object.assign(new Error('Please specify a valid timezone, such as Asia/Kolkata.'),{status:400});}}
function parts(ms,zone){return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));}
function stamp(p){return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second||0);}
export function formatCallbackTime(iso,zone){const tz=callbackTimezone(zone);return new Intl.DateTimeFormat('en-IN',{timeZone:tz,weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'longOffset'}).format(new Date(iso))+' ('+tz+')';}
export function resolveCallbackTime(localDateTime,zone,now=Date.now()){
  if(typeof localDateTime!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(localDateTime))throw Object.assign(new Error('Please give an exact date and time, including AM or PM.'),{status:400});
  const timeZone=callbackTimezone(zone),n=localDateTime.match(/\d+/g).map(Number),target={year:n[0],month:n[1],day:n[2],hour:n[3],minute:n[4],second:n[5]||0},utc=stamp(target),check=new Date(utc);
  if(check.getUTCFullYear()!==target.year||check.getUTCMonth()+1!==target.month||check.getUTCDate()!==target.day||target.hour>23||target.minute>59||target.second>59)throw Object.assign(new Error('That date or time is invalid. Please choose another.'),{status:400});
  const offsets=new Set();for(let h=-36;h<=36;h+=6){const sample=utc+h*3600000;offsets.add(stamp(parts(sample,timeZone))-sample);}
  const matches=[...offsets].map(offset=>utc-offset).filter(candidate=>stamp(parts(candidate,timeZone))===utc);
  if(matches.length!==1)throw Object.assign(new Error(matches.length?'That local time occurs twice because of daylight saving. Please choose an unambiguous time.':'That local time does not exist because of daylight saving. Please choose another time.'),{status:400});
  const due=matches[0];if(due<=now+5000)throw Object.assign(new Error('Please choose a callback time in the future.'),{status:400});
  if(due>now+366*86400000)throw Object.assign(new Error('Please choose a callback within the next year.'),{status:400});
  const dueAt=new Date(due).toISOString();return {dueAt,timeZone,localDateTime,label:formatCallbackTime(dueAt,timeZone),spokenLabel:new Intl.DateTimeFormat('en-IN',{timeZone,weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'long'}).format(new Date(dueAt))};
}

export function callbackLocalDateTime(iso,zone){const p=parts(Date.parse(iso),callbackTimezone(zone));return p.year+'-'+String(p.month).padStart(2,'0')+'-'+String(p.day).padStart(2,'0')+'T'+String(p.hour).padStart(2,'0')+':'+String(p.minute).padStart(2,'0')+':'+String(p.second).padStart(2,'0');}
const words={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60};
export function explicitCallbackTime(message,history=[]){
  const text=String(message).toLowerCase();
  const relative=text.match(/\b(?:in|after)\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|sixty)\s+(minutes?|mins?|hours?|hrs?)\b/);
  if(relative){const count=Number(relative[1])||words[relative[1]];if(count>0&&count<=1440)return {explicit:true,delayMs:count*(/hour|hr/.test(relative[2])?3600000:60000)};}
  const hours='(?:\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)';
  if(new RegExp('\\b'+hours+'\\s*(?:a\\.?\\s*m\\.?|p\\.?\\s*m\\.?)\\b','i').test(text)||/\b(?:noon|midnight)\b/.test(text)||/\b(?:[01]\d|2[0-3]):[0-5]\d\b/.test(text)||/\bat\s+(?:1[3-9]|2[0-3])\b/.test(text))return {explicit:true};
  const past=history.slice(-8).filter(m=>m.role==='user').map(m=>m.content).join(' ');
  if(/\b(?:morning|afternoon|evening|night)\b/i.test(text+' '+past)&&new RegExp('\\b'+hours+'\\b','i').test(text))return {explicit:true};
  return {explicit:false};
}

export function callbackRelativeDate(local,zone,message,now=Date.now()){
  const text=String(message).toLowerCase(),today=parts(now,callbackTimezone(zone));let days=null;
  if(/\bday after tomorrow\b/.test(text))days=2;else if(/\btomorrow\b/.test(text))days=1;else if(/\btoday\b/.test(text))days=0;
  const day=new Date(Date.UTC(today.year,today.month-1,today.day));
  if(days===null){const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];const target=weekdays.findIndex(w=>new RegExp('\\b'+w+'\\b').test(text));if(target>=0){days=(target-day.getUTCDay()+7)%7;if(days===0&&/\bnext\b/.test(text))days=7;}}
  if(days===null)return local;
  day.setUTCDate(day.getUTCDate()+days);return day.toISOString().slice(0,10)+local.slice(10);
}
