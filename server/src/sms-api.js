import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
router.use(authenticate);
router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});next();});
router.post('/sms/queue',async(req,res)=>{const {recipient,message}=req.body||{};if(typeof recipient!=='string'||!/^\+[1-9]\d{7,14}$/.test(recipient)||typeof message!=='string'||!message.trim()||message.trim().length>480)return res.status(400).json({error:'INVALID_INPUT'});try{const q=await pool.query("INSERT INTO darasahub_sms_outbox(school_id,recipient,message) VALUES($1,$2,$3) RETURNING id,status,created_at",[req.schoolAuth.schoolId,recipient,message.trim()]);res.status(202).json({queued:q.rows[0],delivered:false});}catch{res.status(503).json({error:'DATABASE_UNAVAILABLE'});}});
export default router;