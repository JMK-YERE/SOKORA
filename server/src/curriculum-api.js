import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
const admin=(req,res,next)=>['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role)?next():res.status(403).json({error:'FORBIDDEN'});
const id=v=>typeof v==='string'&&/^[1-9]\d{0,17}$/.test(v);
const year=v=>Number.isInteger(v)&&v>=2000&&v<=2200;
const subject=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=120;
router.post('/curriculum/subjects',authenticate,admin,async(req,res)=>{
 const {classId,academicYear,name,compulsory}=req.body||{};
 if(!id(classId)||!year(academicYear)||!subject(name)||typeof compulsory!=='boolean')return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
 const q=await pool.query(`INSERT INTO darasahub_curriculum_subjects(school_id,class_id,academic_year,subject,compulsory)
 SELECT school_id,id,$3,$4,$5 FROM darasahub_classes WHERE school_id=$1 AND id=$2 RETURNING id,subject,compulsory`,[req.schoolAuth.schoolId,classId,academicYear,name.trim(),compulsory]);
 if(!q.rowCount)return res.status(404).json({error:'CLASS_NOT_FOUND'});
 res.status(201).json({subject:q.rows[0]});
 }catch(e){if(e.code==='23505')return res.status(409).json({error:'SUBJECT_EXISTS'});res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
router.put('/curriculum/students/:studentId/subjects/:subjectId',authenticate,admin,async(req,res)=>{
 const {studentId,subjectId}=req.params;const {status,exemptionReason}=req.body||{};
 if(!id(studentId)||!id(subjectId)||!['ACTIVE','EXEMPT'].includes(status)||(status==='EXEMPT'&&(typeof exemptionReason!=='string'||!exemptionReason.trim()||exemptionReason.length>500))||(status==='ACTIVE'&&exemptionReason!=null))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
 const q=await pool.query(`INSERT INTO darasahub_student_subjects(school_id,student_id,curriculum_subject_id,status,exemption_reason)
 SELECT e.school_id,e.student_id,c.id,$4,$5 FROM darasahub_enrollments e JOIN darasahub_curriculum_subjects c ON c.school_id=e.school_id AND c.class_id=e.class_id AND c.academic_year=e.academic_year WHERE e.school_id=$1 AND e.student_id=$2 AND c.id=$3
 ON CONFLICT(school_id,student_id,curriculum_subject_id) DO UPDATE SET status=excluded.status,exemption_reason=excluded.exemption_reason RETURNING id,status`,[req.schoolAuth.schoolId,studentId,subjectId,status,status==='EXEMPT'?exemptionReason.trim():null]);
 if(!q.rowCount)return res.status(404).json({error:'ENROLLMENT_OR_SUBJECT_NOT_FOUND'});
 res.set('Cache-Control','no-store').json({registration:q.rows[0]});
 }catch(e){console.error('Subject registration failed',e.code);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;
