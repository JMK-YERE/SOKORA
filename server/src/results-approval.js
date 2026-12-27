import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
import {curriculumReadiness} from './curriculum-readiness.js';
const router=express.Router();
const admin=(req,res,next)=>['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role)?next():res.status(403).json({error:'FORBIDDEN'});
router.post('/results/publish',authenticate,admin,async(req,res)=>{
 const {classId,academicYear,term}=req.body||{};
 if(typeof classId!=='string'||!/^\d{1,18}$/.test(classId)||!Number.isInteger(academicYear)||academicYear<2000||academicYear>2200||typeof term!=='string'||!term.trim()||term.trim().length>30)return res.status(400).json({error:'INVALID_INPUT'});
 let c;
 try{
 c=await pool.connect();await c.query('BEGIN');
 await c.query('LOCK TABLE darasahub_results, darasahub_enrollments, darasahub_curriculum_subjects, darasahub_student_subjects IN SHARE MODE');
 const status=await curriculumReadiness(c,{schoolId:req.schoolAuth.schoolId,classId,year:academicYear,term:term.trim()});
 if(!status.ready){await c.query('ROLLBACK');return res.status(409).set('Cache-Control','no-store').json({error:'RESULTS_NOT_READY',counts:status.counts,students:status.students,subjects:status.subjects,expected:status.expected});}
 const q=await c.query(`UPDATE darasahub_results SET published=true,published_at=now(),approved_by=$1 WHERE school_id=$2 AND class_id=$3 AND academic_year=$4 AND term=$5 AND NOT published RETURNING id`,[req.schoolAuth.sub,req.schoolAuth.schoolId,classId,academicYear,term.trim()]);
 for(const row of q.rows)await c.query("INSERT INTO darasahub_result_audit(school_id,actor_id,result_id,event) VALUES($1,$2,$3,'PUBLISHED')",[req.schoolAuth.schoolId,req.schoolAuth.sub,row.id]);
 await c.query('COMMIT');res.set('Cache-Control','no-store').json({publishedCount:q.rowCount});
 }catch{if(c)await c.query('ROLLBACK').catch(()=>{});res.status(503).json({error:'SERVICE_UNAVAILABLE'});}finally{c?.release();}
});
export default router;