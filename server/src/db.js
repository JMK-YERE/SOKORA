import pg from 'pg';

const { Pool } = pg;
function tlsConfig(){
 if(!process.env.DATABASE_URL)return undefined;
 const host=new URL(process.env.DATABASE_URL).hostname;
 if(['localhost','127.0.0.1','::1','[::1]'].includes(host))return false;
 return {rejectUnauthorized:true,...(process.env.DATABASE_CA?{ca:process.env.DATABASE_CA.replace(/\\n/g,'\n')}:{})};
}

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not configured; database-backed endpoints will return 503.');
}

export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: tlsConfig(),
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
  : null;

export async function checkDatabase() {
  if (!pool) return false;
  const result = await pool.query('SELECT 1 AS connected');
  return result.rows[0]?.connected === 1;
}
