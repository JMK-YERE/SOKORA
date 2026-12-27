import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
const admin=(req,res,next)=>['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role)?next():res.status(403).json({error:'FORBIDDEN'});
const ident=v=>typeof v==='string'&&/^\d{1,18}$/.test(v);
const year=v=>Number.isInteger(v)&&v>=2000&&v<=2200;
const label=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n;
router.post('/teacher-assignments',authenticate,admin,async(req,res)=>{
 const {teacherId,classId,subject,academicYear}=req.body||{};
 if(!ident(teacherId)||!ident(classId)||!label(subject,120)||!year(academicYear))return res.status(400).json({error:'INVALID_INPUT'});
 try{
 const q=await pool.query(`INSERT INTO darasahub_teacher_assignments(school_id,teacher_id,class_id,subject,academic_year)
 SELECT $1,u.id,c.id,$4,$5 FROM darasahub_users u JOIN darasahub_classes c ON c.school_id=u.school_id WHERE u.school_id=$1 AND u.id=$2 AND c.id=$3 AND u.role='TEACHER' AND u.active RETURNING id`,[req.schoolAuth.schoolId,teacherId,classId,subject.trim(),academicYear]);
 if(!q.rowCount)return res.status(404).json({error:'NOT_FOUND'});
 res.status(201).json({assignment:q.rows[0]});
 }catch(e){res.status(e.code==='23505'?409:503).json({error:e.code==='23505'?'ALREADY_ASSIGNED':'SERVICE_UNAVAILABLE'});}
});
router.get('/teacher/assignments',authenticate,async(req,res)=>{
 if(req.schoolAuth.role!=='TEACHER')return res.status(403).json({error:'FORBIDDEN'});
 try{const q=await pool.query(`SELECT a.id,a.class_id,a.subject,a.academic_year,c.name AS class_name FROM darasahub_teacher_assignments a JOIN darasahub_classes c ON c.school_id=a.school_id AND c.id=a.class_id JOIN darasahub_users u ON u.school_id=a.school_id AND u.id=a.teacher_id WHERE a.school_id=$1 AND a.teacher_id=$2 AND u.active ORDER BY a.academic_year DESC,c.name,a.subject`,[req.schoolAuth.schoolId,req.schoolAuth.sub]);res.set('Cache-Control','no-store').json({assignments:q.rows});}catch{res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
router.put('/teacher/results',authenticate,async(req,res)=>{
 if(req.schoolAuth.role!=='TEACHER')return res.status(403).json({error:'FORBIDDEN'});
 const {studentId,classId,subject,term,academicYear,score}=req.body||{};
 if(!ident(studentId)||!ident(classId)||!label(subject,120)||!label(term,30)||!year(academicYear)||typeof score!=='number'||!Number.isFinite(score)||score<0||score>100)return res.status(400).json({error:'INVALID_INPUT'});
 try{
 const q=await pool.query(`INSERT INTO darasahub_results(school_id,student_id,class_id,academic_year,term,subject,score)
 SELECT a.school_id,e.student_id,a.class_id,a.academic_year,$5,a.subject,$6
 FROM darasahub_teacher_assignments a JOIN darasahub_enrollments e ON e.school_id=a.school_id AND e.class_id=a.class_id AND e.academic_year=a.academic_year
 JOIN darasahub_users u ON u.school_id=a.school_id AND u.id=a.teacher_id
 WHERE a.school_id=$1 AND a.teacher_id=$2 AND a.class_id=$3 AND a.subject=$4 AND e.student_id=$7 AND u.active
 ON CONFLICT(school_id,student_id,class_id,academic_year,term,subject) DO UPDATE SET score=EXCLUDED.score WHERE NOT darasahub_results.published
 RETURNING id`,[req.schoolAuth.schoolId,req.schoolAuth.sub,classId,subject.trim(),term.trim(),score,studentId]);
 if(!q.rowCount)return res.status(409).json({error:'NOT_ASSIGNED_ENROLLED_OR_ALREADY_PUBLISHED'});
 res.status(200).json({result:q.rows[0]});
 }catch{res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;