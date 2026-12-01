/**
 * Playlist tools: songs played on channels, in programs and in episodes
 */

import { z } from 'zod';
import { srClient } from '../lib/sr-client.js';
import { channelId, dateTime, defineTool, page, programId, size } from '../lib/tool-utils.js';

const startDateTime = dateTime.optional().describe('Start (YYYY-MM-DD eller YYYY-MM-DDTHH:MM:SS). Default: idag');
const endDateTime = dateTime.optional().describe('Slut (YYYY-MM-DD eller YYYY-MM-DDTHH:MM:SS). Default: start + 1 dygn');

export const playlistTools = [
  defineTool({
    name: 'get_playlist_rightnow',
    title: 'Låt som spelas just nu',
    description:
      'Visa vilken låt som spelas JUST NU på en kanal, samt föregående och nästa låt, med titel, artist, kompositör, album och skivbolag. Fälten är null när ingen musik spelas.',
    schema: z.object({ channelId }),
    handler: async ({ channelId }) => {
      const response = await srClient.fetch('playlists/rightnow', { channelid: channelId });
      const playlist = response.playlist ?? {};
      return {
        channel: playlist.channel ?? null,
        previousSong: playlist.previoussong ?? null,
        currentSong: playlist.song ?? null,
        nextSong: playlist.nextsong ?? null,
        timestamp: new Date().toISOString(),
      };
    },
  }),

  defineTool({
    name: 'get_channel_playlist',
    title: 'Låtlista för en kanal',
    description:
      'Lista låtar som spelats på en kanal under ett tidsintervall (nyast först), med titel, artist, kompositör, album, skivbolag och tidsstämplar.',
    schema: z.object({ channelId, startDateTime, endDateTime, page, size }),
    handler: async ({ channelId, startDateTime, endDateTime, page, size }) => {
      const response = await srClient.fetch('playlists/getplaylistbychannelid', {
        id: channelId,
        startdatetime: startDateTime,
        enddatetime: endDateTime,
        page,
        size,
      });
      return { channelId, songs: response.song ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_program_playlist',
    title: 'Låtlista för ett program',
    description: 'Lista låtar som spelats i ett program under ett tidsintervall, med fullständig låtinformation.',
    schema: z.object({ programId, startDateTime, endDateTime, page, size }),
    handler: async ({ programId, startDateTime, endDateTime, page, size }) => {
      const response = await srClient.fetch('playlists/getplaylistbyprogramid', {
        id: programId,
        startdatetime: startDateTime,
        enddatetime: endDateTime,
        page,
        size,
      });
      return { programId, songs: response.song ?? [], pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_episode_playlist',
    title: 'Låtlista för ett avsnitt',
    description: 'Lista alla låtar som spelades i ett visst avsnitt, med fullständig låtinformation och tidsstämplar.',
    schema: z.object({
      episodeId: z.number().int().describe('Avsnitts-ID'),
    }),
    handler: async ({ episodeId }) => {
      const response = await srClient.fetch('playlists/getplaylistbyepisodeid', { id: episodeId });
      return { episodeId, songs: response.song ?? [] };
    },
  }),
];
