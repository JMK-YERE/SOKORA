const $=s=>document.querySelector(s);
const labels={SCHOOL_ADMIN:'Utawala wa shule',HEADTEACHER:'Mkuu wa shule',TEACHER:'Mwalimu',STUDENT:'Mwanafunzi',PARENT:'Mzazi'};
const menus={SCHOOL_ADMIN:[['home','Dashibodi'],['students','Wanafunzi'],['register','Sajili mwanafunzi'],['classes','Madarasa'],['enroll','Uandikishaji'],['pin','Weka PIN'],['publish','Chapisha matokeo'],['mkeka','Mkeka wa darasa'],['report','Ripoti ya mwanafunzi']],HEADTEACHER:[['home','Dashibodi'],['students','Wanafunzi'],['register','Sajili mwanafunzi'],['classes','Madarasa'],['enroll','Uandikishaji'],['pin','Weka PIN'],['publish','Chapisha matokeo']],TEACHER:[['home','Dashibodi'],['assignments','Masomo yangu'],['marks','Ingiza alama'],['takeAttendance','Weka mahudhurio']],STUDENT:[['home','Dashibodi'],['profile','Taarifa zangu'],['results','Matokeo yangu'],['attendance','Mahudhurio yangu']],PARENT:[['home','Dashibodi'],['children','Watoto wangu']]};
for(const r of ['SCHOOL_ADMIN','HEADTEACHER'])menus[r].push(...[['fees','Ada'],['payment','Rekodi malipo'],['rooms','Vyumba vya bweni'],['boarding','Panga bweni'],['sms','Ujumbe SMS']]);
menus.HEADTEACHER.push(['mkeka','Mkeka wa darasa'],['report','Ripoti ya mwanafunzi']);
menus.PARENT.push(['parentResults','Matokeo ya mtoto'],['parentOverview','Ada na mahudhurio']);
for(const r of ['SCHOOL_ADMIN','HEADTEACHER','PARENT'])menus[r].push(['reportPdf','PDF report card']);
let role=null;
function msg(s){$('#message').textContent=s||'';}
async function api(path,method='GET',body){
 const r=await fetch('/api'+path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 if(r.status===401){showLogin();throw Error('Tafadhali ingia tena.');}
 if(!r.ok){let e={};try{e=await r.json();}catch{}throw Error(e.error||'Ombi halikukamilika ('+r.status+')');}
 return r.json();
}
function showLogin(){role=null;$('#login').hidden=false;$('#workspace').hidden=true;$('#logout').hidden=true;history.replaceState({},'', '/login');}
function field(name,label,type='text'){const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.name=name;i.type=type;i.required=true;l.append(i);return l;}
function form(fields,action){const f=document.createElement('form');for(const x of fields)f.append(field(...x));const b=document.createElement('button');b.className='primary';b.textContent='Hifadhi';f.append(b);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await action(Object.fromEntries(new FormData(f)));f.reset();msg('Imehifadhiwa.');}catch(e){msg(e.message);}finally{b.disabled=false;}};return f;}
function table(rows,cols){if(!rows.length)return document.createTextNode('Hakuna taarifa.');const t=document.createElement('table'),head=t.createTHead().insertRow();for(const [,label] of cols){const th=document.createElement('th');th.textContent=label;head.append(th);}const b=t.createTBody();for(const row of rows){const tr=b.insertRow();for(const [k] of cols)tr.insertCell().textContent=row[k]??'—';}return t;}
async function page(key){
 const p=$('#panel');p.replaceChildren();msg('');
 const item=(menus[role]||[]).find(x=>x[0]===key);if(!item)return;
 $('#pageTitle').textContent=item[1];$('#pageIntro').textContent='';
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.key===key));
 try{
 if(key==='children'){const d=await api('/parent/children');p.append(table(d.children,[['admission_no','Namba'],['full_name','Jina']]));}
 if(key==='mkeka')p.append(form([['classId','Class ID'],['year','Mwaka','number'],['term','Muhula']],async d=>{const x=await api('/reports/mkeka?'+new URLSearchParams(d));const old=p.querySelector('table');old?.remove();p.append(table(x.students,[['admissionNo','Namba'],['name','Jina'],['total','Jumla'],['average','Wastani']]));}));
 if(key==='report')p.append(form([['id','Student ID'],['year','Mwaka','number']],async d=>{const x=await api('/reports/student/'+encodeURIComponent(d.id)+'?year='+encodeURIComponent(d.year));const old=p.querySelector('table');old?.remove();p.append(table(x.results,[['class_name','Darasa'],['term','Muhula'],['subject','Somo'],['score','Alama']]));}));
 if(key==='fees')p.append(form([['studentId','Student ID'],['description','Maelezo'],['amount','Kiasi TSh'],['dueDate','Mwisho wa malipo','date']],d=>api('/finance/invoices','POST',d)));
 if(key==='payment')p.append(form([['invoiceId','Invoice ID'],['amount','Kiasi TSh'],['reference','Namba ya kumbukumbu']],d=>api('/finance/payments','POST',d)));
 if(key==='rooms'){const d=await api('/boarding/rooms?year='+new Date().getFullYear());p.append(table(d.rooms,[['name','Chumba'],['capacity','Nafasi'],['occupied','Waliopewa']]));p.append(form([['name','Jina la chumba'],['capacity','Nafasi','number']],d=>api('/boarding/rooms','POST',{...d,capacity:Number(d.capacity)})));}
 if(key==='boarding')p.append(form([['studentId','Student ID'],['roomId','Room ID'],['academicYear','Mwaka','number']],d=>api('/boarding/assignments','POST',{...d,academicYear:Number(d.academicYear)})));
 if(key==='sms')p.append(form([['recipient','Simu (+255...)'],['message','Ujumbe']],d=>api('/sms/queue','POST',d)));
 if(key==='parentResults')p.append(form([['id','Student ID'],['year','Mwaka','number'],['term','Muhula']],async d=>{const x=await api('/parent/children/'+encodeURIComponent(d.id)+'/results?'+new URLSearchParams({year:d.year,term:d.term}));p.querySelector('table')?.remove();p.append(table(x.results,[['subject','Somo'],['score','Alama']]));}));
 if(key==='parentOverview')p.append(form([['id','Student ID']],async d=>{const x=await api('/parent/children/'+encodeURIComponent(d.id)+'/overview');p.querySelectorAll('table').forEach(t=>t.remove());p.append(table(x.fees,[['description','Ada'],['amount','Kiasi'],['balance','Salio'],['due_date','Mwisho']]));p.append(table(x.attendance,[['attendance_date','Tarehe'],['status','Mahudhurio']]));}));
 if(key==='reportPdf')p.append(form([['id','Student ID'],['year','Mwaka','number'],['term','Muhula']],async d=>{const u='/api/reports/student/'+encodeURIComponent(d.id)+'/pdf?'+new URLSearchParams({year:d.year,term:d.term});const r=await fetch(u,{credentials:'same-origin'});if(!r.ok)throw Error('PDF haijapatikana.');const blob=await r.blob();if(blob.type!=='application/pdf')throw Error('Majibu si PDF.');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='report-'+d.id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));
 if(key==='home'){p.textContent='Chagua huduma kwenye menyu. Taarifa zinapatikana kulingana na ruhusa ya akaunti yako.';return;}
 if(key==='students'){const d=await api('/students');p.append(table(d.students,[['admission_no','Namba'],['full_name','Jina']]));}
 if(key==='register')p.append(form([['admissionNo','Namba ya usajili'],['fullName','Jina kamili']],d=>api('/students','POST',d)));
 if(key==='classes')p.append(form([['name','Jina la darasa']],d=>api('/classes','POST',d)));
 if(key==='enroll')p.append(form([['studentId','Student ID'],['classId','Class ID'],['academicYear','Mwaka','number']],d=>api('/enrollments','POST',{...d,academicYear:Number(d.academicYear)})));
 if(key==='pin')p.append(form([['studentId','Student ID'],['pin','PIN (tarakimu 6–8)','password']],d=>api('/students/'+encodeURIComponent(d.studentId)+'/pin','PUT',{pin:d.pin})));
 if(key==='publish'){const fields=[['classId','Class ID'],['year','Mwaka','number'],['term','Muhula']];p.append(form(fields,async d=>{const x=await api('/results/readiness?'+new URLSearchParams(d));msg('Utayari: '+(x.ready?'Tayari':'Bado')+' • Alama zinazokosekana: '+x.counts.MISSING);}),form(fields,d=>api('/results/publish','POST',{classId:d.classId,academicYear:Number(d.year),term:d.term})));}
 if(key==='takeAttendance'){p.append(form([['enrollmentId','Enrollment ID'],['date','Tarehe','date'],['status','Hali (PRESENT/ABSENT/LATE/EXCUSED)']],d=>api('/attendance/'+encodeURIComponent(d.enrollmentId),'PUT',{date:d.date,status:d.status})));}
 if(key==='assignments'){const d=await api('/teacher/assignments');p.append(table(d.assignments,[['class_name','Darasa'],['subject','Somo'],['academic_year','Mwaka']]));}
 if(key==='marks')p.append(form([['studentId','Student ID'],['classId','Class ID'],['subject','Somo'],['term','Muhula'],['academicYear','Mwaka','number'],['score','Alama','number']],d=>api('/teacher/results','PUT',{...d,academicYear:Number(d.academicYear),score:Number(d.score)})));
 if(key==='profile'){const d=await api('/student/me');p.append(table([d.student],[['admission_no','Namba'],['full_name','Jina']]));}
 if(key==='results'){p.append(form([['year','Mwaka','number']],async d=>{const x=await api('/student/results?year='+encodeURIComponent(d.year));p.querySelector('table')?.remove();p.append(table(x.results,[['subject','Somo'],['term','Muhula'],['score','Alama']]));}));}
 if(key==='attendance'){const d=await api('/student/attendance');p.append(table(d.attendance,[['attendance_date','Tarehe'],['status','Hali']]));}
 }catch(e){p.textContent=e.message;}
}
function showWorkspace(r){role=r;if(!menus[r]){showLogin();msg('Huduma ya akaunti hii haijawezeshwa.');return;}$('#login').hidden=true;$('#workspace').hidden=false;$('#logout').hidden=false;$('#role').textContent=labels[r];const nav=$('#nav');nav.replaceChildren();for(const [k,l] of menus[r]){const b=document.createElement('button');b.dataset.key=k;b.textContent=l;b.onclick=()=>page(k);nav.append(b);}history.replaceState({},'', '/dashboard');page('home');}
$('#loginForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;msg('');const d=Object.fromEntries(new FormData(e.target));const student=!d.identity.includes('@');try{await api(student?'/student/login':'/login','POST',student?{schoolCode:d.schoolCode,admissionNo:d.identity,pin:d.credential}:{schoolCode:d.schoolCode,email:d.identity,password:d.credential});const session=await api('/session');showWorkspace(session.role);e.target.reset();}catch(e){msg(e.message);}finally{b.disabled=false;}};
$('#logout').onclick=async()=>{try{await api('/logout','POST',{});}catch{}showLogin();};
try{const session=await api('/session');showWorkspace(session.role);}catch{showLogin();}
