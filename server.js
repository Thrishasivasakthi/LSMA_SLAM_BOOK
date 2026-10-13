// LSMA Digital Slam Book - shared backend (zero dependencies, Node 18+)
// DB: ./db.json  |  Run: node server.js  |  Env: PORT, SLAM_ADMIN_KEY
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.SLAM_ADMIN_KEY || 'lsma2026';
const ROOT = __dirname;
const DB_FILE = path.join(ROOT, 'db.json');

// Private fields: never shown on public wall (organiser-only via ?key=ADMIN_KEY)
const PRIVATE_KEYS = new Set(['a2', 'a4', 'a24']); // email, phone, home address

function loadDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const db = JSON.parse(raw);
    if (!Array.isArray(db.entries)) db.entries = [];
    if (!Array.isArray(db.votes)) db.votes = [];
    return db;
  } catch {
    return { entries: [], votes: [] };
  }
}
function saveDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}
function publicEntry(e) {
  const answers = {};
  for (const [k, v] of Object.entries(e.answers || {})) {
    if (!PRIVATE_KEYS.has(k)) answers[k] = v;
  }
  return { id: e.id, createdAt: e.createdAt, answers };
}
function send(res, code, body, type = 'application/json') {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': type + '; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(data);
}
function readBody(req, limit = 200_000) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const chunks = [];
    req.on('data', (c) => {
      n += c.length;
      if (n > limit) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain', '.md': 'text/markdown' };

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;

    if (req.method === 'OPTIONS') return send(res, 204, '');

    // ---- API ----
    if (p === '/api/health') return send(res, 200, { ok: true, time: new Date().toISOString() });

    if (p === '/api/entries' && req.method === 'GET') {
      const db = loadDb();
      const key = url.searchParams.get('key');
      const list = key === ADMIN_KEY ? db.entries : db.entries.map(publicEntry);
      return send(res, 200, { entries: list.slice().reverse(), count: db.entries.length, mode: key === ADMIN_KEY ? 'organiser' : 'public' });
    }

    if (p === '/api/entries' && req.method === 'POST') {
      const raw = await readBody(req);
      let body;
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { error: 'Invalid JSON' }); }
      const answers = body.answers && typeof body.answers === 'object' ? body.answers : null;
      if (!answers) return send(res, 400, { error: 'Missing answers object' });
      const name = String(answers.a0 || '').trim();
      if (!name) return send(res, 400, { error: 'Name (a0) is required' });
      // sanitize: keep only a0..a25 strings, max 5000 chars each
      const clean = {};
      for (let k = 0; k <= 25; k++) {
        const v = answers['a' + k];
        if (typeof v === 'string' && v.trim()) clean['a' + k] = v.trim().slice(0, 5000);
      }
      const db = loadDb();
      const entry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), answers: clean };
      db.entries.push(entry);
      saveDb(db);
      return send(res, 201, { ok: true, entry: publicEntry(entry), count: db.entries.length });
    }

    if (p === '/api/export' && req.method === 'GET') {
      const db = loadDb();
      const key = url.searchParams.get('key');
      const full = key === ADMIN_KEY;
      const labels = ['Full name / nickname','City/next company','Email','Instagram/LinkedIn','Phone','Birthday','One word','First impression','Funniest memory','Unforgettable moment','First friend','Rich & disappear','Snacks','Will miss','Won\'t miss','5yr goal','Advice','Message gang','2030','Secret talent','Movie title','3 emojis','Stay in touch','Reunion','Home address','Final line'];
      const lines = db.entries.map((e, n) => {
        const head = `SLAM BOOK ENTRY ${n + 1} (${e.createdAt})`;
        const bodyLines = labels.map((lb, k) => {
          const v = (e.answers || {})['a' + k];
          if (!v) return null;
          if (!full && PRIVATE_KEYS.has('a' + k)) return null;
          return `${lb}:\n${v}`;
        }).filter(Boolean).join('\n\n');
        return `${head}\n${bodyLines}`;
      }).join('\n\n========================\n\n');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      return res.end(lines || 'No entries yet.');
    }

    if (p === '/api/votes' && req.method === 'GET') return send(res, 200, { votes: loadDb().votes });
    if (p === '/api/votes' && req.method === 'POST') {
      const raw = await readBody(req);
      let body;
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { error: 'Invalid JSON' }); }
      const award = String(body.award || '').slice(0, 200);
      const nominee = String(body.nominee || '').trim().slice(0, 200);
      if (!nominee) return send(res, 400, { error: 'nominee required' });
      const db = loadDb();
      db.votes.push({ award, nominee, at: new Date().toISOString() });
      saveDb(db);
      return send(res, 201, { ok: true, count: db.votes.length });
    }

    // ---- Static ----
    let file = p === '/' ? '/index.html' : decodeURIComponent(p).split('?')[0];
    if (file.includes('..')) return send(res, 400, 'bad path', 'text/plain');
    let abs = path.join(ROOT, file);
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) abs = path.join(abs, 'index.html');
    if (!fs.existsSync(abs)) abs = path.join(ROOT, 'index.html');
    const ext = path.extname(abs).toLowerCase();
    const data = fs.readFileSync(abs);
    res.writeHead(200, { 'Content-Type': (MIME[ext] || 'application/octet-stream') + '; charset=utf-8' });
    return res.end(data);
  } catch (e) {
    return send(res, 500, { error: 'server error' });
  }
});

server.listen(PORT, () => {
  console.log(`LSMA Slam Book live at http://localhost:${PORT}`);
  console.log(`Organiser key: ${ADMIN_KEY} (set SLAM_ADMIN_KEY env to change)`);
  console.log(`DB file: ${DB_FILE}`);
});
