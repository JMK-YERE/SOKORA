import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import {readSession,clearSession} from './browser-session.js';

const router = express.Router();
const roles = ['SCHOOL_ADMIN','HEADTEACHER','TEACHER','STUDENT','PARENT'];
function secret() {
  const s = process.env.DARASAHUB_JWT_SECRET;
  if (!s || Buffer.byteLength(s) < 32) throw new Error('DARASAHUB_JWT_SECRET must contain at least 32 bytes');
  return s;
}
router.get('/health', async (_req,res) => {
  try { if (!pool) throw Error('Database missing'); await pool.query('SELECT 1'); res.json({ok:true,service:'darasahub'}); }
  catch { res.status(503).json({ok:false,service:'darasahub'}); }
});
router.post('/login', async (req,res) => {
  if (!pool) return res.status(503).json({error:'DATABASE_NOT_CONFIGURED'});
  const {schoolCode,email,password}=req.body || {};
  if (typeof schoolCode !== 'string' || typeof email !== 'string' || typeof password !== 'string' || password.length > 128) return res.status(400).json({error:'INVALID_INPUT'});
  try {
    const key=secret();
    const q=await pool.query(`SELECT u.id,u.school_id,u.role,u.password_hash,u.auth_version FROM darasahub_users u JOIN darasahub_schools s ON s.id=u.school_id WHERE s.code=$1 AND lower(u.email)=lower($2) AND u.active=true AND s.active=true`,[schoolCode.trim(),email.trim()]);
    const u=q.rows[0];
    if (!u || u.role==='STUDENT' || !(await bcrypt.compare(password,u.password_hash))) return res.status(401).json({error:'INVALID_CREDENTIALS'});
    const token=jwt.sign({sub:String(u.id),schoolId:String(u.school_id),role:u.role,authVersion:u.auth_version},key,{expiresIn:'8h',issuer:'darasahub',audience:'darasahub'});
    return res.json({token,tokenType:'Bearer'});
  } catch(e) { console.error(e.message); return res.status(500).json({error:'LOGIN_FAILED'}); }
});
export async function authenticate(req,res,next) {
  try {
    const token=(req.get('authorization')||'').replace(/^Bearer\s+/i,'')||readSession(req);
    const claims=jwt.verify(token,secret(),{issuer:'darasahub',audience:'darasahub',algorithms:['HS256']});
    if (!roles.includes(claims.role) || !claims.schoolId || !claims.sub || !Number.isInteger(claims.authVersion)) throw Error('Invalid claims');
    if (!pool) return res.status(503).json({error:'SERVICE_UNAVAILABLE'});
    const q=await pool.query('SELECT 1 FROM darasahub_users u JOIN darasahub_schools s ON s.id=u.school_id WHERE u.id=$1 AND u.school_id=$2 AND u.role=$3 AND u.auth_version=$4 AND u.active AND s.active',[claims.sub,claims.schoolId,claims.role,claims.authVersion]);
    if (!q.rowCount) return res.status(401).json({error:'UNAUTHORIZED'});
    req.schoolAuth=claims; next();
  } catch(e) { if(e.name==='JsonWebTokenError'||e.name==='TokenExpiredError'||e.message==='Invalid claims') return res.status(401).json({error:'UNAUTHORIZED'}); res.status(503).json({error:'SERVICE_UNAVAILABLE'}); }
}
router.get('/session',authenticate,(req,res)=>{res.set('Cache-Control','no-store').json({role:req.schoolAuth.role});});
router.post('/logout',authenticate,async(req,res)=>{try{await pool.query('UPDATE darasahub_users SET auth_version=auth_version+1 WHERE id=$1 AND school_id=$2 AND auth_version=$3',[req.schoolAuth.sub,req.schoolAuth.schoolId,req.schoolAuth.authVersion]);clearSession(res);res.set('Cache-Control','no-store').json({ok:true});}catch{res.status(503).json({error:'SERVICE_UNAVAILABLE'});}});
router.get('/students',authenticate,async(req,res)=>{
  if (!pool) return res.status(503).json({error:'DATABASE_NOT_CONFIGURED'});
  if (!['SCHOOL_ADMIN','HEADTEACHER','TEACHER'].includes(req.schoolAuth.role)) return res.status(403).json({error:'FORBIDDEN'});
  try {
    const q=await pool.query('SELECT id,admission_no,full_name FROM darasahub_students WHERE school_id=$1 ORDER BY id DESC LIMIT 100',[req.schoolAuth.schoolId]);
    res.json({students:q.rows});
  } catch { res.status(500).json({error:'QUERY_FAILED'}); }
});
export default router;
