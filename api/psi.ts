export interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ServerlessResponse;
  json(body: unknown): unknown;
}

const DATA_GOV_SG_PSI_URL = 'https://api-open.data.gov.sg/v2/real-time/api/psi';
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface DataGovSgRegionMeta {
  name: 'north' | 'south' | 'east' | 'west' | 'central';
  labelLocation: {
    latitude: number;
    longitude: number;
  };
}

export interface DataGovSgPsiItem {
  date: string;
  updatedTimestamp: string;
  timestamp: string;
  readings: Record<string, Record<string, number>>;
}

interface DataGovSgPsiResponse {
  code: number;
  data?: {
    regionMetadata?: DataGovSgRegionMeta[];
    items?: DataGovSgPsiItem[];
  };
  errorMsg?: string;
}

function getSgtDateString(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Singapore',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

async function fetchDataGovPsi(date?: string): Promise<DataGovSgPsiResponse> {
  const url = new URL(DATA_GOV_SG_PSI_URL);
  if (date) {
    url.searchParams.set('date', date);
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Upstream HTTP ${response.status}`);
  }

  const payload = (await response.json()) as DataGovSgPsiResponse;
  if (payload.code !== 0 || !payload.data) {
    throw new Error(payload.errorMsg || 'Unexpected data.gov.sg response payload');
  }
  return payload;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawDate = req.query?.date;
  const requestedDate = Array.isArray(rawDate) ? rawDate[0] : rawDate;

  if (requestedDate !== undefined && !DATE_PATTERN.test(requestedDate)) {
    res.status(400).json({
      error: 'Invalid date format. Expected YYYY-MM-DD.',
    });
    return;
  }

  try {
    const todaySgt = requestedDate ?? getSgtDateString(0);
    const yesterdaySgt = getSgtDateString(-1);

    const [latestPayload, todayPayload, yesterdayPayload] = await Promise.all([
      fetchDataGovPsi(),
      fetchDataGovPsi(todaySgt),
      requestedDate ? Promise.resolve(null) : fetchDataGovPsi(yesterdaySgt).catch(() => null),
    ]);

    const latestItem = latestPayload.data?.items?.[0];
    if (!latestItem) {
      res.status(502).json({ error: 'No PSI readings returned from data.gov.sg' });
      return;
    }

    const combinedItemsMap = new Map<string, DataGovSgPsiItem>();
    const allItems = [
      ...(yesterdayPayload?.data?.items ?? []),
      ...(todayPayload.data?.items ?? []),
      ...(latestPayload.data?.items ?? []),
    ];

    for (const item of allItems) {
      if (item?.timestamp) {
        combinedItemsMap.set(item.timestamp, item);
      }
    }

    const hourlyHistory = Array.from(combinedItemsMap.values())
      .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
      .slice(-24);

    res.setHeader(
      'Cache-Control',
      'public, s-maxage=60, stale-while-revalidate=120'
    );

    res.status(200).json({
      source: 'data.gov.sg',
      endpoint: DATA_GOV_SG_PSI_URL,
      updatedTimestamp: latestItem.updatedTimestamp,
      timestamp: latestItem.timestamp,
      regionMetadata: latestPayload.data?.regionMetadata ?? [],
      latestItem,
      hourlyHistory,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'TimeoutError'
        ? 'Timed out waiting for data.gov.sg PSI service'
        : 'Failed to retrieve live PSI readings from data.gov.sg';

    res.status(502).json({
      error: message,
    });
  }
}
