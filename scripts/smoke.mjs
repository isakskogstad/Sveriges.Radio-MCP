#!/usr/bin/env node

/**
 * Live smoke test: starts the built stdio server and calls every tool,
 * resource and prompt against the real Sveriges Radio API.
 *
 * Usage: npm run build && npm run smoke
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const client = new Client({ name: 'smoke-test', version: '0.0.0' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], stderr: 'ignore' }));

const P1 = 132;
const P3 = 164;
const P3_DOKUMENTAR = 2519;
let failures = 0;

function report(ok, label, detail) {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` – ${detail}` : ''}`);
}

/** Call a tool and verify the result with `check` (returns an error string or nothing). */
async function call(name, args, check) {
  try {
    const result = await client.callTool({ name, arguments: args });
    const data = JSON.parse(result.content[0].text);
    if (result.isError) return report(false, name, `${data.code}: ${data.message}`), undefined;
    const problem = check?.(data);
    report(!problem, name, problem);
    return data;
  } catch (error) {
    report(false, name, error.message);
    return undefined;
  }
}

const nonEmpty = (key) => (data) => (Array.isArray(data[key]) && data[key].length > 0 ? undefined : `tom lista: ${key}`);
const isArray = (key) => (data) => (Array.isArray(data[key]) ? undefined : `saknar lista: ${key}`);
const present = (key) => (data) => (data[key] ? undefined : `saknar: ${key}`);
const isoDate = /^\d{4}-\d{2}-\d{2}T/;

const { tools } = await client.listTools();
const called = new Set();
const run = (name, args, check) => (called.add(name), call(name, args, check));

await run('list_channels', {}, (d) => (d.count >= 40 ? undefined : `bara ${d.count} kanaler`));
await run('get_channel_rightnow', { channelId: P1 }, present('channel'));
await run('get_all_rightnow', {}, nonEmpty('channels'));
await run('get_channel_schedule', { channelId: P1 }, (d) =>
  d.schedule.length > 20 && isoDate.test(d.schedule[0].starttimeutc) ? undefined : 'ofullständig tablå eller fel datumformat'
);
await run('search_programs', { query: 'dokumentär', hasOnDemand: true }, (d) =>
  d.programs.some((p) => p.id === P3_DOKUMENTAR) ? undefined : 'P3 Dokumentär saknas bland träffarna'
);
await run('get_program', { programId: P3_DOKUMENTAR }, present('program'));
await run('list_program_categories', {}, nonEmpty('categories'));
await run('list_broadcasts', { programId: 5380 }, isArray('broadcasts'));
const podfiles = await run('list_podfiles', { programId: P3_DOKUMENTAR, size: 2 }, nonEmpty('podfiles'));
await run('get_podfile', { podfileId: podfiles?.podfiles?.[0]?.id ?? 0 }, present('podfile'));
const episodes = await run('list_episodes', { programId: P3_DOKUMENTAR, size: 2 }, nonEmpty('episodes'));
const episodeIds = (episodes?.episodes ?? []).map((episode) => episode.id);
await run('search_episodes', { programId: P3_DOKUMENTAR, query: 'mordet', maxScan: 300 }, nonEmpty('episodes'));
await run('get_episode', { episodeId: episodeIds[0] ?? 0 }, present('episode'));
await run('get_episodes_batch', { episodeIds: episodeIds.length ? episodeIds : [0] }, nonEmpty('episodes'));
await run('get_latest_episode', { programId: P3_DOKUMENTAR }, present('episode'));
await run('get_episode_group', { groupId: 23037 }, present('group'));
await run('get_playlist_rightnow', { channelId: P3 }, present('channel'));
await run('get_channel_playlist', { channelId: P3 }, nonEmpty('songs'));
await run('get_program_playlist', { programId: 2024 }, isArray('songs'));
await run('get_episode_playlist', { episodeId: episodeIds[0] ?? 0 }, isArray('songs'));
await run('list_news_programs', {}, nonEmpty('programs'));
await run('get_latest_news_episodes', {}, nonEmpty('episodes'));
await run('get_traffic_messages', { size: 5 }, nonEmpty('messages'));
await run('get_traffic_areas', {}, nonEmpty('areas'));
await run('get_traffic_areas', { latitude: 59.33, longitude: 18.06 }, (d) =>
  d.area?.name === 'Stockholm' ? undefined : `oväntat område: ${d.area?.name}`
);
await run('search_all', { query: 'ekot' }, nonEmpty('programs'));
await run('get_recently_published', { size: 3 }, nonEmpty('shows'));
await run('get_top_stories', {}, isArray('topStories'));
await run('list_extra_broadcasts', {}, isArray('broadcasts'));
await run('list_ondemand_audio_templates', {}, nonEmpty('templates'));
await run('list_live_audio_templates', {}, nonEmpty('templates'));

for (const tool of tools) {
  if (!called.has(tool.name)) report(false, tool.name, 'saknar smoke-test');
}

const { resources } = await client.listResources();
for (const resource of resources) {
  try {
    const result = await client.readResource({ uri: resource.uri });
    JSON.parse(result.contents[0].text);
    report(true, `resource ${resource.uri}`);
  } catch (error) {
    report(false, `resource ${resource.uri}`, error.message);
  }
}

const { prompts } = await client.listPrompts();
for (const prompt of prompts) {
  try {
    const args = Object.fromEntries((prompt.arguments ?? []).filter((a) => a.required).map((a) => [a.name, 'P1']));
    await client.getPrompt({ name: prompt.name, arguments: args });
    report(true, `prompt ${prompt.name}`);
  } catch (error) {
    report(false, `prompt ${prompt.name}`, error.message);
  }
}

await client.close();
console.log(`\n${tools.length} verktyg, ${resources.length} resurser, ${prompts.length} prompts – ${failures} fel`);
process.exit(failures ? 1 : 0);
