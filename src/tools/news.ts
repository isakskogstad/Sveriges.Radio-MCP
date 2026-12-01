/**
 * News tools: news programs and their latest episodes
 */

import { z } from 'zod';
import { srClient } from '../lib/sr-client.js';
import { audioQuality, defineTool } from '../lib/tool-utils.js';

export const newsTools = [
  defineTool({
    name: 'list_news_programs',
    title: 'Lista nyhetsprogram',
    description:
      'Lista Sveriges Radios nyhetsprogram (Ekot, Ekonomiekot, Kulturnytt, lokala P4-nyheter m.fl.) med program-ID och kanal.',
    schema: z.object({}),
    handler: async () => {
      const response = await srClient.fetch('news');
      const programs = (response.programs ?? []).map((program: any) => ({
        id: program.id,
        name: program.name,
        description: program.description,
        channel: program.channel,
        programurl: program.programurl,
        hasondemand: program.hasondemand,
        haspod: program.haspod,
      }));
      return { programs, count: programs.length };
    },
  }),

  defineTool({
    name: 'get_latest_news_episodes',
    title: 'Senaste nyhetssändningarna',
    description:
      'Hämta de senaste nyhetssändningarna (högst ett dygn gamla) från alla nyhetsprogram, med beskrivning och ljudlänkar. Bra utgångspunkt för en nyhetsöversikt.',
    schema: z.object({ audioQuality }),
    handler: async ({ audioQuality }) => {
      const response = await srClient.fetch('news/episodes', { audioquality: audioQuality });
      const episodes = response.episodes ?? [];
      return { episodes, count: episodes.length, timestamp: new Date().toISOString() };
    },
  }),
];
