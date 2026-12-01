import { afterEach, describe, expect, test, vi } from 'vitest';
import { SRAPIError } from '../src/lib/errors.js';
import { SRClient, normalizeDates } from '../src/lib/sr-client.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

const json = (body: unknown, headers: Record<string, string> = {}, status = 200) =>
  new Response(status === 304 ? null : JSON.stringify(body), { status, headers });

function stubFetch(...responses: Array<Response | Error>) {
  const mock = vi.fn();
  for (const response of responses) {
    if (response instanceof Error) mock.mockRejectedValueOnce(response);
    else mock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal('fetch', mock);
  return mock;
}

describe('buildURL', () => {
  test('keeps the /api/v2 base path and adds default params', () => {
    const url = new URL(new SRClient().buildURL('channels', { size: 5, page: undefined }));
    expect(url.origin + url.pathname).toBe('https://api.sr.se/api/v2/channels');
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('size')).toBe('5');
    expect(url.searchParams.has('page')).toBe(false);
  });

  test('tolerates a leading slash', () => {
    expect(new SRClient().buildURL('/programs/4540')).toContain('https://api.sr.se/api/v2/programs/4540?');
  });
});

describe('normalizeDates', () => {
  test('converts SR dates to ISO 8601 recursively', () => {
    const input = {
      a: '/Date(1796059913067+0100)/',
      nested: [{ b: '/Date(0)/' }],
      text: 'Date(123) in a sentence',
      n: 5,
    };
    expect(normalizeDates(input)).toEqual({
      a: new Date(1796059913067).toISOString(),
      nested: [{ b: '1970-01-01T00:00:00.000Z' }],
      text: 'Date(123) in a sentence',
      n: 5,
    });
  });
});

describe('fetch', () => {
  test('serves fresh responses from cache without a new request', async () => {
    const mock = stubFetch(json({ value: 1 }, { 'cache-control': 'max-age=60' }));
    const client = new SRClient();
    expect(await client.fetch('channels')).toEqual({ value: 1 });
    expect(await client.fetch('channels')).toEqual({ value: 1 });
    expect(mock).toHaveBeenCalledTimes(1);
  });

  test('revalidates stale entries with If-None-Match and reuses data on 304', async () => {
    const mock = stubFetch(
      json({ value: 1 }, { etag: '"abc"', 'cache-control': 'max-age=0' }),
      json(null, { 'cache-control': 'max-age=60' }, 304)
    );
    const client = new SRClient();
    await client.fetch('channels');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await client.fetch('channels')).toEqual({ value: 1 });
    expect(mock).toHaveBeenCalledTimes(2);
    expect(mock.mock.calls[1][1].headers['If-None-Match']).toBe('"abc"');
  });

  test('maps 404 to NOT_FOUND and 410 to GONE without retrying', async () => {
    const mock = stubFetch(json({}, {}, 404), json({}, {}, 410));
    const client = new SRClient();
    await expect(client.fetch('programs/1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(client.fetch('episodes/search')).rejects.toMatchObject({ code: 'GONE' });
    expect(mock).toHaveBeenCalledTimes(2);
  });

  test('retries on 5xx and then succeeds', async () => {
    const mock = stubFetch(json({}, {}, 503), json({ ok: true }));
    expect(await new SRClient().fetch('channels')).toEqual({ ok: true });
    expect(mock).toHaveBeenCalledTimes(2);
  });

  test('throws NETWORK_ERROR after exhausting retries', async () => {
    const mock = stubFetch(new Error('down'), new Error('down'), new Error('down'));
    const error = await new SRClient().fetch('channels').catch((e) => e);
    expect(error).toBeInstanceOf(SRAPIError);
    expect(error.code).toBe('NETWORK_ERROR');
    expect(mock).toHaveBeenCalledTimes(3);
  });
});
