// One complete MediaRecorder file per utterance, including its codec header.
// Capture is suspended while transcribing, thinking, and playing agent audio.
class VoiceCapture {
  constructor() { this.isListening=false;this.isMuted=false;this._aiPlaying=false;this.processing=false;this.level=0;this.currentAudio=null;this.cancelPlayback=null; }
  getAudioLevel(){return this.level;}
  isAIPlaying(){return this._aiPlaying;}
  async requestMicPermission(){try{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop());return true;}catch{return false;}}
  async startMicrophoneCapture(callback){
    if(this.isListening)return;
    this.callback=callback;
    this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    this.context=new(window.AudioContext||window.webkitAudioContext)();await this.context.resume();
    this.analyser=this.context.createAnalyser();this.analyser.fftSize=512;
    this.context.createMediaStreamSource(this.stream).connect(this.analyser);
    this.isListening=true;this.setMuted(this.isMuted);
    const data=new Uint8Array(this.analyser.fftSize);
    const tick=()=>{
      if(!this.isListening)return;
      this.analyser.getByteTimeDomainData(data);const rms=Math.sqrt(data.reduce((sum,n)=>sum+(n-128)**2,0)/data.length);
      this.level=Math.min(100,Math.round(rms*5));
      if(!this.nativeMode&&!this.isMuted&&!this._aiPlaying&&!this.processing){
        if(rms>5){this.lastSpeech=Date.now();if(!this.recorder)this.beginUtterance();}
        if(this.recorder&&(Date.now()-this.lastSpeech>900||Date.now()-this.speechStart>25000))this.finishUtterance();
      }
      this.frame=requestAnimationFrame(tick);
    };tick();
  }
  async startBrowserRecognition(onText,onError=()=>{}){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition)throw new Error('Browser speech recognition is unavailable. Open in Chrome or use text input.');
    this.nativeMode=true;
    try{await this.startMicrophoneCapture(()=>{});}catch(e){this.nativeMode=false;this.stopMicrophoneCapture();throw e;}
    const recognition=new Recognition();this.recognition=recognition;
    recognition.lang='en-IN';recognition.continuous=true;recognition.interimResults=false;
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{this.stopMicrophoneCapture();reject(new Error('Speech recognition did not start. Check microphone permission or use text input.'));},12000);
      recognition.onstart=()=>{this.recognitionRunning=true;clearTimeout(timeout);resolve();};
      recognition.onerror=e=>{
        if(['no-speech','aborted'].includes(e.error))return;
        clearTimeout(timeout);this.stopMicrophoneCapture();
        const error=new Error(`Browser speech recognition unavailable (${e.error}). You can continue by typing.`);onError(error.message);reject(error);
      };
      recognition.onend=()=>{this.recognitionRunning=false;this.resumeRecognition();};
      recognition.onresult=async event=>{
        if(!this.isListening||this.isMuted||this._aiPlaying||this.processing)return;
        let text='';for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal)text+=event.results[i][0].transcript+' ';
        if(!text.trim())return;
        this.processing=true;recognition.stop();
        try{await onText(text.trim());}finally{this.processing=false;this.resumeRecognition();}
      };
      try{recognition.start();}catch(error){clearTimeout(timeout);this.stopMicrophoneCapture();reject(error);}
    });
  }
  resumeRecognition(){
    clearTimeout(this.recognitionTimer);
    if(!this.nativeMode||!this.isListening)return;
    this.recognitionTimer=setTimeout(()=>{
      if(!this.isListening||!this.nativeMode)return;
      if(this.isMuted||this.processing||this._aiPlaying){this.resumeRecognition();return;}
      if(!this.recognitionRunning){try{this.recognition?.start();}catch{this.resumeRecognition();}}
    },350);
  }
  beginUtterance(){
    const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    const recorder=new MediaRecorder(this.stream,mime?{mimeType:mime}:{}),chunks=[];
    this.recorder=recorder;this.speechStart=Date.now();
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=async()=>{
      const blob=new Blob(chunks,{type:recorder.mimeType});
      try{if(this.isListening&&blob.size>500&&Date.now()-this.speechStart>300)await this.callback(blob,recorder.mimeType);}
      finally{this.processing=false;}
    };
    recorder.start();
  }
  finishUtterance(){const r=this.recorder;this.recorder=null;this.processing=true;if(r?.state==='recording')r.stop();}
  stopMicrophoneCapture(){
    this.nativeMode=false;clearTimeout(this.recognitionTimer);
    if(this.recognition){this.recognition.onend=null;this.recognition.onerror=null;this.recognition.onresult=null;try{this.recognition.abort();}catch{}this.recognition=null;this.recognitionRunning=false;}
    this.isListening=false;cancelAnimationFrame(this.frame);this.recorder?.stop();this.recorder=null;
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    this.context?.close().catch(()=>{});this.context=null;this.level=0;this.processing=false;
  }
  setMuted(value){this.isMuted=value;this.stream?.getAudioTracks().forEach(t=>t.enabled=!value);if(value)this.recognition?.stop();else this.resumeRecognition();}
  async playAudio(base64){
    this.stopAudio();this._aiPlaying=true;this.recognition?.stop();
    return new Promise(resolve=>{
      const audio=new Audio(`data:audio/mpeg;base64,${base64}`);this.currentAudio=audio;
      const done=()=>{if(this.currentAudio===audio){this.currentAudio=null;this._aiPlaying=false;}this.cancelPlayback=null;resolve();};
      this.cancelPlayback=done;audio.onended=done;audio.onerror=done;audio.play().catch(done);
    });
  }
  async speakText(text){
    if(!window.speechSynthesis)return;
    this.stopAudio();this._aiPlaying=true;this.recognition?.stop();
    return new Promise(resolve=>{const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-IN';const done=()=>{this._aiPlaying=false;this.cancelPlayback=null;resolve();};this.cancelPlayback=done;utterance.onend=done;utterance.onerror=done;window.speechSynthesis.speak(utterance);});
  }
  stopAudio(){if(this.currentAudio){this.currentAudio.pause();this.currentAudio.src='';this.currentAudio=null;}window.speechSynthesis?.cancel();this.cancelPlayback?.();this.cancelPlayback=null;this._aiPlaying=false;}
  setVolume(v){if(this.currentAudio)this.currentAudio.volume=Math.max(0,Math.min(1,v));}
}
export const voiceService=new VoiceCapture();
