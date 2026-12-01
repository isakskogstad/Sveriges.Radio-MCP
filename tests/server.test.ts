import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { srClient } from '../src/lib/sr-client.js';
import { createServer } from '../src/server.js';

/** Route mocked SR API requests by path; returns the list of requested URLs. */
function mockApi(routes: Record<string, unknown | ((url: URL) => unknown)>) {
  const calls: URL[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = new URL(input);
      calls.push(url);
      const path = url.pathname.replace('/api/v2/', '');
      if (!(path in routes)) return new Response('{}', { status: 404 });
      const route = routes[path];
      return new Response(JSON.stringify(typeof route === 'function' ? route(url) : route));
    })
  );
  return calls;
}

let client: Client;

beforeEach(async () => {
  srClient.clearCache();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: 'test', version: '0.0.0' });
  await Promise.all([createServer().connect(serverTransport), client.connect(clientTransport)]);
});

afterEach(async () => {
  await client.close();
  vi.unstubAllGlobals();
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as Array<{ text: string }>)[0].text;
  return { isError: Boolean(result.isError), data: JSON.parse(text) };
}

describe('server metadata', () => {
  test('exposes tools with schemas, titles and read-only annotations', async () => {
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThanOrEqual(25);
    expect(new Set(tools.map((tool) => tool.name)).size).toBe(tools.length);
    for (const tool of tools) {
      expect(tool.title, tool.name).toBeTruthy();
      expect(tool.description, tool.name).toBeTruthy();
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.annotations?.readOnlyHint).toBe(true);
    }
    const search = tools.find((tool) => tool.name === 'search_episodes')!;
    expect(search.inputSchema.required).toEqual(['programId', 'query']);
  });

  test('exposes resources and prompts', async () => {
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toContain('sr://channels/all');
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name)).toContain('news-briefing');

    const prompt = await client.getPrompt({ name: 'traffic-nearby', arguments: { location: 'Umeå' } });
    expect((prompt.messages[0].content as { text: string }).text).toContain('Umeå');
    await expect(client.getPrompt({ name: 'traffic-nearby', arguments: {} })).rejects.toThrow();
  });

  test('reads live resources', async () => {
    mockApi({ channels: { channels: [{ id: 132, name: 'P1', channeltype: 'Rikskanal', tagline: 'Talat' }] } });
    const result = await client.readResource({ uri: 'sr://channels/all' });
    expect(JSON.parse((result.contents[0] as { text: string }).text)).toEqual({
      channels: [{ id: 132, name: 'P1', type: 'Rikskanal', tagline: 'Talat' }],
      count: 1,
    });
  });
});

describe('tools', () => {
  test('search_programs fetches all programs and ranks locally', async () => {
    const calls = mockApi({
      programs: {
        programs: [
          { id: 1, name: 'P3 Nyheter', description: '', hasondemand: true },
          { id: 2, name: 'P3 Dokumentär', description: '', hasondemand: true },
          { id: 3, name: 'Dokumentär i P1', description: '', hasondemand: false },
        ],
      },
    });
    const { data } = await call('search_programs', { query: 'dokumentär', hasOnDemand: true });
    expect(data.programs.map((p: { id: number }) => p.id)).toEqual([2]);
    expect(data.pagination.totalhits).toBe(1);
    expect(calls[0].searchParams.get('pagination')).toBe('false');
    expect(calls[0].searchParams.get('isarchived')).toBe('false');
  });

  test('search_episodes scans a program and reports coverage', async () => {
    const calls = mockApi({
      'episodes/index': {
        episodes: [
          { id: 1, title: 'Om AI och framtiden', description: '', publishdateutc: '/Date(0)/' },
          { id: 2, title: 'Fåglar', description: 'Om flyttfåglar' },
        ],
        pagination: { page: 1, size: 500, totalhits: 900, totalpages: 2 },
      },
    });
    const { data } = await call('search_episodes', { programId: 412, query: 'ai', maxScan: 2 });
    expect(data.episodes).toHaveLength(1);
    expect(data.episodes[0].publishdateutc).toBe('1970-01-01T00:00:00.000Z');
    expect(data).toMatchObject({ totalMatches: 1, scannedEpisodes: 2, totalEpisodes: 900 });
    expect(data.note).toContain('900');
    expect(calls).toHaveLength(1);
    expect(calls[0].searchParams.get('programid')).toBe('412');
  });

  test('get_episodes_batch joins ids', async () => {
    const calls = mockApi({ 'episodes/getlist': { episodes: [{ id: 1 }, { id: 2 }] } });
    const { data } = await call('get_episodes_batch', { episodeIds: [1, 2] });
    expect(data.episodes).toHaveLength(2);
    expect(calls[0].searchParams.get('ids')).toBe('1,2');
  });

  test('audio template tools read the urltemplates key', async () => {
    mockApi({ 'audiourltemplates/liveaudiotypes': { urltemplates: [{ id: 2, url: 'https://example/[channelid]' }] } });
    const { data } = await call('list_live_audio_templates');
    expect(data.templates).toHaveLength(1);
  });

  test('returns a structured error when the API responds 404', async () => {
    mockApi({});
    const { isError, data } = await call('get_program', { programId: 999999 });
    expect(isError).toBe(true);
    expect(data.code).toBe('NOT_FOUND');
  });

  test('rejects invalid arguments', async () => {
    mockApi({});
    const result = await client.callTool({ name: 'get_channel_schedule', arguments: { channelId: 132, date: 'imorgon' } });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('YYYY-MM-DD');
  });
});
