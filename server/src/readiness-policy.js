export function summarizeReadiness(rows,students,subjects){
 const counts={UNREGISTERED:0,NOT_SELECTED:0,EXEMPT:0,MISSING:0,DRAFT:0,PUBLISHED:0,UNEXPECTED:0};
 for(const r of rows) counts[r.result_status]++;
 const expected=counts.MISSING+counts.DRAFT+counts.PUBLISHED;
 return {students,subjects,expected,counts,ready:students>0&&subjects>0&&expected>0&&counts.UNREGISTERED===0&&counts.MISSING===0&&counts.UNEXPECTED===0,entries:rows};
}
