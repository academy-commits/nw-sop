// Local preview of the SOP site (not deployed: listed in .vercelignore).
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = Number(process.env.PORT) || 4321;
const types = { '.html': 'text/html; charset=utf-8', '.pdf': 'application/pdf', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
http.createServer((req, res) => {
  // same venue list as the live server (read-only copy from the invitation link generator)
  if (req.url.split('?')[0] === '/api/venues') {
    fetch('https://ai-vibe-coding-masterclass-production.up.railway.app/api/venues').then(r => r.json())
      .then(j => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ ok: true, venues: j.venues || [], times: j.times || {} })); })
      .catch(() => { res.writeHead(502); res.end('{"ok":false}'); });
    return;
  }
  // local-only helper: save an edited image into img/ (POST /__save?name=xxx.jpg, body = base64 data URL)
  if (req.method === 'POST' && req.url.startsWith('/__save')) {
    const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
    if (!/^[a-z0-9-]+\.(jpg|webp|png)$/.test(name)) { res.writeHead(400); return res.end('bad name'); }
    let body = ''; req.on('data', c => { body += c; if (body.length > 20e6) req.destroy(); });
    req.on('end', () => {
      const b64 = body.replace(/^data:[^,]+,/, '');
      fs.writeFileSync(path.join(root, 'img', name), Buffer.from(b64, 'base64'));
      res.writeHead(200); res.end('saved ' + name);
    });
    return;
  }
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  if (p === '/') p = '/index.html';
  let f = path.join(root, p);
  if (!f.startsWith(root) || path.basename(f).startsWith('.')) { res.writeHead(404); return res.end(); }
  if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html';
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('SOP preview on http://127.0.0.1:' + port));
