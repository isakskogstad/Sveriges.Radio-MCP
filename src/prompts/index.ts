/**
 * MCP prompts: ready-made workflows for common questions
 */

import { z } from 'zod';

export interface PromptDefinition {
  name: string;
  title: string;
  description: string;
  argsSchema: Record<string, z.ZodType<string | undefined>>;
  build: (args: Record<string, string | undefined>) => string;
}

export const allPrompts: PromptDefinition[] = [
  {
    name: 'find-podcast',
    title: 'Hitta en podd',
    description: 'Hitta poddar och program från Sveriges Radio utifrån ämne eller intresse',
    argsSchema: {
      topic: z.string().describe('Ämne eller intresse, t.ex. "historia", "true crime", "politik"'),
      limit: z.string().optional().describe('Max antal förslag (default: 5)'),
    },
    build: ({ topic, limit = '5' }) => `Jag letar efter poddar om "${topic}" från Sveriges Radio.

1. Anropa search_programs med query="${topic}" och hasOnDemand=true. Om det ger få träffar: anropa list_program_categories och sök igen med ett passande programCategoryId.
2. Anropa get_latest_episode för de mest relevanta programmen.
3. Presentera högst ${limit} förslag. Ange för varje: programnamn och kanal, en kort beskrivning, senaste avsnittets titel och publiceringsdatum samt lyssningslänk (listenpodfile.url eller url).`,
  },
  {
    name: 'whats-on-now',
    title: 'Vad sänds just nu?',
    description: 'Se vad som sänds just nu på en kanal eller på alla kanaler',
    argsSchema: {
      channel: z.string().optional().describe('Kanal, t.ex. "P1" eller "P4 Stockholm". Utelämna för alla kanaler'),
    },
    build: ({ channel }) =>
      channel
        ? `Vad sänds just nu på ${channel}?

1. Anropa list_channels och hitta kanal-ID för ${channel}.
2. Anropa get_channel_rightnow med det kanal-ID:t.
3. Om det är en musikkanal: anropa även get_playlist_rightnow.

Presentera pågående program med start- och sluttid i svensk tid, vad som sändes före och vad som kommer härnäst, samt länk till direktsändningen (liveaudio.url från list_channels).`
        : `Ge mig en översikt över vad som sänds just nu på Sveriges Radio.

Anropa get_all_rightnow. Presentera rikskanalerna (P1, P2, P3) först och därefter övriga kanaler, med pågående program och tider i svensk tid.`,
  },
  {
    name: 'whats-playing-now',
    title: 'Vilken låt spelas?',
    description: 'Visa vilken låt som spelas just nu på en kanal',
    argsSchema: {
      channel: z.string().describe('Kanal, t.ex. "P2", "P3" eller "P4 Göteborg"'),
    },
    build: ({ channel }) => `Vilken låt spelas just nu på ${channel}?

1. Anropa list_channels och hitta kanal-ID för ${channel}.
2. Anropa get_playlist_rightnow med det kanal-ID:t.

Presentera nuvarande låt (titel, artist, kompositör, album, skivbolag) samt föregående och nästa låt om de finns. Om ingen låt spelas just nu: anropa get_channel_rightnow och berätta vilket program som sänds i stället.`,
  },
  {
    name: 'traffic-nearby',
    title: 'Trafikläget',
    description: 'Kolla trafikläget i ett område: olyckor, köer, vägarbeten och störningar',
    argsSchema: {
      location: z.string().describe('Plats eller område, t.ex. "Stockholm", "Göteborg", "E4 vid Uppsala"'),
    },
    build: ({ location }) => `Hur är trafikläget för ${location}?

1. Anropa get_traffic_areas och välj det trafikområde som bäst motsvarar "${location}".
2. Anropa get_traffic_messages med trafficAreaName satt till områdets namn och size=50.

Sammanfatta läget och gruppera meddelandena på vägtrafik, kollektivtrafik, planerade störningar och övrigt. Börja med de allvarligaste (lägst priority) och lyft särskilt fram det som rör "${location}".`,
  },
  {
    name: 'news-briefing',
    title: 'Nyhetsöversikt',
    description: 'Få en sammanfattning av de senaste nyheterna från Sveriges Radio',
    argsSchema: {
      program: z.string().optional().describe('Nyhetsprogram, t.ex. "Ekot", "Ekonomiekot", "Kulturnytt". Utelämna för alla'),
    },
    build: ({ program }) =>
      program
        ? `Ge mig de senaste nyheterna från ${program}.

1. Anropa list_news_programs och hitta program-ID för ${program}.
2. Anropa list_episodes med det program-ID:t och size=5.

Sammanfatta innehållet i de senaste sändningarna med publiceringstid i svensk tid och lyssningslänk.`
        : `Ge mig en översikt över de senaste nyheterna från Sveriges Radio.

Anropa get_latest_news_episodes. Sammanfatta riksnyheterna först (Ekot, Ekonomiekot, Kulturnytt, Vetenskapsradion) och därefter kort de lokala nyheterna, med publiceringstid i svensk tid och lyssningslänkar.`,
  },
  {
    name: 'explore-schedule',
    title: 'Utforska tablån',
    description: 'Visa tablån för en kanal en viss dag',
    argsSchema: {
      channel: z.string().describe('Kanal, t.ex. "P1" eller "P4 Stockholm"'),
      date: z.string().optional().describe('Datum (YYYY-MM-DD). Utelämna för idag'),
    },
    build: ({ channel, date }) => `Visa tablån för ${channel} ${date ? `den ${date}` : 'idag'}.

1. Anropa list_channels och hitta kanal-ID för ${channel}.
2. Anropa get_channel_schedule med det kanal-ID:t${date ? ` och date="${date}"` : ''}.

Presentera tablån kronologiskt med tider i svensk tid, programnamn och en kort beskrivning. Slå ihop återkommande korta inslag (t.ex. nyheter varje timme) så att tablån blir överskådlig.`,
  },
];
