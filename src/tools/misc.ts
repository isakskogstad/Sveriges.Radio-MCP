/**
 * Miscellaneous tools: combined search, recently published, top stories,
 * extra broadcasts and audio URL templates
 */

import { z } from 'zod';
import { rankByRelevance } from '../lib/search.js';
import { srClient } from '../lib/sr-client.js';
import { audioQuality, date, defineTool, page, size } from '../lib/tool-utils.js';

export const miscTools = [
  defineTool({
    name: 'search_all',
    title: 'Sök program och kanaler',
    description:
      'Sök samtidigt bland program och kanaler efter namn och beskrivning. Använd search_episodes för att sedan söka bland avsnitten i ett hittat program.',
    schema: z.object({
      query: z.string().min(1).describe('Sökord'),
      limit: z.number().int().min(1).max(50).optional().describe('Max antal träffar per kategori (default: 10)'),
    }),
    handler: async ({ query, limit = 10 }) => {
      const [programsResponse, channelsResponse] = await Promise.all([
        srClient.fetch('programs', { pagination: false, isarchived: false }),
        srClient.fetch('channels', { pagination: false }),
      ]);
      const programs = rankByRelevance<any>(
        programsResponse.programs ?? [],
        query,
        (program) => program.name,
        (program) => program.description
      );
      const channels = rankByRelevance<any>(
        channelsResponse.channels ?? [],
        query,
        (channel) => channel.name,
        (channel) => channel.tagline
      );
      return {
        query,
        programs: programs.slice(0, limit),
        channels: channels.slice(0, limit),
        totalHits: { programs: programs.length, channels: channels.length },
      };
    },
  }),

  defineTool({
    name: 'get_recently_published',
    title: 'Senast publicerat',
    description: 'Hämta de senast publicerade sändningarna och poddavsnitten från hela Sveriges Radio.',
    schema: z.object({ audioQuality, page, size }),
    handler: async ({ audioQuality, page, size }) => {
      const response = await srClient.fetch('lastpublished', { audioquality: audioQuality, page, size });
      return { shows: response.shows ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_top_stories',
    title: 'Toppuffar',
    description:
      'Hämta redaktionellt utvalda toppuffar, antingen från Sveriges Radios förstasida eller för ett visst program. Listan kan vara tom.',
    schema: z.object({
      programId: z.number().int().optional().describe('Program-ID. Utelämna för Sveriges Radios förstasida'),
    }),
    handler: async ({ programId }) => {
      const response = await srClient.fetch('topstories', { programid: programId });
      return { topStories: response.shows ?? response.topstories ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'list_extra_broadcasts',
    title: 'Lista extrasändningar',
    description:
      'Lista kommande extrasändningar (t.ex. sport och särskilda evenemang) i Sveriges Radios extrakanaler. Listan är tom när inga extrasändningar är planerade.',
    schema: z.object({
      date: date.optional().describe('Endast sändningar detta datum (YYYY-MM-DD)'),
      sort: z.enum(['localstarttime', 'channel']).optional().describe('Sortera på starttid eller kanal'),
      page,
      size,
    }),
    handler: async ({ date, sort, page, size }) => {
      const response = await srClient.fetch('extra/broadcasts', { date, sort, page, size });
      return { broadcasts: response.broadcasts ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'list_ondemand_audio_templates',
    title: 'URL-mallar för efterhandslyssning',
    description:
      'Hämta URL-mallarna för ljud i efterhand. Platshållare: [audioId] = ljudets ID, [quality] = hi/normal/low. Mallens id används som ondemandaudiotemplateid i SR:s API.',
    schema: z.object({}),
    handler: async () => {
      const response = await srClient.fetch('audiourltemplates/ondemandaudiotypes');
      return { templates: response.urltemplates ?? [] };
    },
  }),

  defineTool({
    name: 'list_live_audio_templates',
    title: 'URL-mallar för direktsändning',
    description:
      'Hämta URL-mallarna för direktsänt ljud. Platshållare: [channelid] = kanal-ID, [quality] = hi/normal/low. Mallens id används som liveaudiotemplateid i SR:s API.',
    schema: z.object({}),
    handler: async () => {
      const response = await srClient.fetch('audiourltemplates/liveaudiotypes');
      return { templates: response.urltemplates ?? [] };
    },
  }),
];
