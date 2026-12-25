import { createLead, listLeads, updateLeadStatus } from '../server/rag-engine.mjs';

interface LeadBody {
  id?: string;
  name?: string;
  contact?: string;
  channel?: string;
  topic?: string;
  note?: string;
  status?: string;
}

interface VercelRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: LeadBody | string;
}

interface VercelResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

function parseBody(raw: LeadBody | string | undefined): LeadBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as LeadBody;
    } catch {
      return {};
    }
  }
  return raw;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  try {
    if (req.method === 'GET') {
      const leads = listLeads();
      res.status(200).json({ leads, total: leads.length });
      return;
    }

    if (req.method === 'POST') {
      const body = parseBody(req.body);
      const lead = createLead({
        name: body.name,
        contact: body.contact,
        channel: body.channel,
        topic: body.topic,
        note: body.note,
      });
      res.status(201).json({ lead });
      return;
    }

    if (req.method === 'PATCH') {
      const body = parseBody(req.body);
      const queryId = req.query?.id;
      const id =
        (Array.isArray(queryId) ? queryId[0] : queryId) ?? body.id ?? '';
      const outcome = updateLeadStatus(id, body.status);
      if (!outcome.updated) {
        res.status(outcome.status ?? 400).json({ error: outcome.error });
        return;
      }
      res.status(200).json({ lead: outcome.lead });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bad request';
    res.status(400).json({ error: message });
  }
}
