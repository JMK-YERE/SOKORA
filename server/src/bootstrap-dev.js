import 'dotenv/config';
import {randomBytes} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {pool} from './db.js';
const [code,name,email]=process.argv.slice(2);
if(process.env.DARASAHUB_ENV!=='development'||!pool||!code||!/^[A-Z0-9-]{3,40}$/.test(code)||!name?.trim()||!email||!/^[^@\s]+@[^@\s]+$/.test(email)){
 console.error('Development only: DARASAHUB_ENV=development node src/bootstrap-dev.js SCHOOL-CODE "School name" admin@example.test');process.exit(1);
}
const password=randomBytes(24).toString('base64url');
const client=await pool.connect();
try{
 const hash=await bcrypt.hash(password,12);await client.query('BEGIN');
 const school=await client.query('INSERT INTO darasahub_schools(code,name) VALUES($1,$2) RETURNING id',[code,name.trim()]);
 await client.query("INSERT INTO darasahub_users(school_id,email,password_hash,role) VALUES($1,$2,$3,'SCHOOL_ADMIN')",[school.rows[0].id,email.toLowerCase(),hash]);
 await client.query('COMMIT');console.log('One-time development administrator password:',password);console.log('Change credentials before any pilot.');
}catch(e){await client.query('ROLLBACK').catch(()=>{});console.error('Bootstrap failed:',e.code||'ERROR');process.exitCode=1;}finally{client.release();await pool.end();}
