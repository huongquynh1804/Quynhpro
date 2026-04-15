/**
 * Vercel Serverless: POST JSON { sender, message }
 * Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 */
require('dotenv').config();

const https = require('node:https');

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Vercel Node serverless thường không parse JSON sẵn — req.body có thể undefined.
 */
async function readJsonBody(req) {
  if (req.body != null) {
    if (Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString('utf8') || '{}');
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body || '{}');
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object') {
      return req.body;
    }
  }

  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();

  if (!token || !chatId) {
    return res.status(500).json({ ok: false, error: 'Chưa cấu hình TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID trên server.' });
  }

  let body = await readJsonBody(req);
  if (!body || typeof body !== 'object') {
    body = {};
  }

  const sender = String(body.sender || '').trim().slice(0, 120);
  const message = String(body.message || '').trim().slice(0, 2000);

  if (!sender || !message) {
    return res.status(400).json({ ok: false, error: 'Thiếu tên hoặc lời nhắn.' });
  }

  const text =
    '📩 <b>Digital Profile</b>\n\n' +
    `👤 <b>Tên:</b> ${escapeHtml(sender)}\n\n` +
    '💬 <b>Lời nhắn:</b>\n' +
    escapeHtml(message);

  const payload = JSON.stringify({
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  });
  const apiUrl = `https://api.telegram.org/bot${token}/sendMessage`;

  let tgResOk = false;
  let tgData = {};

  if (typeof fetch === 'function') {
    const tgRes = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    tgData = await tgRes.json().catch(() => ({}));
    tgResOk = tgRes.ok;
  } else {
    const out = await new Promise((resolve, reject) => {
      const u = new URL(apiUrl);
      const req = https.request(
        {
          hostname: u.hostname,
          path: u.pathname + u.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload, 'utf8'),
          },
        },
        (r) => {
          const chunks = [];
          r.on('data', (c) => chunks.push(c));
          r.on('end', () => {
            let parsed = {};
            try {
              parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
            } catch {
              parsed = {};
            }
            resolve({
              parsed,
              httpOk: r.statusCode >= 200 && r.statusCode < 300,
            });
          });
        }
      );
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
    tgData = out.parsed;
    tgResOk = out.httpOk;
  }

  if (!tgResOk || !tgData.ok) {
    const detail =
      typeof tgData.description === 'string' && tgData.description
        ? tgData.description
        : 'Không gửi được Telegram.';
    return res.status(502).json({ ok: false, error: detail });
  }

  return res.status(200).json({ ok: true });
};
