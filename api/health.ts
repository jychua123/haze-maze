export interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ServerlessResponse;
  json(body: unknown): unknown;
}

const UPSTREAM_PSI_ENDPOINT = 'https://api-open.data.gov.sg/v2/real-time/api/psi';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');

  const checkUpstream = req.query?.upstream === 'true';

  if (!checkUpstream) {
    res.status(200).json({
      ok: true,
      status: 'healthy',
      service: 'sg-hazewatch-api',
      timestamp: new Date().toISOString(),
      upstream: UPSTREAM_PSI_ENDPOINT,
    });
    return;
  }

  try {
    const upstreamRes = await fetch(UPSTREAM_PSI_ENDPOINT, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });

    res.status(upstreamRes.ok ? 200 : 502).json({
      ok: upstreamRes.ok,
      status: upstreamRes.ok ? 'healthy' : 'degraded',
      service: 'sg-hazewatch-api',
      timestamp: new Date().toISOString(),
      upstreamStatus: upstreamRes.status,
    });
  } catch {
    res.status(502).json({
      ok: false,
      status: 'degraded',
      service: 'sg-hazewatch-api',
      timestamp: new Date().toISOString(),
      error: 'Unable to reach data.gov.sg PSI endpoint',
    });
  }
}
