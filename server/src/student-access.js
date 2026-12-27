import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { authenticate } from './darasahub.js';
const router=express.Router();
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
function key(){const s=process.env.DARASAHUB_JWT_SECRET;if(!s||Buffer.byteLength(s)<32)throw Error('JWT configuration');return s;}
router.post('/student/login',async(req,res)=>{
 const {schoolCode,admissionNo,pin}=req.body||{};
 if(!valid(schoolCode,40)||!valid(admissionNo,50)||typeof pin!=='string'||!/^\d{6,8}$/.test(pin))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
 const secret=key();
 const result=await pool.query(`SELECT a.id,a.user_id,a.pin_hash,a.locked_until,u.auth_version,s.id AS student_id,s.school_id
 FROM darasahub_schools h JOIN darasahub_students s ON s.school_id=h.id
 JOIN darasahub_student_accounts a ON a.school_id=s.school_id AND a.student_id=s.id
 JOIN darasahub_users u ON u.school_id=a.school_id AND u.id=a.user_id
 WHERE h.code=$1 AND s.admission_no=$2 AND h.active AND a.active AND u.active AND u.role='STUDENT' AND a.pin_hash IS NOT NULL`,[schoolCode.trim(),admissionNo.trim()]);
 const a=result.rows[0];
 const dummy=process.env.DARASAHUB_DUMMY_PIN_HASH;
 if(!dummy)throw Error('Dummy hash configuration');
 const ok=await bcrypt.compare(pin,a?.pin_hash||dummy);
 if(!a||!ok|| (a.locked_until&&new Date(a.locked_until)>new Date())){
 if(a)await pool.query(`UPDATE darasahub_student_accounts SET failed_attempts=CASE WHEN locked_until IS NOT NULL AND locked_until<=now() THEN 1 ELSE failed_attempts+1 END,locked_until=CASE WHEN (CASE WHEN locked_until IS NOT NULL AND locked_until<=now() THEN 1 ELSE failed_attempts+1 END)>=5 THEN now()+interval '15 minutes' ELSE NULL END WHERE id=$1 AND (locked_until IS NULL OR locked_until<=now())`,[a.id]);
 return res.status(401).json({error:'INVALID_CREDENTIALS'});
 }
 const reset=await pool.query('UPDATE darasahub_student_accounts SET failed_attempts=0,locked_until=NULL WHERE id=$1 AND active AND (locked_until IS NULL OR locked_until<=now())',[a.id]);
 if(!reset.rowCount)return res.status(401).json({error:'INVALID_CREDENTIALS'});
 const token=jwt.sign({sub:String(a.user_id),schoolId:String(a.school_id),studentId:String(a.student_id),role:'STUDENT',authVersion:a.auth_version},secret,{algorithm:'HS256',expiresIn:'30m',issuer:'darasahub',audience:'darasahub'});
 await pool.query("INSERT INTO darasahub_student_access_audit(school_id,student_id,event) VALUES($1,$2,'LOGIN')",[a.school_id,a.student_id]);
 res.set('Cache-Control','no-store').json({token,tokenType:'Bearer',expiresIn:1800});
 }catch(e){console.error('Student login:',e.message);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
router.get('/student/me',authenticate,async(req,res)=>{
 if(req.schoolAuth.role!=='STUDENT'||!req.schoolAuth.studentId)return res.status(403).json({error:'FORBIDDEN'});
 try{
 const q=await pool.query(`SELECT s.admission_no,s.full_name FROM darasahub_students s JOIN darasahub_student_accounts a ON a.school_id=s.school_id AND a.student_id=s.id JOIN darasahub_users u ON u.school_id=a.school_id AND u.id=a.user_id JOIN darasahub_schools h ON h.id=s.school_id WHERE s.school_id=$1 AND s.id=$2 AND a.user_id=$3 AND a.active AND u.active AND h.active`,[req.schoolAuth.schoolId,req.schoolAuth.studentId,req.schoolAuth.sub]);
 if(!q.rows.length)return res.status(403).json({error:'FORBIDDEN'});
 res.set('Cache-Control','no-store').json({student:q.rows[0]});
 }catch{res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;