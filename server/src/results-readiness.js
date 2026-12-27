import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
import {curriculumReadiness} from './curriculum-readiness.js';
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
 const result=await curriculumReadiness(pool,{schoolId:req.schoolAuth.schoolId,classId,year:Number(year),term:term.trim()});
 res.set('Cache-Control','no-store').json({class:scope.rows[0],academicYear:Number(year),term:term.trim(),basis:'EXPLICIT_SUBJECT_REGISTRATION',...result});
 }catch(e){console.error('Readiness query failed',e.code);res.status(503).json({error:'SERVICE_UNAVAILABLE'});}
});
export default router;
