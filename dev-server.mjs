// Local server: serves the repository root and its /api functions the way Vercel does.
// Usage, from the repository root: node dev/tools/dev-server.mjs   (set GEMINI_API_KEY; optional SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.env.ROOT || '.'), port = +process.env.PORT || 3000;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5).replace(/[^a-z_]/gi, '');
    let body = ''; for await (const c of req) body += c;
    try { req.body = body ? JSON.parse(body) : {}; } catch { req.body = {}; }
    res.status = c => { res.statusCode = c; return res; }; res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    try { const mod = await import(pathToFileURL(path.join(root, 'api', `${name}.js`)).href); return mod.default(req, res); } catch (e) { res.statusCode = 404; return res.end(String(e)); }
  }
  let f = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!f.startsWith(root) || !fs.existsSync(f)) f = path.join(root, 'index.html');
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`Growth Center on http://localhost:${port}`));
