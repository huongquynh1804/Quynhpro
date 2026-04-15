/**
 * Dev local: phục vụ file tĩnh + POST /api/telegram (giống Vercel).
 * Không dùng Live Server (5500) — nó không chạy api/telegram.js → 405.
 *
 * Chạy: npm run dev
 * Mở: http://127.0.0.1:3000/
 * Cấu hình: file .env (copy từ env.example) hoặc biến môi trường TELEGRAM_*
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    // Ghi đè khi chưa set hoặc chuỗi rỗng (Windows đôi khi có biến TELEGRAM_* rỗng → .env bị bỏ qua)
    if (key && (process.env[key] === undefined || process.env[key] === '')) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const telegramHandler = require('./api/telegram.js');

function patchRes(res) {
  if (res.status) return res;
  res.status = function status(code) {
    res.statusCode = code;
    return res;
  };
  res.json = function json(obj) {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(obj));
  };
  return res;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function safeResolve(rel) {
  const filePath = path.resolve(ROOT, rel);
  const relToRoot = path.relative(ROOT, filePath);
  if (relToRoot.startsWith('..') || path.isAbsolute(relToRoot)) return null;
  return filePath;
}

const server = http.createServer(async (req, res) => {
  patchRes(res);

  let pathname;
  try {
    pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  if (pathname === '/api/telegram') {
    try {
      await telegramHandler(req, res);
    } catch (e) {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: String(e && e.message ? e.message : e) }));
      }
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return;
  }

  let rel = pathname.replace(/^\/+/, '') || 'index.html';
  const filePath = safeResolve(rel);
  if (!filePath) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    const type = MIME[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', type);
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    stream.on('error', () => {
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    });
  });
});

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Dev: http://127.0.0.1:${PORT}/  (POST /api/telegram — tắt Live Server, dùng URL này)`);
});
