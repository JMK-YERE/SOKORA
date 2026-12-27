import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import base from './darasahub.js';
import student from './student-access.js';
import registration from './student-registration.js';
import academic from './academic-api.js';
import teacher from './teacher-assessment.js';
import approval from './results-approval.js';
import readiness from './results-readiness.js';
import curriculum from './curriculum-api.js';
import catalog from './curriculum-catalog-api.js';
import attendance from './attendance.js';
import family from './family-portal.js';
import reports from './report-engine.js';
import finance from './finance-api.js';
import boarding from './boarding-api.js';
import sms from './sms-api.js';
import {checkDatabase} from './db.js';
import {sameOrigin,browserLogin} from './browser-session.js';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const app=express();
app.disable('x-powered-by');
app.use(helmet());
const origins=(process.env.CORS_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
app.use(cors({origin(origin,cb){cb(null,!origin||origins.includes(origin));}}));
app.use(express.json({limit:'64kb'}));
app.get('/health/live',(_req,res)=>res.status(200).json({status:'live'}));
app.get('/health/ready',async(_req,res)=>{
 try {
  if(!process.env.DATABASE_URL || !process.env.SESSION_SECRET || !process.env.PUBLIC_ORIGIN) throw new Error('configuration');
  if(!await checkDatabase()) throw new Error('database');
  res.status(200).json({status:'ready'});
 } catch {res.status(503).json({status:'not_ready'});}
});
app.use('/api',sameOrigin,browserLogin,base,student,registration,academic,teacher,approval,readiness,curriculum,catalog,attendance,family,reports,finance,boarding,sms);
app.use((err,req,res,next)=>{
 if(err.type==='entity.parse.failed')return res.status(400).json({error:'INVALID_JSON'});
 if(err.type==='entity.too.large')return res.status(413).json({error:'PAYLOAD_TOO_LARGE'});
 res.status(500).json({error:'INTERNAL_ERROR'});
});
const publicDir=fileURLToPath(new URL('../public/',import.meta.url));
app.use(express.static(publicDir,{index:false,fallthrough:true}));
app.get(['/', '/login','/dashboard'],(_req,res)=>res.sendFile(path.join(publicDir,'index.html')));
const port=Number(process.env.PORT||4000);
app.listen(port,()=>console.log('DarasaHub assessment API listening'));