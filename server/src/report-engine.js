import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
const staff=new Set(['SCHOOL_ADMIN','HEADTEACHER','TEACHER']);
router.use(authenticate);
router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/reports/mkeka',async(req,res)=>{
 if(!staff.has(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 const {classId,year,term}=req.query;
 if(!/^[1-9]\d{0,17}$/.test(classId||'')||!/^(20|21)\d{2}$/.test(year||'')||typeof term!=='string'||!term.trim()||term.length>30)return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{
 const q=await pool.query(`SELECT s.id,s.admission_no,s.full_name,r.subject,r.score FROM darasahub_results r JOIN darasahub_students s ON s.school_id=r.school_id AND s.id=r.student_id WHERE r.school_id=$1 AND r.class_id=$2 AND r.academic_year=$3 AND r.term=$4 AND r.published AND ($5::boolean OR EXISTS(SELECT 1 FROM darasahub_teacher_assignments t WHERE t.school_id=r.school_id AND t.class_id=r.class_id AND t.academic_year=r.academic_year AND t.teacher_id=$6 AND t.subject=r.subject)) ORDER BY s.full_name,r.subject LIMIT 5000`,[req.schoolAuth.schoolId,classId,Number(year),term.trim(),req.schoolAuth.role!=='TEACHER',req.schoolAuth.sub]);
 const rows=new Map();for(const r of q.rows){if(!rows.has(r.id))rows.set(r.id,{admissionNo:r.admission_no,name:r.full_name,subjects:{},total:0,count:0});const x=rows.get(r.id);x.subjects[r.subject]=Number(r.score);x.total+=Number(r.score);x.count++;}
 const students=[...rows.values()].map(x=>({...x,average:Number((x.total/x.count).toFixed(2))})).sort((a,b)=>b.average-a.average||a.name.localeCompare(b.name));
 res.json({academicYear:Number(year),term:term.trim(),basis:req.schoolAuth.role==='TEACHER'?'ASSIGNED_SUBJECTS':'PUBLISHED_RESULTS',students});
 }catch(e){console.error('Report query failed',e.code);res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
router.get('/reports/student/:id',async(req,res)=>{
 if(!staff.has(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 const {id}=req.params,{year}=req.query;
 if(!/^[1-9]\d{0,17}$/.test(id)||!/^(20|21)\d{2}$/.test(year||''))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{const q=await pool.query(`SELECT r.subject,r.score,r.term,c.name class_name,s.full_name,s.admission_no FROM darasahub_results r JOIN darasahub_students s ON s.school_id=r.school_id AND s.id=r.student_id JOIN darasahub_classes c ON c.school_id=r.school_id AND c.id=r.class_id WHERE r.school_id=$1 AND r.student_id=$2 AND r.academic_year=$3 AND r.published AND ($4::boolean OR EXISTS(SELECT 1 FROM darasahub_teacher_assignments t WHERE t.school_id=r.school_id AND t.class_id=r.class_id AND t.academic_year=r.academic_year AND t.teacher_id=$5 AND t.subject=r.subject)) ORDER BY r.term,r.subject LIMIT 500`,[req.schoolAuth.schoolId,id,Number(year),req.schoolAuth.role!=='TEACHER',req.schoolAuth.sub]);res.json({academicYear:Number(year),results:q.rows});}catch{res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
export default router;