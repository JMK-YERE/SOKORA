import postgres from 'postgres';

let sqlClient;
let sqlConnectionString;

function getDatabase(env) {
  const connectionString = env.HYPERDRIVE?.connectionString;
  if (!connectionString) throw new Error('HYPERDRIVE binding is missing');
  if (!sqlClient || sqlConnectionString !== connectionString) {
    sqlConnectionString = connectionString;
    sqlClient = postgres(connectionString, { max: 3, fetch_types: false });
  }
  return sqlClient;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/') && request.method !== 'GET') {
      return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
    }

    if (url.pathname === '/api/health') {
      let database = 'not_configured';
      if (env.HYPERDRIVE?.connectionString) {
        try {
          await getDatabase(env)`SELECT 1`;
          database = 'connected';
        } catch (error) {
          console.error('ElimuSmartSystem database health check failed:', error?.message || 'unknown error');
          database = 'unavailable';
        }
      }
      return json({
        ok: database === 'connected' || database === 'not_configured',
        service: 'elimusmart-system',
        mode: 'offline-first',
        operationalData: 'browser-local-storage',
        database,
      }, database === 'unavailable' ? 503 : 200);
    }

    if (url.pathname === '/api/info') {
      return json({
        name: 'ElimuSmartSystem',
        country: 'Tanzania',
        modules: ['students', 'results', 'fees', 'lesson-plans', 'timetable', 'loans', 'attendance', 'boarding', 'transport', 'parents'],
        storage: 'browser-local-storage',
        offlineFirst: true,
      });
    }

    if (url.pathname.startsWith('/api/')) return json({ error: 'NOT_FOUND' }, 404);
    return env.ASSETS.fetch(request);
  },
};
