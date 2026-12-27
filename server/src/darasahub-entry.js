import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import router from './darasahub.js';
const app=express();
app.disable('x-powered-by');
app.use(helmet());
const origins=(process.env.CORS_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
app.use(cors({origin(origin,cb){cb(null,!origin||origins.includes(origin));}}));
app.use(express.json({limit:'64kb'}));
app.use('/api',router);
app.use((err,req,res,next)=>{
 if(err.type==='entity.parse.failed') return res.status(400).json({error:'INVALID_JSON'});
 if(err.type==='entity.too.large') return res.status(413).json({error:'PAYLOAD_TOO_LARGE'});
 res.status(500).json({error:'INTERNAL_ERROR'});
});
const port=Number(process.env.PORT||4000);
app.listen(port,()=>console.log('DarasaHub API listening'));
