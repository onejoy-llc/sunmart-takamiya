// サンマート高宮店 サイトの管理用サーバー（このMacの中だけで動きます）
// 起動: node server.js  →  http://localhost:8871/admin/
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8871;
const DATA = path.join(ROOT, 'data', 'content.json');
const OUT = path.join(ROOT, 'data.js');
const UPLOADS = path.join(ROOT, 'assets', 'uploads');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

// 文字・真偽値・配列・オブジェクトだけを通す（大きすぎるものは切り詰める）
const clean = (v, depth = 0) => {
  if (typeof v === 'string') return v.slice(0, 20000);
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return String(v);
  if (depth > 6 || v == null) return '';
  if (Array.isArray(v)) return v.slice(0, 500).map(x => clean(x, depth + 1));
  if (typeof v === 'object') {
    const o = {};
    Object.keys(v).slice(0, 100).forEach(k => { if (/^[A-Za-z0-9_]{1,40}$/.test(k)) o[k] = clean(v[k], depth + 1); });
    return o;
  }
  return '';
};
const writeSite = (content) => {
  fs.writeFileSync(DATA, JSON.stringify(content, null, 1) + '\n');
  fs.writeFileSync(OUT, '/* 管理画面が自動で書き出すファイルです。直接は編集しません（元データは data/content.json）。 */\nwindow.SITE = ' + JSON.stringify(content).replace(/</g, '\\u003c') + ';\n');
  // 古い内容がブラウザに残らないよう、読み込み番号を更新する
  const INDEX = path.join(ROOT, 'index.html');
  fs.writeFileSync(INDEX, fs.readFileSync(INDEX, 'utf8').replace(/data\.js\?v=[0-9a-z]+/, 'data.js?v=' + Date.now().toString(36)));
};
const send = (res, code, body, type) => {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req, limit) => new Promise((ok, ng) => {
  const chunks = []; let n = 0;
  req.on('data', c => { n += c.length; if (n > limit) { ng(new Error('データが大きすぎます')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
  req.on('error', ng);
});
const git = (args) => new Promise(ok => execFile('git', args, { cwd: ROOT }, (err, so, se) => ok({ code: err ? (err.code || 1) : 0, out: (so + se).trim() })));

if (process.argv.includes('--build')) {
  writeSite(clean(JSON.parse(fs.readFileSync(DATA, 'utf8'))));
  console.log('data.js を書き出しました');
  process.exit(0);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);
  try {
    if (p.startsWith('/api/')) {
      // このMacのブラウザで開いた管理画面からの操作だけを受け付ける
      const host = (req.headers.host || '').split(':')[0];
      if (!['localhost', '127.0.0.1'].includes(host)) return send(res, 403, { error: 'forbidden' });
      if (req.method === 'POST') {
        let origin = '';
        try { origin = new URL(req.headers.origin || '').hostname; } catch (e) {}
        if (!['localhost', '127.0.0.1'].includes(origin)) return send(res, 403, { error: 'forbidden' });
      }
      if (p === '/api/content' && req.method === 'GET') return send(res, 200, fs.readFileSync(DATA, 'utf8'));
      if (p === '/api/content' && req.method === 'POST') {
        const c = clean(JSON.parse(await readBody(req, 3e6)));
        if (!c || typeof c !== 'object' || Array.isArray(c) || !c.hero) return send(res, 400, { error: '内容の形式が正しくありません' });
        writeSite(c);
        return send(res, 200, { ok: true });
      }
      if (p === '/api/upload' && req.method === 'POST') {
        const b = JSON.parse(await readBody(req, 16e6));
        const ext = (path.extname(String(b.name || '')).toLowerCase().match(/^\.(jpg|jpeg|png|webp)$/) || [])[0];
        if (!ext) return send(res, 400, { error: '画像は jpg / png / webp のみ使えます' });
        const name = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + ext;
        fs.mkdirSync(UPLOADS, { recursive: true });
        fs.writeFileSync(path.join(UPLOADS, name), Buffer.from(String(b.data || '').replace(/^data:[^,]*,/, ''), 'base64'));
        return send(res, 200, { ok: true, path: 'assets/uploads/' + name });
      }
      if (p === '/api/status' && req.method === 'GET') {
        const s = await git(['status', '--porcelain']);
        return send(res, 200, { changes: s.out ? s.out.split('\n').length : 0 });
      }
      if (p === '/api/publish' && req.method === 'POST') {
        await git(['add', '-A']);
        const st = await git(['status', '--porcelain']);
        if (st.out) {
          const c = await git(['commit', '-m', '管理画面から更新']);
          if (c.code) return send(res, 500, { error: '保存の記録に失敗しました', detail: c.out });
        }
        const push = await git(['push']);
        if (push.code) return send(res, 500, { error: '公開に失敗しました', detail: push.out });
        return send(res, 200, { ok: true, nothing: !st.out });
      }
      return send(res, 404, { error: 'not found' });
    }
    let file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT) || p.split('/').some(s => s.startsWith('.'))) return send(res, 403, 'forbidden', 'text/plain');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(302, { Location: p + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) return send(res, 404, 'Not Found', 'text/plain; charset=utf-8');
    send(res, 200, fs.readFileSync(file), TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`サイト:     http://localhost:${PORT}/\n管理画面:   http://localhost:${PORT}/admin/`));
