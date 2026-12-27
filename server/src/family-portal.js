import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
router.use(authenticate);
router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(req.schoolAuth.role!=='PARENT')return res.status(403).json({error:'FORBIDDEN'});next();});
router.get('/parent/children',async(req,res)=>{
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{
 const q=await pool.query(`SELECT s.id,s.admission_no,s.full_name FROM darasahub_parent_links l JOIN darasahub_students s ON s.school_id=l.school_id AND s.id=l.student_id WHERE l.school_id=$1 AND l.parent_id=$2 ORDER BY s.full_name LIMIT 100`,[req.schoolAuth.schoolId,req.schoolAuth.sub]);
 res.json({children:q.rows});
 }catch{res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
router.get('/parent/children/:id/results',async(req,res)=>{
 const id=req.params.id,year=Number(req.query.year),term=req.query.term;
 if(!/^\d+$/.test(id)||!Number.isInteger(year)||year<2000||year>2200||typeof term!=='string'||!term.trim()||term.length>30)return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{
 const q=await pool.query(`SELECT r.subject,r.score,r.academic_year,r.term FROM darasahub_results r JOIN darasahub_parent_links l ON l.school_id=r.school_id AND l.student_id=r.student_id WHERE l.school_id=$1 AND l.parent_id=$2 AND l.student_id=$3 AND r.academic_year=$4 AND r.term=$5 AND r.published ORDER BY r.subject`,[req.schoolAuth.schoolId,req.schoolAuth.sub,id,year,term]);
 res.json({results:q.rows});
 }catch{res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
export default router;