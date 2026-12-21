// Public Class SOP: tiny static web server for Railway (no extra packages needed).
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = Number(process.env.PORT) || 3000;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.pdf': 'application/pdf', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};
const hidden = new Set(['server.js', 'package.json', 'vercel.json']);

// Venue list from the invitation link generator (read-only), cached for 1 minute.
const GEN_VENUES = 'https://ai-vibe-coding-masterclass-production.up.railway.app/api/venues';
let venuesCache = null, venuesAt = 0;
async function sendVenues(res) {
  try {
    if (!venuesCache || Date.now() - venuesAt > 60000) {
      const r = await fetch(GEN_VENUES, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json();
      venuesCache = JSON.stringify({ ok: true, venues: j.venues || [], times: j.times || {} }); venuesAt = Date.now();
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(venuesCache);
  } catch (e) {
    if (venuesCache) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(venuesCache); }
    res.writeHead(502, { 'Content-Type': 'application/json' }); res.end('{"ok":false}');
  }
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  if (req.url.split('?')[0] === '/api/venues') return sendVenues(res);
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { res.writeHead(400); return res.end(); }
  if (p === '/') p = '/index.html';
  let f = path.join(root, p);
  // stay inside this folder, never serve hidden files (.raw, .env …) or the server's own files
  if (!f.startsWith(root + path.sep) || p.split('/').some(s => s.startsWith('.')) || hidden.has(path.basename(f))) { res.writeHead(404); return res.end('Not found'); }
  if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html'; // /public-class → public-class.html
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(f);
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(port, '0.0.0.0', () => console.log('Public Class SOP on port ' + port));
