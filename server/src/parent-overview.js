import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
router.use(authenticate);
router.get('/parent/children/:id/overview',async(req,res)=>{
 res.set('Cache-Control','no-store');
 const {id}=req.params,school=req.schoolAuth.schoolId,parent=req.schoolAuth.sub;
 if(req.schoolAuth.role!=='PARENT')return res.status(403).json({error:'FORBIDDEN'});
 if(!/^[1-9]\d{0,17}$/.test(id))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{
 const linked=await pool.query('SELECT 1 FROM darasahub_parent_links WHERE school_id=$1 AND parent_id=$2 AND student_id=$3',[school,parent,id]);
 if(!linked.rowCount)return res.status(404).json({error:'NOT_FOUND'});
 const fees=await pool.query(`SELECT i.id,i.description,i.amount,i.due_date,i.amount-COALESCE((SELECT sum(p.amount) FROM darasahub_payments p WHERE p.school_id=i.school_id AND p.invoice_id=i.id),0) AS balance FROM darasahub_invoices i WHERE i.school_id=$1 AND i.student_id=$2 ORDER BY i.due_date DESC LIMIT 100`,[school,id]);
 const attendance=await pool.query(`SELECT a.attendance_date,a.status FROM darasahub_attendance a JOIN darasahub_enrollments e ON e.school_id=a.school_id AND e.id=a.enrollment_id WHERE e.school_id=$1 AND e.student_id=$2 ORDER BY a.attendance_date DESC LIMIT 90`,[school,id]);
 res.json({fees:fees.rows,attendance:attendance.rows});
 }catch(e){console.error('Parent overview',e.code);res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
export default router;