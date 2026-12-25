import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  addKnowledgeDoc,
  createLead,
  deleteKnowledgeDoc,
  getAnalytics,
  getHealth,
  getSettings,
  handleChatRequest,
  listLeads,
  loadEnvFiles,
  loadKnowledgeDocs,
  updateLeadStatus,
  updateSettings,
} from './rag-engine.mjs';

loadEnvFiles();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3001;
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function setCommonHeaders(res, isApi = false) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (isApi) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
}

function sendJson(res, statusCode, payload) {
  setCommonHeaders(res, true);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, urlPath) {
  if (!fs.existsSync(DIST_DIR)) {
    setCommonHeaders(res, false);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('GP Digital AI Assistant Hub API is running. Run `npm run build` to serve the UI.');
    return;
  }

  let decodedPath = '/';
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (decodedPath.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relative = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  let targetPath = path.resolve(DIST_DIR, relative);

  // Strict path traversal guard
  if (targetPath !== DIST_DIR && !targetPath.startsWith(`${DIST_DIR}${path.sep}`)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  // Fallback to SPA index.html when file does not exist or is a directory
  if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
    const ext = path.extname(relative);
    if (ext && ext !== '.html') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    targetPath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.html'
      ? 'no-cache'
      : relative.startsWith('assets/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600';

  setCommonHeaders(res, false);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(targetPath).pipe(res);
}

async function handleApiRequest(req, res, pathname, searchParams) {
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    setCommonHeaders(res, true);
    res.writeHead(204);
    res.end();
    return;
  }

  // GET /api/health
  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, getHealth());
    return;
  }

  // POST /api/chat
  if (pathname === '/api/chat' && method === 'POST') {
    const body = await parseJsonBody(req);
    const message = String(body?.message || '').trim();
    if (!message) {
      sendJson(res, 400, { error: 'Missing message' });
      return;
    }
    const result = await handleChatRequest({
      message,
      lang: body?.lang === 'en' ? 'en' : 'vi',
      sessionId: body?.sessionId,
    });
    sendJson(res, 200, result);
    return;
  }

  // GET /api/knowledge
  if (pathname === '/api/knowledge' && method === 'GET') {
    const docs = loadKnowledgeDocs();
    const totalChunks = docs.reduce((sum, d) => sum + d.chunks, 0);
    sendJson(res, 200, { docs, totalDocs: docs.length, totalChunks });
    return;
  }

  // POST /api/knowledge
  if (pathname === '/api/knowledge' && method === 'POST') {
    const body = await parseJsonBody(req);
    const doc = addKnowledgeDoc({
      title: body?.title,
      content: body?.content,
      filename: body?.filename,
    });
    sendJson(res, 201, { doc });
    return;
  }

  // DELETE /api/knowledge/:id or DELETE /api/knowledge?id=...
  if (method === 'DELETE' && (pathname === '/api/knowledge' || pathname.startsWith('/api/knowledge/'))) {
    const rawId =
      pathname === '/api/knowledge'
        ? searchParams.get('id') || ''
        : decodeURIComponent(pathname.slice('/api/knowledge/'.length));
    const outcome = deleteKnowledgeDoc(rawId);
    if (!outcome.deleted) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { deleted: true, id: outcome.id });
    return;
  }

  // GET /api/leads
  if (pathname === '/api/leads' && method === 'GET') {
    const leads = listLeads();
    sendJson(res, 200, { leads, total: leads.length });
    return;
  }

  // POST /api/leads
  if (pathname === '/api/leads' && method === 'POST') {
    const body = await parseJsonBody(req);
    const lead = createLead({
      name: body?.name,
      contact: body?.contact,
      channel: body?.channel,
      topic: body?.topic,
      note: body?.note,
    });
    sendJson(res, 201, { lead });
    return;
  }

  // PATCH /api/leads/:id or PATCH /api/leads
  if (method === 'PATCH' && (pathname === '/api/leads' || pathname.startsWith('/api/leads/'))) {
    const body = await parseJsonBody(req);
    const rawId =
      pathname === '/api/leads'
        ? String(body?.id || '')
        : decodeURIComponent(pathname.slice('/api/leads/'.length));
    const outcome = updateLeadStatus(rawId, body?.status);
    if (!outcome.updated) {
      sendJson(res, outcome.status || 400, { error: outcome.error });
      return;
    }
    sendJson(res, 200, { lead: outcome.lead });
    return;
  }

  // GET /api/analytics
  if (pathname === '/api/analytics' && method === 'GET') {
    sendJson(res, 200, getAnalytics());
    return;
  }

  // GET /api/settings
  if (pathname === '/api/settings' && method === 'GET') {
    sendJson(res, 200, { settings: getSettings() });
    return;
  }

  // PUT /api/settings
  if (pathname === '/api/settings' && method === 'PUT') {
    const body = await parseJsonBody(req);
    sendJson(res, 200, { settings: updateSettings(body) });
    return;
  }

  sendJson(res, 404, { error: 'API route not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const { pathname, searchParams } = parsedUrl;

    if (pathname.startsWith('/api/')) {
      await handleApiRequest(req, res, pathname, searchParams);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    serveStaticFile(res, pathname);
  } catch (err) {
    const statusCode = Number(err?.statusCode) || 500;
    const message =
      statusCode >= 500 ? 'Internal server error' : err?.message || 'Bad request';
    sendJson(res, statusCode, { error: message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const health = getHealth();
  console.log(
    `GP Digital AI Assistant Hub server listening on http://localhost:${PORT} (mode: ${health.mode}, docs: ${health.knowledgeDocs})`,
  );
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      process.exit(0);
    });
  });
}
