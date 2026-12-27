import {Router} from 'express';
import {pool} from './db.js';
import {authenticate} from './darasahub.js';
const router=Router();
const staff=['SCHOOL_ADMIN','HEADTEACHER','TEACHER'];
const id=v=>typeof v==='string'&&/^[1-9][0-9]{0,17}$/.test(v);
export function validDate(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v&&v<=new Date().toISOString().slice(0,10);
}
router.use(authenticate);
router.get('/attendance/roster',async(req,res)=>{
 if(!staff.includes(req.schoolAuth.role))return res.sendStatus(403);
 const {classId,year,date}=req.query;
 if(!id(classId)||!/^20\d{2}$/.test(year||'')||!validDate(date))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.sendStatus(503);
 try{
 const q=await pool.query(`SELECT e.id AS enrollment_id,s.admission_no,s.full_name,a.status
 FROM darasahub_enrollments e JOIN darasahub_students s ON s.school_id=e.school_id AND s.id=e.student_id
 LEFT JOIN darasahub_attendance a ON a.school_id=e.school_id AND a.enrollment_id=e.id AND a.attendance_date=$4
 WHERE e.school_id=$1 AND e.class_id=$2 AND e.academic_year=$3
 AND ($5<>'TEACHER' OR EXISTS(SELECT 1 FROM darasahub_teacher_assignments t WHERE t.school_id=e.school_id AND t.class_id=e.class_id AND t.academic_year=e.academic_year AND t.teacher_id=$6))
 ORDER BY s.full_name LIMIT 200`,[req.schoolAuth.schoolId,classId,Number(year),date,req.schoolAuth.role,req.schoolAuth.sub]);
 res.set('Cache-Control','no-store').json({roster:q.rows});
 }catch{return res.sendStatus(503);}
});
router.put('/attendance/:enrollmentId',async(req,res)=>{
 if(!staff.includes(req.schoolAuth.role))return res.sendStatus(403);
 const {enrollmentId}=req.params;const {date,status,note}=req.body||{};
 if(!id(enrollmentId)||!validDate(date)||!['PRESENT','ABSENT','LATE','EXCUSED'].includes(status)||(note!=null&&(typeof note!=='string'||note.length>300)))return res.status(400).json({error:'INVALID_INPUT'});
 if(!pool)return res.sendStatus(503);
 try{
 const q=await pool.query(`INSERT INTO darasahub_attendance(school_id,enrollment_id,attendance_date,status,note,recorded_by)
 SELECT e.school_id,e.id,$3,$4,$5,$6 FROM darasahub_enrollments e
 WHERE e.school_id=$1 AND e.id=$2 AND ($7<>'TEACHER' OR EXISTS(SELECT 1 FROM darasahub_teacher_assignments t WHERE t.school_id=e.school_id AND t.class_id=e.class_id AND t.academic_year=e.academic_year AND t.teacher_id=$6))
 ON CONFLICT(school_id,enrollment_id,attendance_date) DO UPDATE SET status=EXCLUDED.status,note=EXCLUDED.note,recorded_by=EXCLUDED.recorded_by,updated_at=now()
 RETURNING id,status,updated_at`,[req.schoolAuth.schoolId,enrollmentId,date,status,note||null,req.schoolAuth.sub,req.schoolAuth.role]);
 if(!q.rowCount)return res.sendStatus(404);
 res.set('Cache-Control','no-store').json({attendance:q.rows[0]});
 }catch{return res.sendStatus(503);}
});
router.get('/student/attendance',async(req,res)=>{
 if(req.schoolAuth.role!=='STUDENT')return res.sendStatus(403);
 if(!pool)return res.sendStatus(503);
 try{
 const q=await pool.query(`SELECT a.attendance_date,a.status FROM darasahub_attendance a
 JOIN darasahub_enrollments e ON e.school_id=a.school_id AND e.id=a.enrollment_id
 JOIN darasahub_student_accounts sa ON sa.school_id=e.school_id AND sa.student_id=e.student_id
 WHERE sa.school_id=$1 AND sa.user_id=$2 AND sa.active ORDER BY a.attendance_date DESC LIMIT 90`,[req.schoolAuth.schoolId,req.schoolAuth.sub]);
 res.set('Cache-Control','no-store').json({attendance:q.rows});
 }catch{return res.sendStatus(503);}
});
export default router;
