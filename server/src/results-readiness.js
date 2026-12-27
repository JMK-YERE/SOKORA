import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
const idOk=v=>typeof v==='string'&&/^[1-9]\d{0,17}$/.test(v);
router.get('/results/readiness',authenticate,async(req,res)=>{
 if(!['SCHOOL_ADMIN','HEADTEACHER'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 const {classId,year,term}=req.query;
 if(!idOk(classId)||!/^\d{4}$/.test(year||'')||Number(year)<2000||Number(year)>2200||typeof term!=='string'||!term.trim()||term.trim().length>30)return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
 const params=[req.schoolAuth.schoolId,classId,Number(year),term.trim()];
 const scope=await pool.query('SELECT id,name FROM darasahub_classes WHERE school_id=$1 AND id=$2',params.slice(0,2));
 if(!scope.rowCount)return res.status(404).json({error:'NOT_FOUND'});
 // Assignment subjects are a provisional expectation, not a formal curriculum.
 const q=await pool.query(`WITH subjects AS (
 SELECT DISTINCT subject FROM darasahub_teacher_assignments WHERE school_id=$1 AND class_id=$2 AND academic_year=$3
 ), roster AS (
 SELECT e.student_id,s.admission_no,s.full_name FROM darasahub_enrollments e JOIN darasahub_students s ON s.school_id=e.school_id AND s.id=e.student_id WHERE e.school_id=$1 AND e.class_id=$2 AND e.academic_year=$3
 ), expected AS (
 SELECT roster.*,subjects.subject FROM roster CROSS JOIN subjects
 )
 SELECT expected.student_id,expected.admission_no,expected.full_name,expected.subject,
 CASE WHEN r.id IS NULL THEN 'MISSING' WHEN r.published THEN 'PUBLISHED' ELSE 'DRAFT' END AS status
 FROM expected LEFT JOIN darasahub_results r ON r.school_id=$1 AND r.class_id=$2 AND r.academic_year=$3 AND r.term=$4 AND r.student_id=expected.student_id AND r.subject=expected.subject
 ORDER BY expected.admission_no,expected.subject`,params);
 const counts=await pool.query(`SELECT (SELECT count(*) FROM darasahub_enrollments WHERE school_id=$1 AND class_id=$2 AND academic_year=$3)::int AS students,(SELECT count(DISTINCT subject) FROM darasahub_teacher_assignments WHERE school_id=$1 AND class_id=$2 AND academic_year=$3)::int AS subjects`,params.slice(0,3));
 const {students,subjects}=counts.rows[0];const missing=q.rows.filter(r=>r.status==='MISSING').length;
 res.set('Cache-Control','no-store').json({class:scope.rows[0],academicYear:Number(year),term:term.trim(),basis:'TEACHER_ASSIGNMENTS_PROVISIONAL',students,subjects,expected:students*subjects,missing,ready:students>0&&subjects>0&&missing===0,entries:q.rows});
 }catch(e){console.error('Readiness query failed',e.code);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;
