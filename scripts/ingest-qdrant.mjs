import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE_DIR = path.join(ROOT, 'knowledge');
const CUSTOM_KNOWLEDGE_PATH = path.join(ROOT, 'data', 'custom-knowledge.json');
const VECTOR_SIZE = 768;
const EMBED_MODEL = 'gemini-embedding-001';
const UPSERT_BATCH_SIZE = 50;

function loadEnvFile(filename) {
  const filePath = path.join(ROOT, filename);
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function chunkMarkdownText(rawText, sourceName) {
  const raw = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];

  const docTitleMatch = raw.match(/^#\s+(.+)$/m);
  const docTitle = docTitleMatch
    ? docTitleMatch[1].trim()
    : sourceName.replace(/\.(md|txt)$/i, '');

  const sections = raw.split(/\n(?=##\s+)/g);
  const chunks = [];

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed || (trimmed.startsWith('# ') && !trimmed.includes('\n'))) continue;

    const headingMatch = trimmed.match(/^##\s+(.+)$/m);
    const sectionTitle = headingMatch ? headingMatch[1].trim() : docTitle;
    const body = trimmed.replace(/^#+\s+.+\n?/, '').trim();
    if (!body || body.length < 20) continue;

    const paragraphs = body.split(/\n{2,}/);
    let buffer = '';
    for (const para of paragraphs) {
      const next = buffer ? `${buffer}\n\n${para}` : para;
      if (next.length > 900 && buffer) {
        chunks.push({
          title: sectionTitle,
          docTitle,
          source: sourceName,
          text: `${sectionTitle}\n${buffer}`,
        });
        buffer = para;
      } else {
        buffer = next;
      }
    }
    if (buffer) {
      chunks.push({
        title: sectionTitle,
        docTitle,
        source: sourceName,
        text: `${sectionTitle}\n${buffer}`,
      });
    }
  }

  // Fallback for plain text documents without headings
  if (chunks.length === 0 && raw.length >= 20) {
    for (let i = 0; i < raw.length; i += 850) {
      const slice = raw.slice(i, i + 900).trim();
      if (!slice) continue;
      chunks.push({
        title: docTitle,
        docTitle,
        source: sourceName,
        text: `${docTitle}\n${slice}`,
      });
    }
  }

  return chunks;
}

function loadCustomDocs() {
  if (!fs.existsSync(CUSTOM_KNOWLEDGE_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(CUSTOM_KNOWLEDGE_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function qdrantHeaders(qdrantKey, withJson = false) {
  const headers = {};
  if (withJson) headers['Content-Type'] = 'application/json';
  if (qdrantKey) headers['api-key'] = qdrantKey;
  return headers;
}

async function embedDocument(text, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${EMBED_MODEL}`,
      outputDimensionality: VECTOR_SIZE,
      taskType: 'RETRIEVAL_DOCUMENT',
      content: { parts: [{ text }] },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini embedding failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || values.length !== VECTOR_SIZE) {
    throw new Error(`Unexpected embedding length: ${values?.length}`);
  }
  return values;
}

async function ensureCollection(qdrantUrl, qdrantKey, collection) {
  const base = qdrantUrl.replace(/\/+$/, '');
  const getRes = await fetch(`${base}/collections/${encodeURIComponent(collection)}`, {
    headers: qdrantHeaders(qdrantKey),
    signal: AbortSignal.timeout(10000),
  });

  if (getRes.ok) {
    console.log(`Collection "${collection}" already exists.`);
    return;
  }

  const createRes = await fetch(`${base}/collections/${encodeURIComponent(collection)}`, {
    method: 'PUT',
    headers: qdrantHeaders(qdrantKey, true),
    body: JSON.stringify({
      vectors: {
        size: VECTOR_SIZE,
        distance: 'Cosine',
      },
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Failed to create Qdrant collection (${createRes.status}): ${errText}`);
  }
  console.log(`Created Qdrant collection "${collection}" (${VECTOR_SIZE} dims, Cosine).`);
}

async function upsertPoints(qdrantUrl, qdrantKey, collection, points) {
  const base = qdrantUrl.replace(/\/+$/, '');
  for (let i = 0; i < points.length; i += UPSERT_BATCH_SIZE) {
    const batch = points.slice(i, i + UPSERT_BATCH_SIZE);
    const res = await fetch(
      `${base}/collections/${encodeURIComponent(collection)}/points?wait=true`,
      {
        method: 'PUT',
        headers: qdrantHeaders(qdrantKey, true),
        body: JSON.stringify({ points: batch }),
        signal: AbortSignal.timeout(20000),
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to upsert batch (${res.status}): ${errText}`);
    }
  }
}

async function main() {
  loadEnvFile('.env.local');
  loadEnvFile('.env');

  const isDryRun = process.argv.includes('--dry-run');
  if (!fs.existsSync(KNOWLEDGE_DIR)) {
    throw new Error(`Missing knowledge directory: ${KNOWLEDGE_DIR}`);
  }

  const files = fs
    .readdirSync(KNOWLEDGE_DIR)
    .filter((f) => /\.(md|txt)$/i.test(f))
    .sort();

  const fileChunks = files.flatMap((file) => {
    const raw = fs.readFileSync(path.join(KNOWLEDGE_DIR, file), 'utf8');
    return chunkMarkdownText(raw, file);
  });

  const customDocs = loadCustomDocs();
  const customChunks = customDocs.flatMap((doc) =>
    chunkMarkdownText(doc.content || '', doc.filename || `${doc.id || 'custom'}.md`),
  );

  const chunks = [...fileChunks, ...customChunks];
  const totalSources = files.length + customDocs.length;
  console.log(
    `Found ${totalSources} knowledge doc(s) (${files.length} file, ${customDocs.length} custom) -> ${chunks.length} chunk(s).`,
  );

  if (isDryRun) {
    chunks.forEach((c, idx) => {
      console.log(`  [${idx + 1}] (${c.source}) ${c.title} — ${c.text.length} chars`);
    });
    console.log('Dry run complete. No API calls made.');
    return;
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const qdrantUrl = process.env.QDRANT_URL?.trim();
  const qdrantKey = process.env.QDRANT_API_KEY?.trim() || '';
  const collection = process.env.QDRANT_COLLECTION?.trim() || 'gp_digital_knowledge';

  if (!geminiKey || !qdrantUrl) {
    console.error(
      'Missing required env vars: GEMINI_API_KEY, QDRANT_URL (and QDRANT_API_KEY for Qdrant Cloud).\n' +
        'Copy .env.example to .env.local and fill in your keys, then re-run `npm run ingest`.',
    );
    process.exit(1);
  }

  if (qdrantUrl.startsWith('https://') && !qdrantKey) {
    console.warn('Warning: QDRANT_API_KEY is empty for an HTTPS Qdrant URL.');
  }

  await ensureCollection(qdrantUrl, qdrantKey, collection);

  const points = [];
  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    process.stdout.write(`Embedding [${i + 1}/${chunks.length}] ${chunk.title}... `);
    const vector = await embedDocument(chunk.text, geminiKey);
    points.push({
      id: i + 1,
      vector,
      payload: chunk,
    });
    console.log('OK');
  }

  await upsertPoints(qdrantUrl, qdrantKey, collection, points);
  console.log(`Successfully ingested ${points.length} vectors into "${collection}".`);
}

// Run only when invoked directly
const isEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntry) {
  main().catch((err) => {
    console.error('Ingest error:', err.message);
    process.exit(1);
  });
}
