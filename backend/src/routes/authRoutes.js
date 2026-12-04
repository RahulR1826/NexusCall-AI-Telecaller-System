import { Router } from 'express';
import { randomBytes, randomUUID, createHash, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { listRecords, putRecord } from '../config/database.js';
const scrypt=promisify(scryptCallback), router=Router(), attempts=new Map();
const COOKIE='voiceiq_session', TTL=7*24*60*60*1000;
const hash=value=>createHash('sha256').update(value).digest('hex');
const publicUser=user=>({id:user.id,name:user.name,email:user.email,workspaceName:user.workspaceName});
function sessionToken(req){return (req.headers.cookie||'').split(';').map(p=>p.trim()).find(p=>p.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';}
function cookie(req,res,token,maxAge=TTL){res.cookie(COOKIE,token,{httpOnly:true,sameSite:'lax',secure:req.secure||req.get('x-forwarded-proto')==='https',path:'/api',maxAge});}
async function newSession(req,res,user){const token=randomBytes(32).toString('hex');await putRecord('auth_sessions',hash(token),{id:hash(token),userId:user.id,expiresAt:Date.now()+TTL});cookie(req,res,token);res.json({user:publicUser(user)});}
export async function requireAuth(req,res,next){
  try{const token=sessionToken(req);if(!token)return res.status(401).json({error:'Please sign in to your workspace'});
    const session=(await listRecords('auth_sessions')).find(s=>s.id===hash(token)&&s.expiresAt>Date.now());
    const user=session&&(await listRecords('users')).find(u=>u.id===session.userId);
    if(!user)return res.status(401).json({error:'Your session expired. Please sign in again.'});req.user=publicUser(user);next();
  }catch(e){next(e);}
}
router.get('/status',async(req,res,next)=>{try{res.json({hasOwner:(await listRecords('users')).length>0});}catch(e){next(e);}});
router.get('/me',requireAuth,(req,res)=>res.json({user:req.user}));
let creating=false;
router.post('/setup',async(req,res,next)=>{
  if(!['localhost','127.0.0.1','[::1]','::1'].includes(req.hostname))return res.status(403).json({error:'Create the workspace owner account from localhost on this computer.'});
  if(creating)return res.status(409).json({error:'Workspace setup is already in progress'});creating=true;
  try{
    if((await listRecords('users')).length)return res.status(409).json({error:'This workspace already has an owner. Please sign in.'});
    const {name,email,password,workspaceName}=req.body;
    if(!String(name||'').trim()||!/^\S+@\S+\.\S+$/.test(String(email||''))||typeof password!=='string'||password.length<8||password.length>128)return res.status(400).json({error:'Enter your name, a valid email, and a password of 8–128 characters.'});
    const salt=randomBytes(16).toString('hex'),key=await scrypt(password,salt,64);
    const user={id:randomUUID(),name:String(name).trim().slice(0,80),email:String(email).trim().toLowerCase(),workspaceName:String(workspaceName||'My workspace').trim().slice(0,80),salt,passwordHash:key.toString('hex'),createdAt:new Date().toISOString()};
    await putRecord('users',user.id,user);await newSession(req,res,user);
  }catch(e){next(e);}finally{creating=false;}
});
router.post('/login',async(req,res,next)=>{
  try{
    const ip=req.ip,now=Date.now(),entry=attempts.get(ip)||{count:0,until:now+15*60*1000};
    if(entry.until<now){entry.count=0;entry.until=now+15*60*1000;}
    if(entry.count>=8)return res.status(429).json({error:'Too many sign-in attempts. Please try again in 15 minutes.'});
    const email=String(req.body.email||'').trim().toLowerCase(),password=req.body.password;
    if(typeof password!=='string'||password.length>128)return res.status(400).json({error:'Enter a valid email and password.'});
    const user=(await listRecords('users')).find(u=>u.email===email);
    const actual=await scrypt(password,user?.salt||'voiceiq-invalid-user',64);
    if(!user||!timingSafeEqual(actual,Buffer.from(user.passwordHash,'hex'))){entry.count++;attempts.set(ip,entry);return res.status(401).json({error:'Email or password is incorrect.'});}
    attempts.delete(ip);await newSession(req,res,user);
  }catch(e){next(e);}
});
router.post('/logout',async(req,res,next)=>{try{const token=sessionToken(req);if(token)await putRecord('auth_sessions',hash(token),{id:hash(token),expiresAt:0});cookie(req,res,'',0);res.json({ok:true});}catch(e){next(e);}});
export default router;
