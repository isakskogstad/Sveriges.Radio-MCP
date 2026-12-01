/**
 * MCP resources: reference data for Sveriges Radio.
 * Channel and category lists are fetched live so IDs are always correct.
 */

import { SR_API_BASE, SR_API_DOCS } from '../constants.js';
import { srClient } from '../lib/sr-client.js';

export interface ResourceDefinition {
  name: string;
  uri: string;
  title: string;
  description: string;
  read: () => Promise<unknown>;
}

export const allResources: ResourceDefinition[] = [
  {
    name: 'api-info',
    uri: 'sr://api/info',
    title: 'Om Sveriges Radios öppna API',
    description: 'Bas-URL, dokumentation, villkor och begränsningar för Sveriges Radios öppna API',
    read: async () => ({
      name: 'Sveriges Radios öppna API',
      version: 'v2',
      baseUrl: SR_API_BASE,
      documentation: SR_API_DOCS,
      terms: 'https://www.sverigesradio.se/artikel/api-villkor',
      authentication: 'Ingen (publikt API)',
      status:
        'API:et vidareutvecklas inte längre av Sveriges Radio men är i drift. Enskilda metoder kan stängas utan förvarning.',
      knownLimitations: [
        'Det globala avsnittssöket (episodes/search) är avstängt – search_episodes söker i stället inom ett program.',
        'Tablå per program (scheduledepisodes?programid=) ger inga träffar – använd get_channel_schedule.',
        'Programfiltret i API:et matchar bara exakt – search_programs rangordnar därför träffar lokalt.',
      ],
      dates: 'Alla tidsstämplar returneras som ISO 8601 i UTC. Svensk tid är UTC+1 (vintertid) eller UTC+2 (sommartid).',
      caching: 'Svar cachas i minnet enligt API:ets Cache-Control-huvuden (10 sekunder till 10 minuter).',
    }),
  },
  {
    name: 'channels',
    uri: 'sr://channels/all',
    title: 'Alla kanaler',
    description: 'Aktuell lista över alla kanaler med ID, namn och kanaltyp (hämtas live)',
    read: async () => {
      const response = await srClient.fetch('channels', { pagination: false });
      const channels = (response.channels ?? []).map((channel: any) => ({
        id: channel.id,
        name: channel.name,
        type: channel.channeltype,
        tagline: channel.tagline,
      }));
      return { channels, count: channels.length };
    },
  },
  {
    name: 'program-categories',
    uri: 'sr://categories/programs',
    title: 'Programkategorier',
    description: 'Aktuell lista över programkategorier med ID (hämtas live). Används som programCategoryId i search_programs',
    read: async () => {
      const response = await srClient.fetch('programcategories', { pagination: false });
      const categories = response.programcategories ?? [];
      return { categories, count: categories.length };
    },
  },
  {
    name: 'audio-guide',
    uri: 'sr://audio/quality-guide',
    title: 'Guide till ljudlänkar',
    description: 'Hur ljudkvalitet och de olika typerna av ljudlänkar i API-svaren fungerar',
    read: async () => ({
      audioQuality: {
        parameter: 'audioQuality',
        values: ['hi', 'normal', 'low'],
        default: 'hi',
        note: 'Styr vilken kvalitet ljudlänkarna i svaret pekar på.',
      },
      liveAudio: {
        field: 'channel.liveaudio.url',
        description: 'Direktsänd ljudström (MP3) för en kanal. Finns i svaret från list_channels.',
      },
      onDemand: {
        listenpodfile: 'Poddfil för lyssning/strömning.',
        downloadpodfile: 'Poddfil för nedladdning.',
        broadcast:
          'Hel sändning med musik. Tillgänglig i 30 dagar efter sändning; kan vara uppdelad i flera filer (broadcastfiles).',
      },
      templates: 'URL-mallar för alla tillgängliga format hämtas med list_live_audio_templates och list_ondemand_audio_templates.',
    }),
  },
];
