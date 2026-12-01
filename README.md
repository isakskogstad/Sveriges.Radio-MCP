<p align="center">
  <img width="586" height="252" alt="SR MCP logo1" src="https://github.com/user-attachments/assets/8d268ee5-5dc1-44bb-9759-3c56722c6530" />
</p>

<p align="center">
  <a href="https://github.com/isakskogstad/Sveriges.Radio-MCP/actions/workflows/ci.yml"><img src="https://github.com/isakskogstad/Sveriges.Radio-MCP/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-2025--11--25-green" alt="MCP-protokoll"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-%E2%89%A5%2022-brightgreen" alt="Node.js 22+"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="README.en.md">English</a>
</p>

---

# Sveriges Radio MCP

Koppla MCP-servern till din AI-assistent och ställ frågor på naturligt språk om program, poddar, direktsändningar, tablåer, låtlistor, nyheter och trafik. Servern hämtar data från [Sveriges Radios öppna API](https://api.sr.se/api/documentation/v2/), som inte längre vidareutvecklas men fortfarande är i drift. Ingen API-nyckel behövs.

**Innehåll:** [Kom igång](#kom-igång) · [Användningsområden](#användningsområden) · [Alla verktyg](#alla-verktyg) · [Egen server över HTTP](#egen-server-över-http) · [Utveckling](#utveckling)

---

## Kom igång

Du behöver [Node.js 22 eller senare](https://nodejs.org). Servern körs lokalt på din dator och startas av din AI-klient – inget konto och ingen nyckel krävs.

### Claude Code

```bash
claude mcp add sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

### Claude Desktop

Öppna **Inställningar → Utvecklare → Redigera konfiguration** och lägg till servern i `claude_desktop_config.json`. Starta sedan om Claude Desktop.

```json
{
  "mcpServers": {
    "sveriges-radio": {
      "command": "npx",
      "args": ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
    }
  }
}
```

### Cursor

Lägg till samma block i `~/.cursor/mcp.json` (eller `.cursor/mcp.json` i ett projekt).

### VS Code

Lägg till i `.vscode/mcp.json`:

```json
{
  "servers": {
    "sveriges-radio": {
      "command": "npx",
      "args": ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
    }
  }
}
```

### Andra klienter

Alla MCP-klienter med stöd för stdio fungerar: kommandot är `npx` med argumenten `-y github:isakskogstad/Sveriges.Radio-MCP`.

> Första starten tar en liten stund eftersom npx hämtar och bygger servern. Därefter används den cachade versionen.

### Alternativ: bygg från källkod

```bash
git clone https://github.com/isakskogstad/Sveriges.Radio-MCP.git
cd Sveriges.Radio-MCP
npm install
npm run build
```

Peka sedan klienten på den byggda filen i stället för npx:

```json
{
  "mcpServers": {
    "sveriges-radio": {
      "command": "node",
      "args": ["/absolut/sökväg/till/Sveriges.Radio-MCP/dist/index.js"]
    }
  }
}
```

### Testa att det fungerar

Fråga din assistent _"Vad sänds på P1 just nu?"_. Du kan också undersöka servern direkt med MCP Inspector:

```bash
npx @modelcontextprotocol/inspector npx -y github:isakskogstad/Sveriges.Radio-MCP
```

---

## Användningsområden

Här är fyra huvudsakliga användningsområden – med exempelfrågor, tillgängliga verktyg och app-idéer:

### 📻 1. Live-radio, nyheter & trafikuppdateringar

Håll koll på vad som händer just nu - perfekt för morgonrutinen.

<details open>
<summary><strong>Exempelfrågor du kan ställa</strong></summary>

> _"Ge mig en morgonöversikt - vad sänds på P1, senaste nyheterna och trafikläget i Stockholm"_
>
> _"Vilka program sänds live just nu?"_
>
> _"Sammanfatta de senaste nyheterna från Ekot"_
>
> _"Vad har hänt i Sverige idag?"_
>
> _"Vad går på P1 ikväll mellan 18-21?"_

</details>

<details>
<summary><strong>Tools</strong></summary>

| Tool                       | Beskrivning                            |
| -------------------------- | -------------------------------------- |
| `get_all_rightnow`         | Vad som spelas på ALLA kanaler just nu |
| `get_channel_rightnow`     | Aktuellt program på en specifik kanal  |
| `list_channels`            | Alla kanaler med ID och direktlänk     |
| `get_channel_schedule`     | Tablå för en kanal och datum           |
| `list_news_programs`       | Översikt av nyhetsprogram              |
| `get_latest_news_episodes` | Senaste nyhetssändningar               |
| `get_traffic_messages`     | Trafikmeddelanden per område           |
| `get_traffic_areas`        | Trafikområden (med GPS-uppslag)        |

</details>

**Bygg en app:** Personlig Radio-Dashboard

<img src="docs/images/1-dashboard.png" alt="Radio Dashboard mockup" width="420">

---

### 🎵 2. Musik, spellistor & statistik

Hitta låtar du hört på radion och utforska musikhistorik.

<details>
<summary><strong>Exempelfrågor du kan ställa</strong></summary>

> _"Vilken låt spelades på P3 för ungefär 20 minuter sedan?"_
>
> _"Visa de senaste 10 låtarna som spelats på P2 Musik"_
>
> _"Vilka artister har spelats mest på P3 idag?"_
>
> _"Vad spelade de i gårdagens Morgonpasset?"_

</details>

<details>
<summary><strong>Tools</strong></summary>

| Tool                    | Beskrivning                                 |
| ----------------------- | ------------------------------------------- |
| `get_playlist_rightnow` | Aktuell låt (föregående, nuvarande, nästa)  |
| `get_channel_playlist`  | Låthistorik för en kanal inom tidsintervall |
| `get_program_playlist`  | Låthistorik för ett program                 |
| `get_episode_playlist`  | Komplett spellista för ett avsnitt          |

_Metadata: titel, artist, kompositör, album, skivbolag, producent, textförfattare, tidsstämplar_

</details>

**Bygg en app:** "Vad var det för låt?" - Musikidentifierare med Spotify-integration

<img src="docs/images/2-music.png" alt="Music identifier mockup" width="420">

---

### 🎧 3. Podcasts, program & sändningar

Hitta nya podcasts, sök i avsnitt och planera ditt lyssnande.

<details>
<summary><strong>Exempelfrågor du kan ställa</strong></summary>

> _"Jag gillar true crime och dokumentärer. Vilka SR-podcasts passar mig?"_
>
> _"Finns det några bra podcasts om svensk historia?"_
>
> _"Rekommendera en podd för min 45-minuters pendling"_
>
> _"Hitta alla avsnitt av Vetenskapsradion som handlar om AI"_
>
> _"Vilka programkategorier finns på Sveriges Radio?"_

</details>

<details>
<summary><strong>Tools</strong></summary>

| Tool                      | Beskrivning                             |
| ------------------------- | --------------------------------------- |
| `search_programs`         | Sök efter program (med relevansranking) |
| `get_program`             | Hämta programdetaljer                   |
| `list_program_categories` | Alla programkategorier                  |
| `list_broadcasts`         | Tillgängliga sändningar (30 dagar)      |
| `list_podfiles`           | Podcastfiler för ett program            |
| `get_podfile`             | Specifik podcastfil med metadata        |
| `list_episodes`           | Lista avsnitt från ett program          |
| `search_episodes`         | Sök bland ett programs avsnitt          |
| `get_episode`             | Specifikt avsnitt med ljudfiler         |
| `get_latest_episode`      | Senaste avsnittet för ett program       |

</details>

**Bygg en app:** Podcast-rekommendationsmotor baserat på dina intressen

<img src="docs/images/3-podcast.png" alt="Podcast finder mockup" width="420">

---

### 🚗 4. Trafikbevakning

Realtidsinfo om trafikstörningar för din pendling.

<details>
<summary><strong>Exempelfrågor du kan ställa</strong></summary>

> _"Finns det några trafikproblem på E4:an just nu?"_
>
> _"Hur är trafikläget i Stockholm?"_
>
> _"Vilka vägar har störningar i Göteborg?"_
>
> _"Ge mig trafikinfo för min pendling Upplands Väsby → Stockholm"_

</details>

<details>
<summary><strong>Tools</strong></summary>

| Tool                   | Beskrivning                     |
| ---------------------- | ------------------------------- |
| `get_traffic_messages` | Trafikmeddelanden per område    |
| `get_traffic_areas`    | Trafikområden (med GPS-uppslag) |

</details>

**Bygg en app:** Trafikvarnings-bot för Slack/Discord som varnar ditt team

<img src="docs/images/4-traffic.png" alt="Traffic bot mockup" width="420">

---

### Kombinera med andra AI-verktyg

| Kombination        | Exempel                                               |
| ------------------ | ----------------------------------------------------- |
| **+ Kalender**     | _"Lägg till Konflikt i min kalender när det sänds"_   |
| **+ Webbsökning**  | _"Sök mer info om artisten som spelas på P3 just nu"_ |
| **+ Anteckningar** | _"Spara länken till senaste P3 Dokumentär"_           |

---

## Alla verktyg

Servern har 30 verktyg, 4 resurser och 6 färdiga prompts. Alla verktyg är skrivskyddade – de hämtar bara data.

| Område    | Verktyg                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Kanaler   | `list_channels`, `get_channel_rightnow`, `get_all_rightnow`, `get_channel_schedule`                                                 |
| Program   | `search_programs`, `get_program`, `list_program_categories`, `list_broadcasts`, `list_podfiles`, `get_podfile`                      |
| Avsnitt   | `list_episodes`, `search_episodes`, `get_episode`, `get_episodes_batch`, `get_latest_episode`, `get_episode_group`                  |
| Musik     | `get_playlist_rightnow`, `get_channel_playlist`, `get_program_playlist`, `get_episode_playlist`                                     |
| Nyheter   | `list_news_programs`, `get_latest_news_episodes`                                                                                    |
| Trafik    | `get_traffic_messages`, `get_traffic_areas`                                                                                         |
| Övrigt    | `search_all`, `get_recently_published`, `get_top_stories`, `list_extra_broadcasts`, `list_live_audio_templates`, `list_ondemand_audio_templates` |

**Resurser:** `sr://api/info`, `sr://channels/all`, `sr://categories/programs`, `sr://audio/quality-guide` – kanal- och kategorilistorna hämtas live så att ID:n alltid stämmer.

**Prompts:** `find-podcast`, `whats-on-now`, `whats-playing-now`, `traffic-nearby`, `news-briefing`, `explore-schedule`.

### Bra att veta

- **Tider** returneras som ISO 8601 i UTC.
- **Avsnittssök:** Sveriges Radio har stängt sitt globala avsnittssök. `search_episodes` söker därför i titel och beskrivning inom ett program i taget (de 500 senaste avsnitten som standard).
- **Programsök:** API:ets eget filter matchar bara exakt, så `search_programs` hämtar hela programlistan och rangordnar träffarna lokalt.
- **Kompakta svar:** bildlänkar och andra sidofält rensas bort för att spara plats i assistentens kontext. Sätt `SR_FULL_RESPONSES=true` om du vill ha API:ets fullständiga svar.
- **Cache:** svar cachas i minnet enligt API:ets egna cachetider (10 sekunder till 10 minuter).

### Miljövariabler

| Variabel            | Standard    | Beskrivning                                                        |
| ------------------- | ----------- | ------------------------------------------------------------------ |
| `SR_API_TIMEOUT_MS` | `10000`     | Tidsgräns per anrop till SR:s API (ms)                             |
| `SR_FULL_RESPONSES` | `false`     | `true` behåller bildlänkar m.m. i svaren                           |
| `PORT`              | `3000`      | Endast HTTP-läge: port                                             |
| `HOST`              | `127.0.0.1` | Endast HTTP-läge: nätverksgränssnitt (`0.0.0.0` vid driftsättning) |
| `MCP_AUTH_TOKEN`    | –           | Endast HTTP-läge: kräv `Authorization: Bearer <token>`             |
| `ALLOWED_HOSTS`     | –           | Endast HTTP-läge: tillåtna `Host`-huvuden, kommaseparerade         |

Miljövariabler för lokal användning anges i klientens konfiguration, till exempel `"env": { "SR_FULL_RESPONSES": "true" }`.

---

## Egen server över HTTP

Vill du nå servern från flera datorer eller från en webbaserad klient kan du köra den som en HTTP-tjänst (Streamable HTTP, tillståndslös). Det finns ingen publik instans – du driftar den själv.

```bash
npm install
npm run build
MCP_AUTH_TOKEN=välj-en-lång-hemlighet npm run start:http
```

- MCP-endpoint: `POST http://localhost:3000/mcp`
- Hälsokontroll: `GET http://localhost:3000/health`

Vid driftsättning hos en molntjänst (t.ex. Railway, Render eller Fly.io): använd byggkommandot `npm run build` och startkommandot `npm run start:http`, och sätt `HOST=0.0.0.0` samt `MCP_AUTH_TOKEN`. Anslut sedan klienten till `https://din-domän/mcp`:

```bash
claude mcp add --transport http sveriges-radio https://din-domän/mcp --header "Authorization: Bearer välj-en-lång-hemlighet"
```

Utan `MCP_AUTH_TOKEN` är servern öppen för alla som når adressen. Den exponerar bara publik data, men en hemlighet skyddar mot missbruk av din instans.

---

## Utveckling

```bash
npm run dev          # stdio-server med tsx
npm run dev:http     # HTTP-server med tsx
npm run typecheck    # typkontroll
npm test             # enhetstester (mockat API)
npm run smoke        # anropar alla verktyg mot SR:s riktiga API (kräver npm run build)
```

Projektstruktur:

```
src/
  index.ts        stdio-ingång
  http.ts         HTTP-ingång (Streamable HTTP)
  server.ts       registrerar verktyg, resurser och prompts
  tools/          verktygen, ett område per fil
  resources/      resurser
  prompts/        prompts
  lib/            API-klient, sökrankning, felhantering
```

Ett schemalagt GitHub Actions-jobb kör `npm run smoke` varje vecka för att upptäcka om Sveriges Radio ändrar eller stänger API-metoder.

---

## Licens

[MIT](LICENSE) © Isak Skogstad. Projektet är fristående från Sveriges Radio. Data och ljud tillhör Sveriges Radio och omfattas av [API-villkoren](https://www.sverigesradio.se/artikel/api-villkor).

- [Dokumentation för SR:s API](https://api.sr.se/api/documentation/v2/)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Ändringslogg](CHANGELOG.md)
