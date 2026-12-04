import axios from 'axios';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

// One shared deadline includes the primary request and any recovery request.
export async function generateConversationalResponse(messages,options={}){
  if(!config.llm.configured)throw Object.assign(new Error('LLM not configured. Set LLM_API_KEY in backend/.env'),{code:'LLM_NOT_CONFIGURED'});
  const {temperature=0.35,maxTokens=300,responseFormat='text',timeoutMs=config.llm.timeoutMs}=options;
  const started=Date.now(),models=[options.model||config.llm.model];
  if(options.fallbackModel&&!models.includes(options.fallbackModel))models.push(options.fallbackModel);
  else if(options.retries)models.push(models[0]);
  for(const candidate of options.fallbackModels||[])if(candidate&&!models.includes(candidate))models.push(candidate);
  let lastError;
  const finish=(content,model,recovered,attempts)=>options.returnMetadata?{content,model,recovered,attempts,latencyMs:Date.now()-started}:content;
  const valid=content=>typeof content==='string'&&content.trim()&&(!options.validateResponse||options.validateResponse(content));
  for(let i=0;i<models.length;i++){
    const remaining=timeoutMs-(Date.now()-started);if(remaining<250)break;
    const model=models[i],body={model,messages:i? [...messages,{role:'system',content:'Keep using the existing callback proposal fields for requests; never claim an action already happened. Recovery: return a valid JSON object with all requested fields. Even for a refusal, put the spoken refusal inside reply. Do not promise to send, schedule, book or arrange anything; you can only note requests for human confirmation. If the customer asked a question, shouldEndCall must be false unless they explicitly opted out of calls.'}]:messages,temperature,max_tokens:maxTokens};
    if(responseFormat==='json_object')body.response_format={type:'json_object'};
    if(config.llm.provider==='groq'&&/^openai\/gpt-oss-/.test(model)){
      body.reasoning_effort='low';body.max_tokens=Math.max(maxTokens,800);
      if(options.responseSchema)body.response_format={type:'json_schema',json_schema:{name:'nexuscall_response',strict:true,schema:options.responseSchema}};
    }
    if(config.llm.provider==='groq'&&/^qwen\/qwen3\.8/.test(model))body.reasoning_effort='none';
    try{
      const response=await axios.post(config.llm.baseUrl+'/chat/completions',body,{headers:{Authorization:'Bearer '+config.llm.apiKey,'Content-Type':'application/json'},timeout:Math.min(remaining,i===0&&models.length>1?Math.max(1000,Math.floor(timeoutMs*0.6)):remaining)});
      const content=response.data?.choices?.[0]?.message?.content;
      if(!valid(content))throw Object.assign(new Error('Invalid structured answer'),{code:'LLM_INVALID_RESPONSE'});
      logger.info('LLM '+model+' answered in '+(Date.now()-started)+'ms');
      return finish(content,model,i>0,i+1);
    }catch(err){
      const status=err.response?.status;
      // A provider may reject valid JSON only because its metadata did not match a schema.
      const generated=err.response?.data?.error?.failed_generation;
      if(options.validateResponse&&valid(generated))return finish(generated,model,true,i+1);
      lastError=Object.assign(new Error('Language model unavailable'+(status?' (HTTP '+status+')':'')),{code:err.code==='LLM_INVALID_RESPONSE'?err.code:'LLM_ERROR',status});
      logger.warn('LLM attempt failed: '+(status||err.code||'network'));
      if(status===401||status===403)break;
    }
  }
  throw lastError||Object.assign(new Error('Language model turn deadline exceeded'),{code:'LLM_ERROR'});
}
