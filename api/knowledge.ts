import {
  addKnowledgeDoc,
  deleteKnowledgeDoc,
  loadKnowledgeDocs,
} from '../server/rag-engine.mjs';

interface KnowledgeBody {
  title?: string;
  content?: string;
  filename?: string;
  id?: string;
}

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: KnowledgeBody | string;
}

interface VercelResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

function parseBody(raw: KnowledgeBody | string | undefined): KnowledgeBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as KnowledgeBody;
    } catch {
      return {};
    }
  }
  return raw;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  try {
    if (req.method === 'GET') {
      const docs = loadKnowledgeDocs();
      const totalChunks = docs.reduce((sum: number, d: { chunks: number }) => sum + d.chunks, 0);
      res.status(200).json({ docs, totalDocs: docs.length, totalChunks });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody(req.body);
      const doc = addKnowledgeDoc({
        title: body.title,
        content: body.content,
        filename: body.filename,
      });
      res.status(201).json({ doc });
      return;
    }

    if (req.method === 'DELETE') {
      const body = parseBody(req.body);
      const queryId = req.query?.id;
      const id =
        (Array.isArray(queryId) ? queryId[0] : queryId) ?? body.id ?? '';
      const outcome = deleteKnowledgeDoc(id);
      if (!outcome.deleted) {
        res.status(outcome.status ?? 400).json({ error: outcome.error });
        return;
      }
      res.status(200).json({ deleted: true, id: outcome.id });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bad request';
    res.status(400).json({ error: message });
  }
}
