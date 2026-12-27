import {pool} from './db.js';
/** Caller supplies school, class, year and term; returns registered expected results. */
export async function curriculumReadiness(client,{schoolId,classId,year,term}){
 const params=[schoolId,classId,year,term];
 const roster=await client.query('SELECT count(*)::int AS students FROM darasahub_enrollments WHERE school_id=$1 AND class_id=$2 AND academic_year=$3',params.slice(0,3));
 const curriculum=await client.query('SELECT count(*)::int AS subjects FROM darasahub_curriculum_subjects WHERE school_id=$1 AND class_id=$2 AND academic_year=$3',params.slice(0,3));
 const q=await client.query(`SELECT e.student_id,s.admission_no,s.full_name,c.id AS subject_id,c.subject,c.compulsory,ss.status AS registration_status,
 CASE WHEN ss.id IS NULL THEN 'UNREGISTERED' WHEN ss.status='EXEMPT' THEN 'EXEMPT' WHEN r.id IS NULL THEN 'MISSING' WHEN r.published THEN 'PUBLISHED' ELSE 'DRAFT' END AS result_status
 FROM darasahub_enrollments e
 JOIN darasahub_students s ON s.school_id=e.school_id AND s.id=e.student_id
 JOIN darasahub_curriculum_subjects c ON c.school_id=e.school_id AND c.class_id=e.class_id AND c.academic_year=e.academic_year
 LEFT JOIN darasahub_student_subjects ss ON ss.school_id=e.school_id AND ss.student_id=e.student_id AND ss.curriculum_subject_id=c.id
 LEFT JOIN darasahub_results r ON r.school_id=e.school_id AND r.class_id=e.class_id AND r.academic_year=e.academic_year AND r.term=$4 AND r.student_id=e.student_id AND r.subject=c.subject
 WHERE e.school_id=$1 AND e.class_id=$2 AND e.academic_year=$3 ORDER BY s.admission_no,c.subject`,params);
 const counts={UNREGISTERED:0,EXEMPT:0,MISSING:0,DRAFT:0,PUBLISHED:0};
 for(const row of q.rows)counts[row.result_status]++;
 return {students:roster.rows[0].students,subjects:curriculum.rows[0].subjects,expected:counts.MISSING+counts.DRAFT+counts.PUBLISHED,counts,ready:roster.rows[0].students>0&&curriculum.rows[0].subjects>0&&counts.UNREGISTERED===0&&counts.MISSING===0,entries:q.rows};
}
