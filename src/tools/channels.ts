/**
 * Channel tools: channel list and what is on air right now
 */

import { z } from 'zod';
import { srClient } from '../lib/sr-client.js';
import { audioQuality, channelId, defineTool, page, size } from '../lib/tool-utils.js';

const CHANNEL_TYPES = ['Rikskanal', 'Lokal kanal', 'Minoritet och språk', 'Fler kanaler', 'Extrakanaler'] as const;

export const channelTools = [
  defineTool({
    name: 'list_channels',
    title: 'Lista kanaler',
    description:
      'Lista Sveriges Radios kanaler (P1, P2, P3, lokala P4-kanaler, webbkanaler) med kanal-ID, beskrivning och länk till direktsändning. Returnerar alla kanaler om inte page/size anges. Ange channelId för att hämta en enda kanal.',
    schema: z.object({
      channelId: channelId.optional().describe('Hämta endast denna kanal'),
      channelType: z.enum(CHANNEL_TYPES).optional().describe('Filtrera på kanaltyp'),
      audioQuality,
      page,
      size,
    }),
    handler: async ({ channelId, channelType, audioQuality, page, size }) => {
      if (channelId !== undefined) {
        const response = await srClient.fetch(`channels/${channelId}`, { audioquality: audioQuality });
        return { channel: response.channel };
      }

      const paginate = page !== undefined || size !== undefined;
      const response = await srClient.fetch('channels', {
        audioquality: audioQuality,
        filter: channelType ? 'channel.channeltype' : undefined,
        filtervalue: channelType,
        pagination: paginate,
        page,
        size,
      });
      const channels = response.channels ?? [];
      return { channels, count: channels.length, pagination: response.pagination };
    },
  }),

  defineTool({
    name: 'get_channel_rightnow',
    title: 'Just nu på en kanal',
    description:
      'Visa vad som sänds JUST NU på en kanal: föregående, pågående och nästa program med start- och sluttider (UTC).',
    schema: z.object({ channelId }),
    handler: async ({ channelId }) => {
      const response = await srClient.fetch('scheduledepisodes/rightnow', { channelid: channelId });
      return { channel: response.channel ?? null, timestamp: new Date().toISOString() };
    },
  }),

  defineTool({
    name: 'get_all_rightnow',
    title: 'Just nu på alla kanaler',
    description:
      'Översikt över vad som sänds JUST NU på alla Sveriges Radios kanaler: pågående och nästa program per kanal. Kanaler utan sändning utelämnas. Använd get_channel_rightnow för även föregående program på en viss kanal.',
    schema: z.object({
      sortByName: z.boolean().optional().describe('Sortera kanalerna i bokstavsordning'),
    }),
    handler: async ({ sortByName }) => {
      const response = await srClient.fetch('scheduledepisodes/rightnow', {
        pagination: false,
        sort: sortByName ? 'channel.name' : undefined,
      });
      const channels = (response.channels ?? [])
        .filter((channel: any) => channel.currentscheduledepisode || channel.nextscheduledepisode)
        .map(({ previousscheduledepisode: _previous, ...channel }: any) => channel);
      return { channels, count: channels.length, timestamp: new Date().toISOString() };
    },
  }),
];
