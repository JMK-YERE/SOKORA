import express from 'express';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { authenticate } from './darasahub.js';
const router=express.Router();
const allowed=(req,res,next)=>{
 if(!['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 next();
};
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n;
router.post('/students',authenticate,allowed,async(req,res)=>{
 const {admissionNo,fullName}=req.body||{};
 if(!valid(admissionNo,50)||!valid(fullName,200))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 let client;
 try{
 client=await pool.connect();await client.query('BEGIN');
 const s=await client.query('INSERT INTO darasahub_students(school_id,admission_no,full_name) VALUES($1,$2,$3) RETURNING id,admission_no,full_name',[req.schoolAuth.schoolId,admissionNo.trim(),fullName.trim()]);
 const student=s.rows[0];
 // Placeholder hash cannot authenticate; initial PIN is set separately.
 const u=await client.query("INSERT INTO darasahub_users(school_id,email,password_hash,role) VALUES($1,$2,$3,'STUDENT') RETURNING id",[req.schoolAuth.schoolId,'student-'+student.id+'@internal.invalid','!DISABLED!']);
 await client.query('INSERT INTO darasahub_student_accounts(school_id,student_id,user_id) VALUES($1,$2,$3)',[req.schoolAuth.schoolId,student.id,u.rows[0].id]);
 await client.query("INSERT INTO darasahub_student_access_audit(school_id,student_id,event) VALUES($1,$2,'REGISTERED')",[req.schoolAuth.schoolId,student.id]);
 await client.query('COMMIT');res.status(201).json({student,pinSetupRequired:true});
 }catch(e){if(client)await client.query('ROLLBACK').catch(()=>{});if(e.code==='23505')return res.status(409).json({error:'ADMISSION_NUMBER_EXISTS'});res.status(503).json({error:'SERVICE_UNAVAILABLE'});}finally{client?.release();}
});
router.put('/students/:id/pin',authenticate,allowed,async(req,res)=>{
 const id=req.params.id;const {pin}=req.body||{};
 if(!/^\d{1,18}$/.test(id)||typeof pin!=='string'||!/^\d{6,8}$/.test(pin))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 let client;
 try{
 const hash=await bcrypt.hash(pin,12);
 client=await pool.connect();await client.query('BEGIN');
 const q=await client.query('UPDATE darasahub_student_accounts SET pin_hash=$1,pin_changed_at=now(),failed_attempts=0,locked_until=NULL WHERE school_id=$2 AND student_id=$3 AND active RETURNING student_id,user_id',[hash,req.schoolAuth.schoolId,id]);
 if(!q.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'NOT_FOUND'});}
 await client.query('UPDATE darasahub_users SET auth_version=auth_version+1 WHERE school_id=$1 AND id=$2',[req.schoolAuth.schoolId,q.rows[0].user_id]);
 await client.query("INSERT INTO darasahub_student_access_audit(school_id,student_id,event) VALUES($1,$2,'PIN_SET')",[req.schoolAuth.schoolId,id]);
 await client.query('COMMIT');res.set('Cache-Control','no-store').json({ok:true});
 }catch{if(client)await client.query('ROLLBACK').catch(()=>{});res.status(503).json({error:'SERVICE_UNAVAILABLE'});}finally{client?.release();}
});
export default router;