import { createHash } from 'crypto';
import { Parser } from 'htmlparser2';
import { parser as xmlParser } from 'sax';

export const SOURCE_NAME = 'MedlinePlus, National Library of Medicine';
export const DAY_MS = 86_400_000;
export interface HealthNugget {
  id: string;
  title: string;
  body: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
}
export const TOPICS = [
  {
    query: 'benefits of exercise',
    url: 'https://medlineplus.gov/benefitsofexercise.html',
    category: 'movement',
  },
  {
    query: 'exercise and physical fitness',
    url: 'https://medlineplus.gov/exerciseandphysicalfitness.html',
    category: 'movement',
  },
  {
    query: 'healthy sleep',
    url: 'https://medlineplus.gov/healthysleep.html',
    category: 'sleep',
  },
  {
    query: 'stress',
    url: 'https://medlineplus.gov/stress.html',
    category: 'stress',
  },
  {
    query: 'nutrition',
    url: 'https://medlineplus.gov/nutrition.html',
    category: 'nutrition',
  },
] as const;
export type Topic = (typeof TOPICS)[number];

function plainText(html: string): string {
  let text = '';
  let blocked = 0;
  const parser = new Parser(
    {
      onopentag(name) {
        if (['script', 'style', 'iframe', 'object'].includes(name)) blocked++;
      },
      onclosetag(name) {
        if (['script', 'style', 'iframe', 'object'].includes(name))
          blocked = Math.max(0, blocked - 1);
      },
      ontext(value) {
        if (!blocked) text += value;
      },
    },
    { decodeEntities: true },
  );
  parser.end(html);
  return text.replace(/\s+/g, ' ').trim();
}

/** Only the FIRST complete paragraph, never snippets/list items or later treatment sections. */
function introduction(html: string): string | null {
  const match = /<p\b[^>]*>([\s\S]*?)<\/p\s*>/i.exec(html);
  if (!match || /<(?:script|style|iframe|object|ul|ol|li)\b/i.test(match[1]))
    return null;
  const body = plainText(match[1]);
  if (body.length < 40 || body.length > 600 || !/[.!?][”'"]?$/.test(body))
    return null;
  if (
    /\b(?:dosage|dose|mg|mcg|milligrams?|prescri\w*|supplements?|medications?|take \d|cure[sd]?)\b/i.test(
      body,
    )
  )
    return null;
  return body;
}

export function parseMedlinePlus(xml: string, topic: Topic): HealthNugget[] {
  if (
    Buffer.byteLength(xml) > 1_000_000 ||
    /<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)
  )
    throw new Error('Unsafe XML');
  const parser = xmlParser(true, { trim: false });
  parser.onerror = (error) => {
    throw error;
  };
  const items: HealthNugget[] = [];
  let url = '';
  let field = '';
  let fields: Record<string, string> = {};
  parser.onopentag = (tag) => {
    if (tag.name === 'document') {
      url = String(tag.attributes.url ?? '');
      fields = {};
    }
    if (tag.name === 'content') {
      field = String(tag.attributes.name ?? '');
      fields[field] = '';
    }
  };
  parser.ontext = parser.oncdata = (value) => {
    if (field) fields[field] += value;
  };
  parser.onclosetag = (name) => {
    if (name === 'content') field = '';
    if (
      name !== 'document' ||
      url !== topic.url ||
      fields.organizationName !== 'National Library of Medicine'
    )
      return;
    const body = introduction(fields.FullSummary ?? '');
    const title = plainText(fields.title ?? '');
    if (body && title && title.length <= 200)
      items.push({
        id: createHash('sha256').update(url).digest('hex').slice(0, 24),
        title,
        body,
        category: topic.category,
        sourceName: SOURCE_NAME,
        sourceUrl: url,
        // Search results do not provide an authoritative topic revision timestamp.
        sourceUpdatedAt: null,
      });
  };
  parser.write(xml).close();
  return [...new Map(items.map((item) => [item.sourceUrl, item])).values()];
}

export async function fetchTopic(topic: Topic): Promise<HealthNugget[]> {
  const url = new URL('https://wsearch.nlm.nih.gov/ws/query');
  url.search = new URLSearchParams({
    db: 'healthTopics',
    term: `title:${topic.query}`,
    retmax: '5',
  }).toString();
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    redirect: 'error',
    headers: { Accept: 'application/xml' },
  });
  if (!response.ok || !response.body)
    throw new Error('MedlinePlus unavailable');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 1_000_000) throw new Error('MedlinePlus response too large');
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  return parseMedlinePlus(Buffer.concat(chunks).toString('utf8'), topic);
}
