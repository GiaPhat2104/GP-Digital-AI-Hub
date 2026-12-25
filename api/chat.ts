import { handleChatRequest } from '../server/rag-engine.mjs';

interface ChatRequestBody {
  message?: string;
  lang?: 'vi' | 'en';
  sessionId?: string;
}

interface VercelRequest {
  method?: string;
  body?: ChatRequestBody | string;
}

interface VercelResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

function parseBody(raw: ChatRequestBody | string | undefined): ChatRequestBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as ChatRequestBody;
    } catch {
      return {};
    }
  }
  return raw;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = parseBody(req.body);
  const message = body.message?.trim() ?? '';
  if (!message) {
    res.status(400).json({ error: 'Missing message' });
    return;
  }

  try {
    const result = await handleChatRequest({
      message,
      lang: body.lang === 'en' ? 'en' : 'vi',
    });
    res.status(200).json(result);
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
}
