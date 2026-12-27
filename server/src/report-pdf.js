import express from 'express';
import PDFDocument from 'pdfkit';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=express.Router();
router.use(authenticate);
router.get('/reports/student/:id/pdf',async(req,res)=>{
 res.set('Cache-Control','no-store');
 if(!['SCHOOL_ADMIN','HEADTEACHER','PARENT'].includes(req.schoolAuth.role))return res.status(403).json({error:'FORBIDDEN'});
 const {id}=req.params,{year,term}=req.query;
 if(!/^[1-9]\d{0,17}$/.test(id)||!/^(20|21)\d{2}$/.test(year||'')||typeof term!=='string'||!term.trim()||term.length>30)return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.status(503).json({error:'DATABASE_UNAVAILABLE'});
 try{
 const q=await pool.query(`SELECT s.full_name,s.admission_no,c.name class_name,r.subject,r.score FROM darasahub_results r JOIN darasahub_students s ON s.school_id=r.school_id AND s.id=r.student_id JOIN darasahub_classes c ON c.school_id=r.school_id AND c.id=r.class_id WHERE r.school_id=$1 AND r.student_id=$2 AND r.academic_year=$3 AND r.term=$4 AND r.published AND ($5::boolean OR EXISTS(SELECT 1 FROM darasahub_parent_links l WHERE l.school_id=r.school_id AND l.student_id=r.student_id AND l.parent_id=$6)) ORDER BY r.subject LIMIT 500`,[req.schoolAuth.schoolId,id,Number(year),term.trim(),req.schoolAuth.role!=='PARENT',req.schoolAuth.sub]);
 if(!q.rowCount)return res.status(404).json({error:'NO_PUBLISHED_RESULTS'});
 const doc=new PDFDocument({size:'A4',margin:48,info:{Title:'DarasaHub - Ripoti ya mwanafunzi'}});
 res.type('application/pdf');res.set('Content-Disposition','attachment; filename="report-'+id+'-'+year+'.pdf"');doc.pipe(res);
 const s=q.rows[0];doc.fontSize(22).text('DarasaHub',{align:'center'}).fontSize(15).text('RIPOTI YA MWANAFUNZI',{align:'center'}).moveDown();
 doc.fontSize(11).text('Jina: '+s.full_name).text('Namba: '+s.admission_no).text('Darasa: '+s.class_name).text('Mwaka: '+year+'   Muhula: '+term.trim()).moveDown();
 for(const r of q.rows){if(doc.y>730)doc.addPage();doc.text(r.subject+' — '+r.score,{continued:false});}
 doc.moveDown().fontSize(10).text('Matokeo yaliyochapishwa. Ripoti hii haijumuishi daraja, nafasi au maamuzi ya kitaifa.');doc.end();
 }catch(e){if(res.headersSent){res.destroy();return;}console.error('Report PDF',e.code);res.status(503).json({error:'DATABASE_UNAVAILABLE'});}
});
export default router;