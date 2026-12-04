import assert from 'node:assert/strict';
const {voiceService}=await import('../src/services/voiceService.js');
let trackStopped=false,recognizer;
class Recognition {
  constructor(){recognizer=this;}
  start(){queueMicrotask(()=>this.onstart?.());}
  stop(){queueMicrotask(()=>this.onend?.());}
  abort(){}
}
class AudioContext {
  async resume(){}
  createAnalyser(){return {fftSize:512,getByteTimeDomainData:data=>data.fill(128)};}
  createMediaStreamSource(){return {connect(){}};}
  async close(){}
}
globalThis.window={SpeechRecognition:Recognition,AudioContext,speechSynthesis:{cancel(){},speak(u){queueMicrotask(()=>u.onend());}}};
globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
const track={enabled:true,stop(){trackStopped=true;}};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(){return {getTracks:()=>[track],getAudioTracks:()=>[track]};}}}});
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
const heard=[];
try{
  await voiceService.startBrowserRecognition(async text=>heard.push(text));
  const speech=text=>({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal:true})]});
  await recognizer.onresult(speech('Hello Aria'));
  assert.deepEqual(heard,['Hello Aria']);
  voiceService._aiPlaying=true;await recognizer.onresult(speech('agent audio'));voiceService._aiPlaying=false;
  voiceService.setMuted(true);await recognizer.onresult(speech('muted audio'));voiceService.setMuted(false);
  assert.equal(heard.length,1);
  await voiceService.speakText('A spoken reply');assert.equal(voiceService.isAIPlaying(),false);
  voiceService.stopMicrophoneCapture();assert.equal(trackStopped,true);assert.equal(voiceService.isListening,false);assert.equal(voiceService.recognition,null);
  delete window.SpeechRecognition;
  await assert.rejects(voiceService.startBrowserRecognition(()=>{}),/unavailable/);
  console.log('PASS Browser speech: final transcripts, echo suppression, mute, playback, cleanup, unsupported-browser fallback');
}finally{voiceService.stopMicrophoneCapture();voiceService.stopAudio();}
