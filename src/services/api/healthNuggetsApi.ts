import {AUTH_BASE_URL} from './authApi';

export type HealthNugget = {
  id: string;
  title: string;
  body: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
};
export type HealthNuggetsResponse = {
  items: HealthNugget[];
  fetchedAt: string | null;
  stale: boolean;
};

export function isHealthSourceUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^https:\/\/medlineplus\.gov\/[a-z0-9/-]+\.html$/.test(value)
  );
}

export function parseHealthNuggets(value: unknown): HealthNuggetsResponse {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid health tips response');
  }
  const response = value as Partial<HealthNuggetsResponse>;
  if (!Array.isArray(response.items) || typeof response.stale !== 'boolean') {
    throw new Error('Invalid health tips response');
  }
  const items = response.items
    .filter((item): item is HealthNugget => {
      if (!item || typeof item !== 'object') {
        return false;
      }
      return (
        ['id', 'title', 'body', 'category', 'sourceName'].every(key => {
          const field = (item as unknown as Record<string, unknown>)[key];
          return (
            typeof field === 'string' &&
            field.trim().length > 0 &&
            field.length <= (key === 'body' ? 2000 : 200)
          );
        }) &&
        isHealthSourceUrl(item.sourceUrl) &&
        item.sourceName === 'MedlinePlus, National Library of Medicine' &&
        (item.sourceUpdatedAt === null ||
          (typeof item.sourceUpdatedAt === 'string' &&
            Number.isFinite(Date.parse(item.sourceUpdatedAt))))
      );
    })
    .slice(0, 3);
  return {
    items,
    stale: response.stale,
    fetchedAt:
      typeof response.fetchedAt === 'string' &&
      Number.isFinite(Date.parse(response.fetchedAt))
        ? response.fetchedAt
        : null,
  };
}

/** Public wellness content is real in both Debug and Release; no auth or mock fallback. */
export async function fetchHealthNuggets(): Promise<HealthNuggetsResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${AUTH_BASE_URL}/v1/health-nuggets`, {
      method: 'GET',
      headers: {Accept: 'application/json'},
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error('Health tips are temporarily unavailable');
    }
    return parseHealthNuggets(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}
