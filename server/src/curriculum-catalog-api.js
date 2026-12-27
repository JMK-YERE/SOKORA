import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';

const router=express.Router();
const id=v=>typeof v==='string'&&/^[1-9]\d{0,17}$/.test(v);
router.get('/curriculum/catalog',authenticate,async(req,res)=>{
 if(!['SCHOOL_ADMIN','HEADTEACHER','TEACHER'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
  const q=await pool.query(`SELECT c.id,c.code,c.label,c.effective_from,c.effective_to,
   l.code AS level_code,l.label AS level_label
   FROM darasahub_school_curricula a
   JOIN darasahub_curriculum_versions c ON c.id=a.curriculum_id
   JOIN darasahub_education_levels l ON l.id=c.education_level_id
   WHERE a.school_id=$1 AND c.status='VERIFIED'
   ORDER BY c.effective_from DESC,c.code LIMIT 200`,[req.schoolAuth.schoolId]);
  res.set('Cache-Control','no-store').json({curricula:q.rows});
 }catch(e){console.error('Curriculum catalog error',e.code);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
router.get('/curriculum/catalog/:curriculumId/subjects',authenticate,async(req,res)=>{
 if(!['SCHOOL_ADMIN','HEADTEACHER','TEACHER'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 if(!id(req.params.curriculumId))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
 try{
  const q=await pool.query(`SELECT s.id,s.code,s.label,cs.requirement_type,cs.condition_text
   FROM darasahub_school_curricula a
   JOIN darasahub_curriculum_versions c ON c.id=a.curriculum_id AND c.status='VERIFIED'
   JOIN darasahub_curriculum_catalog_subjects cs ON cs.curriculum_id=c.id
   JOIN darasahub_subject_catalog s ON s.id=cs.subject_id
   WHERE a.school_id=$1 AND a.curriculum_id=$2 ORDER BY s.label LIMIT 500`,[req.schoolAuth.schoolId,req.params.curriculumId]);
  res.set('Cache-Control','no-store').json({subjects:q.rows});
 }catch(e){console.error('Curriculum subjects error',e.code);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;
