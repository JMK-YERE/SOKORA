import {timingSafeEqual} from 'node:crypto';
const name='dh_session';
const secure=process.env.NODE_ENV==='production';
const options={httpOnly:true,secure,sameSite:'strict',path:'/'};
export function readSession(req){
 const raw=req.headers.cookie||'';
 const matches=raw.split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
 if(matches.length!==1)return null;
 const v=matches[0].slice(name.length+1);
 return /^[A-Za-z0-9._-]{20,4096}$/.test(v)?v:null;
}
export function setSession(res,token,student){
 res.cookie(name,token,{...options,maxAge:(student?1800:28800)*1000});
}
export function clearSession(res){res.clearCookie(name,options);}
export function sameOrigin(req,res,next){
 if(!['POST','PUT','PATCH','DELETE'].includes(req.method))return next();
 const expected=process.env.PUBLIC_ORIGIN;
 if(!expected)return res.status(503).json({error:'ORIGIN_NOT_CONFIGURED'});
 let origin;try{origin=new URL(req.get('origin')||'').origin;}catch{return res.sendStatus(403);}
 const a=Buffer.from(origin),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return res.sendStatus(403);
 next();
}
export function browserLogin(req,res,next){
 if(req.path!=='/login'&&req.path!=='/student/login')return next();
 const json=res.json.bind(res);
 res.json=function(data){
  if(data?.token){setSession(res,data.token,req.path==='/student/login');const {token,tokenType,...safe}=data;return json(safe);}
  return json(data);
 };
 next();
}
