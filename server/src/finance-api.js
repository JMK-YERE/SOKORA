import express from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
const staff=new Set(['SCHOOL_ADMIN','HEADTEACHER']);
const id=v=>typeof v==='string'&&/^[1-9]\d{0,17}$/.test(v);
const validDate=v=>{if(typeof v!=='string'||!/^\\d{4}-\\d{2}-\\d{2}$/.test(v))return false;const d=new Date(v);return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;};
const amount=v=>typeof v==='string'&&/^(?:0|[1-9]\d{0,10})(?:\.\d{1,2})?$/.test(v)&&Number(v)>0;
router.use(authenticate);
router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!staff.has(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});next();});
router.post('/finance/invoices',async(req,res)=>{
 const {studentId,description,dueDate}=req.body||{},value=req.body?.amount;
 if(!id(studentId)||typeof description!=='string'||!description.trim()||description.trim().length>200||!amount(value)||!validDate(dueDate))return res.status(400).json({error:'INVALID_INPUT'});
 try{const q=await pool.query('INSERT INTO darasahub_invoices(school_id,student_id,description,amount,due_date) VALUES($1,$2,$3,$4,$5) RETURNING id,amount,due_date',[req.schoolAuth.schoolId,studentId,description.trim(),value,dueDate]);res.status(201).json({invoice:q.rows[0]});}catch(e){res.status(e.code==='23503'?404:503).json({error:e.code==='23503'?'STUDENT_NOT_FOUND':'DATABASE_UNAVAILABLE'});}
});
router.post('/finance/payments',async(req,res)=>{
 const {invoiceId,reference}=req.body||{},value=req.body?.amount;
 if(!id(invoiceId)||!amount(value)||typeof reference!=='string'||!reference.trim()||reference.trim().length>120)return res.status(400).json({error:'INVALID_INPUT'});
 let c;try{c=await pool.connect();await c.query('BEGIN');
 const invoice=await c.query('SELECT amount FROM darasahub_invoices WHERE school_id=$1 AND id=$2 FOR UPDATE',[req.schoolAuth.schoolId,invoiceId]);
 if(!invoice.rowCount){await c.query('ROLLBACK');return res.status(404).json({error:'INVOICE_NOT_FOUND'});}
 const balance=await c.query('SELECT $3::numeric-i.amount+COALESCE(sum(p.amount),0) AS excess FROM darasahub_invoices i LEFT JOIN darasahub_payments p ON p.school_id=i.school_id AND p.invoice_id=i.id WHERE i.school_id=$1 AND i.id=$2 GROUP BY i.amount',[req.schoolAuth.schoolId,invoiceId,value]);
 if(Number(balance.rows[0].excess)>0){await c.query('ROLLBACK');return res.status(409).json({error:'OVERPAYMENT'});}
 const q=await c.query('INSERT INTO darasahub_payments(school_id,invoice_id,amount,reference) VALUES($1,$2,$3,$4) RETURNING id,amount,received_at',[req.schoolAuth.schoolId,invoiceId,value,reference.trim()]);await c.query('COMMIT');res.status(201).json({payment:q.rows[0]});
 }catch(e){if(c)await c.query('ROLLBACK').catch(()=>{});res.status(e.code==='23505'?409:503).json({error:e.code==='23505'?'DUPLICATE_REFERENCE':'DATABASE_UNAVAILABLE'});}finally{c?.release();}
});
export default router;