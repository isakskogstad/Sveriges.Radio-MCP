/**
 * Episode tools: list, search, fetch and groups
 */

import { z } from 'zod';
import { rankByRelevance } from '../lib/search.js';
import { srClient } from '../lib/sr-client.js';
import { audioQuality, date, defineTool, page, programId, size } from '../lib/tool-utils.js';

const SCAN_PAGE_SIZE = 500;
const episodeId = z.number().int().describe('Avsnitts-ID (från list_episodes eller search_episodes)');

export const episodeTools = [
  defineTool({
    name: 'list_episodes',
    title: 'Lista avsnitt',
    description:
      'Lista avsnitt för ett program, nyast först, med beskrivning och ljudlänkar. Kan avgränsas till ett datumintervall.',
    schema: z.object({
      programId,
      fromDate: date.optional().describe('Från och med datum (YYYY-MM-DD)'),
      toDate: date.optional().describe('Till datum (YYYY-MM-DD)'),
      audioQuality,
      page,
      size,
    }),
    handler: async ({ programId, fromDate, toDate, audioQuality, page, size }) => {
      const response = await srClient.fetch('episodes/index', {
        programid: programId,
        fromdate: fromDate,
        todate: toDate,
        audioquality: audioQuality,
        page,
        size,
      });
      return { episodes: response.episodes ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'search_episodes',
    title: 'Sök avsnitt i ett program',
    description:
      'Sök bland ett programs avsnitt efter ord i titel och beskrivning. Sveriges Radio har stängt sitt globala avsnittssök, så sökningen görs inom ett program i taget: hitta först programmet med search_programs. De senaste avsnitten (maxScan stycken) söks igenom; avgränsa med fromDate/toDate för att söka i äldre material.',
    schema: z.object({
      programId,
      query: z.string().min(1).describe('Sökord (alla ord måste finnas i titel eller beskrivning)'),
      fromDate: date.optional().describe('Sök bara avsnitt från och med detta datum (YYYY-MM-DD)'),
      toDate: date.optional().describe('Sök bara avsnitt till detta datum (YYYY-MM-DD)'),
      maxScan: z
        .number()
        .int()
        .min(1)
        .max(3000)
        .optional()
        .describe('Hur många av de senaste avsnitten som söks igenom (default: 500)'),
      audioQuality,
      size,
    }),
    handler: async ({ programId, query, fromDate, toDate, maxScan = 500, audioQuality, size = 10 }) => {
      const scanned: any[] = [];
      let totalEpisodes = 0;

      for (let page = 1; scanned.length < maxScan; page++) {
        const response = await srClient.fetch('episodes/index', {
          programid: programId,
          fromdate: fromDate,
          todate: toDate,
          audioquality: audioQuality,
          page,
          size: Math.min(SCAN_PAGE_SIZE, maxScan - scanned.length),
        });
        const episodes: any[] = response.episodes ?? [];
        scanned.push(...episodes);
        totalEpisodes = response.pagination?.totalhits ?? scanned.length;
        if (episodes.length === 0 || page >= (response.pagination?.totalpages ?? 1)) break;
      }

      const matches = rankByRelevance(
        scanned,
        query,
        (episode) => episode.title,
        (episode) => episode.description
      );

      return {
        episodes: matches.slice(0, size),
        totalMatches: matches.length,
        scannedEpisodes: scanned.length,
        totalEpisodes,
        note:
          scanned.length < totalEpisodes
            ? `Endast de ${scanned.length} senaste av ${totalEpisodes} avsnitt söktes igenom. Öka maxScan eller använd fromDate/toDate för att söka i äldre avsnitt.`
            : undefined,
      };
    },
  }),

  defineTool({
    name: 'get_episode',
    title: 'Hämta avsnitt',
    description:
      'Hämta ett avsnitt med fullständig information: beskrivning, publiceringsdatum och ljudfiler för lyssning (listenpodfile), nedladdning (downloadpodfile) och hel sändning (broadcast).',
    schema: z.object({ episodeId, audioQuality }),
    handler: async ({ episodeId, audioQuality }) => {
      const response = await srClient.fetch('episodes/get', { id: episodeId, audioquality: audioQuality });
      return { episode: response.episode };
    },
  }),

  defineTool({
    name: 'get_episodes_batch',
    title: 'Hämta flera avsnitt',
    description: 'Hämta flera avsnitt i ett enda anrop utifrån en lista med avsnitts-ID:n.',
    schema: z.object({
      episodeIds: z.array(z.number().int()).min(1).max(50).describe('Lista med avsnitts-ID:n (max 50)'),
      audioQuality,
    }),
    handler: async ({ episodeIds, audioQuality }) => {
      const response = await srClient.fetch('episodes/getlist', {
        ids: episodeIds.join(','),
        audioquality: audioQuality,
        pagination: false,
      });
      return { episodes: response.episodes ?? [] };
    },
  }),

  defineTool({
    name: 'get_latest_episode',
    title: 'Hämta senaste avsnittet',
    description: 'Hämta det senast publicerade avsnittet för ett program, med ljudlänkar.',
    schema: z.object({ programId, audioQuality }),
    handler: async ({ programId, audioQuality }) => {
      const response = await srClient.fetch('episodes/getlatest', {
        programid: programId,
        audioquality: audioQuality,
      });
      return { episode: response.episode };
    },
  }),

  defineTool({
    name: 'get_episode_group',
    title: 'Hämta avsnittsgrupp',
    description:
      'Hämta en avsnittsgrupp (en redaktionellt sammanställd samling av avsnitt, t.ex. en serie eller ett tema) med dess avsnitt.',
    schema: z.object({
      groupId: z.number().int().describe('Avsnittsgruppens ID'),
      page,
      size,
    }),
    handler: async ({ groupId, page, size }) => {
      const response = await srClient.fetch('episodes/group', { id: groupId, page, size });
      return { group: response.episodegroup ?? null, pagination: response.pagination };
    },
  }),
];
