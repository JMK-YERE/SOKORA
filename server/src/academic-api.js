import express from 'express';
import { pool } from './db.js';
import { authenticate } from './darasahub.js';
const router=express.Router();
const staff=(req,res,next)=>['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role)?next():res.status(403).json({error:'FORBIDDEN'});
router.post('/classes',authenticate,staff,async(req,res)=>{
 const name=req.body?.name;
 if(typeof name!=='string'||!name.trim()||name.trim().length>100)return res.status(400).json({error:'INVALID_INPUT'});
 try{const q=await pool.query('INSERT INTO darasahub_classes(school_id,name) VALUES($1,$2) RETURNING id,name',[req.schoolAuth.schoolId,name.trim()]);res.status(201).json({class:q.rows[0]});}
 catch(e){res.status(e.code==='23505'?409:503).json({error:e.code==='23505'?'CLASS_EXISTS':'SERVICE_UNAVAILABLE'});}
});
router.post('/enrollments',authenticate,staff,async(req,res)=>{
 const {studentId,classId,academicYear}=req.body||{};
 if(![studentId,classId].every(v=>typeof v==='string'&&/^\d{1,18}$/.test(v))||!Number.isInteger(academicYear)||academicYear<2000||academicYear>2200)return res.status(400).json({error:'INVALID_INPUT'});
 try{const q=await pool.query('INSERT INTO darasahub_enrollments(school_id,student_id,class_id,academic_year) VALUES($1,$2,$3,$4) RETURNING id',[req.schoolAuth.schoolId,studentId,classId,academicYear]);res.status(201).json({enrollment:q.rows[0]});}
 catch(e){res.status(e.code==='23505'?409:e.code==='23503'?404:503).json({error:e.code==='23505'?'ALREADY_ENROLLED':e.code==='23503'?'NOT_FOUND':'SERVICE_UNAVAILABLE'});}
});
router.get('/student/results',authenticate,async(req,res)=>{
 if(req.schoolAuth.role!=='STUDENT'||!req.schoolAuth.studentId)return res.status(403).json({error:'FORBIDDEN'});
 const year=req.query.year;
 if(typeof year!=='string'||!/^\d{4}$/.test(year)||Number(year)<2000||Number(year)>2200)return res.status(400).json({error:'INVALID_YEAR'});
 try{
 const q=await pool.query(`SELECT r.subject,r.term,r.score,c.name AS class_name FROM darasahub_results r JOIN darasahub_classes c ON c.school_id=r.school_id AND c.id=r.class_id JOIN darasahub_student_accounts a ON a.school_id=r.school_id AND a.student_id=r.student_id JOIN darasahub_users u ON u.school_id=a.school_id AND u.id=a.user_id JOIN darasahub_schools h ON h.id=r.school_id WHERE r.school_id=$1 AND r.student_id=$2 AND a.user_id=$3 AND a.active AND u.active AND h.active AND r.academic_year=$4 AND r.published=true ORDER BY r.term,r.subject`,[req.schoolAuth.schoolId,req.schoolAuth.studentId,req.schoolAuth.sub,Number(year)]);
 res.set('Cache-Control','no-store').json({results:q.rows});
 }catch{res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;