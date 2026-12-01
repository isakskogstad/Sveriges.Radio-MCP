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

Låt din AI-assistent svara på frågor om Sveriges Radio: vad som sänds just nu, tablåer, program och poddar, vilken låt som spelas, senaste nyheterna och trafikläget.

Det här är en **MCP-server** – ett litet tilläggsprogram som ger assistenten tillgång till [Sveriges Radios öppna API](https://api.sr.se/api/documentation/v2/index.html). Du installerar den en gång, sedan frågar du som vanligt:

> _"Vad sänds på P1 just nu?"_ · _"Vilken låt spelades nyss på P3?"_ · _"Hur är trafikläget i Göteborg?"_

- **Gratis och utan konto** – ingen API-nyckel behövs.
- **Två sätt att ansluta** – en publik server utan installation, eller lokalt på din egen dator.
- **Läser bara** – servern hämtar publik information och kan inte ändra något.

**Innehåll:** [Publik server](#snabbast-anslut-till-den-publika-servern) · [Lokal installation](#innan-du-börjar-lokal-installation) · [Claude Code](#kom-igång-med-claude-code) · [Codex](#kom-igång-med-codex) · [Andra klienter](#andra-klienter) · [Vad kan jag fråga om?](#vad-kan-jag-fråga-om) · [Alla verktyg](#alla-verktyg) · [Felsökning](#felsökning) · [Nytt i version 2](#nytt-i-version-2)

---

## Snabbast: anslut till den publika servern

Vill du inte installera något finns en publik instans du kan ansluta till direkt:

```text
https://sveriges-radio-mcp.onrender.com/mcp
```

Ingen inloggning eller nyckel behövs.

| Klient                          | Så ansluter du                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Claude Code**                 | `claude mcp add --transport http --scope user sveriges-radio https://sveriges-radio-mcp.onrender.com/mcp` |
| **Codex**                       | `codex mcp add sveriges-radio --url https://sveriges-radio-mcp.onrender.com/mcp`                          |
| **Claude (webb och skrivbord)** | Lägg till en anpassad connector i inställningarna för connectors och klistra in adressen                  |
| **ChatGPT**                     | Lägg till en egen connector/app i inställningarna (kräver utvecklarläge), utan autentisering              |

Bra att veta:

- Servern körs på en gratisnivå och **somnar efter 15 minuter utan trafik**. Första anropet därefter kan ta upp till en minut – försök igen om det första misslyckas.
- Den är begränsad till 60 anrop per minut och IP-adress och drivs utan garantier. Använder du servern mycket är den lokala installationen nedan snabbare och stabilare.

---

## Innan du börjar (lokal installation)

Du behöver **Node.js 22 eller senare**. Kontrollera i terminalen:

```bash
node --version
```

Visas `v22` eller högre är du klar. Annars: installera den senaste LTS-versionen från [nodejs.org](https://nodejs.org) och öppna ett nytt terminalfönster.

Följ sedan guiden för det verktyg du använder. Varje guide tar ungefär en minut.

---

## Kom igång med Claude Code

### Steg 1 – Lägg till servern

Kör i terminalen (inte inne i en Claude Code-session):

```bash
claude mcp add --scope user sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

Så läser du kommandot:

| Del                                             | Betydelse                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `--scope user`                                  | Servern blir tillgänglig i alla dina projekt (se [räckvidd](#räckvidd-var-ska-servern-gälla)) |
| `sveriges-radio`                                | Namnet du ger servern                                                                         |
| `--`                                            | Allt efter detta är kommandot som startar servern                                             |
| `npx -y github:isakskogstad/Sveriges.Radio-MCP` | Hämtar och startar servern direkt från GitHub                                                 |

### Steg 2 – Kontrollera anslutningen

```bash
claude mcp list
```

Du ska se `sveriges-radio` med status `✔ Connected`. Första gången kan det ta några sekunder, eftersom servern hämtas och byggs.

### Steg 3 – Ställ en fråga

Starta Claude Code med `claude` och skriv till exempel:

```text
Vad sänds på P1 just nu?
```

Första gången ett verktyg används frågar Claude Code om lov. Godkänn – alla verktyg i den här servern är skrivskyddade.

Skriv `/mcp` i sessionen när du vill se serverns status och vilka verktyg den erbjuder.

### Mer du kan göra i Claude Code

**Färdiga prompts.** Servern har sex färdiga arbetsflöden. Skriv `/` och börja skriva `sveriges-radio`, eller ange dem direkt:

```text
/mcp__sveriges-radio__news-briefing
/mcp__sveriges-radio__whats-on-now P3
/mcp__sveriges-radio__traffic-nearby Stockholm
```

**Resurser.** Skriv `@` för att bifoga referensdata, till exempel `@sveriges-radio:sr://channels/all` för hela kanallistan.

#### Räckvidd: var ska servern gälla?

| Flagga            | Gäller                                          | Sparas i                   |
| ----------------- | ----------------------------------------------- | -------------------------- |
| `--scope local`   | Bara du, bara det aktuella projektet (standard) | `~/.claude.json`           |
| `--scope user`    | Bara du, alla projekt                           | `~/.claude.json`           |
| `--scope project` | Alla som arbetar i projektet                    | `.mcp.json` i projektroten |

**Dela med teamet.** Med `--scope project` skapas filen `.mcp.json`, som du kan checka in. Kollegor får då en fråga om att godkänna servern nästa gång de startar Claude Code i projektet:

```json
{
  "mcpServers": {
    "sveriges-radio": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
    }
  }
}
```

**Hantera servern:**

```bash
claude mcp get sveriges-radio      # visa detaljer och status
claude mcp remove sveriges-radio   # ta bort servern
```

---

## Kom igång med Codex

Codex CLI, Codex i IDE:n och skrivbordsappen delar samma MCP-inställningar – du behöver bara lägga till servern en gång.

### Steg 1 – Lägg till servern

```bash
codex mcp add sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

Codex svarar `Added global MCP server 'sveriges-radio'.` Namnet kommer först, och allt efter `--` är kommandot som startar servern.

### Steg 2 – Kontrollera att den finns med

```bash
codex mcp list
```

Du ska se `sveriges-radio` med status `enabled`.

### Steg 3 – Ställ en fråga

Starta Codex med `codex` och skriv till exempel:

```text
Vilken låt spelas på P3 just nu?
```

Skriv `/mcp` i Codex för att se vilka MCP-servrar som är aktiva.

### Alternativ: redigera konfigurationsfilen

Kommandot i steg 1 skriver till `~/.codex/config.toml`. Du kan lika gärna lägga in servern där själv:

```toml
[mcp_servers.sveriges-radio]
command = "npx"
args = ["-y", "github:isakskogstad/Sveriges.Radio-MCP"]
startup_timeout_sec = 30
```

`startup_timeout_sec` är valfri men rekommenderas: Codex väntar annars bara 10 sekunder på att servern ska starta, och den allra första starten (när servern hämtas och byggs) kan ta längre tid på en långsam uppkoppling.

Vill du bara ha servern i ett visst projekt lägger du samma block i `.codex/config.toml` i projektmappen. Codex läser den filen när projektet är markerat som betrott.

### Alternativ: lägg till via appen eller IDE-tillägget

- **Skrivbordsappen:** Settings → MCP servers → Add server
- **IDE-tillägget:** kugghjulet → MCP servers → Add server

Välj **STDIO**, ange kommandot `npx` med argumenten `-y` och `github:isakskogstad/Sveriges.Radio-MCP`, spara och starta om.

**Hantera servern:**

```bash
codex mcp get sveriges-radio      # visa detaljer
codex mcp remove sveriges-radio   # ta bort servern
```

---

## Andra klienter

Servern fungerar i alla MCP-klienter som kan starta ett lokalt program (stdio). Kommandot är alltid `npx` med argumenten `-y github:isakskogstad/Sveriges.Radio-MCP`.

<details>
<summary><strong>Claude Desktop</strong></summary>

Öppna **Inställningar → Utvecklare → Redigera konfiguration**, lägg till blocket nedan i `claude_desktop_config.json` och starta om appen.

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

</details>

<details>
<summary><strong>Cursor</strong></summary>

Lägg till samma block som för Claude Desktop i `~/.cursor/mcp.json` (alla projekt) eller `.cursor/mcp.json` (ett projekt).

</details>

<details>
<summary><strong>VS Code</strong></summary>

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

</details>

<details>
<summary><strong>Bygg från källkod i stället för npx</strong></summary>

```bash
git clone https://github.com/isakskogstad/Sveriges.Radio-MCP.git
cd Sveriges.Radio-MCP
npm install
npm run build
```

Använd sedan kommandot `node` med argumentet `/absolut/sökväg/till/Sveriges.Radio-MCP/dist/index.js` i stället för npx, till exempel:

```bash
claude mcp add --scope user sveriges-radio -- node /absolut/sökväg/till/Sveriges.Radio-MCP/dist/index.js
codex mcp add sveriges-radio -- node /absolut/sökväg/till/Sveriges.Radio-MCP/dist/index.js
```

</details>

---

## Vad kan jag fråga om?

Du behöver inte kunna verktygens namn – beskriv vad du vill veta så väljer assistenten rätt verktyg. Här är fyra områden med exempelfrågor och idéer på vad du kan bygga:

### 📻 1. Live-radio, nyheter & trafikuppdateringar

Håll koll på vad som händer just nu - perfekt för morgonrutinen.

<details>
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
<summary><strong>Verktyg som används</strong></summary>

| Verktyg                    | Beskrivning                            |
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
<summary><strong>Verktyg som används</strong></summary>

| Verktyg                 | Beskrivning                                 |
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
<summary><strong>Verktyg som används</strong></summary>

| Verktyg                   | Beskrivning                             |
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
<summary><strong>Verktyg som används</strong></summary>

| Verktyg                | Beskrivning                     |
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

| Område  | Verktyg                                                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kanaler | `list_channels`, `get_channel_rightnow`, `get_all_rightnow`, `get_channel_schedule`                                                              |
| Program | `search_programs`, `get_program`, `list_program_categories`, `list_broadcasts`, `list_podfiles`, `get_podfile`                                   |
| Avsnitt | `list_episodes`, `search_episodes`, `get_episode`, `get_episodes_batch`, `get_latest_episode`, `get_episode_group`                               |
| Musik   | `get_playlist_rightnow`, `get_channel_playlist`, `get_program_playlist`, `get_episode_playlist`                                                  |
| Nyheter | `list_news_programs`, `get_latest_news_episodes`                                                                                                 |
| Trafik  | `get_traffic_messages`, `get_traffic_areas`                                                                                                      |
| Övrigt  | `search_all`, `get_recently_published`, `get_top_stories`, `list_extra_broadcasts`, `list_live_audio_templates`, `list_ondemand_audio_templates` |

**Resurser:** `sr://api/info`, `sr://channels/all`, `sr://categories/programs`, `sr://audio/quality-guide` – kanal- och kategorilistorna hämtas live så att ID:n alltid stämmer.

**Prompts:** `find-podcast`, `whats-on-now`, `whats-playing-now`, `traffic-nearby`, `news-briefing`, `explore-schedule`.

### Bra att veta

- **Tider** returneras som ISO 8601 i UTC.
- **Avsnittssök:** Sveriges Radio har stängt sitt globala avsnittssök. `search_episodes` söker därför i titel och beskrivning inom ett program i taget (de 500 senaste avsnitten som standard).
- **Programsök:** API:ets eget filter matchar bara exakt, så `search_programs` hämtar hela programlistan och rangordnar träffarna lokalt.
- **Kompakta svar:** bildlänkar och andra sidofält rensas bort för att spara plats i assistentens kontext. Sätt `SR_FULL_RESPONSES=true` om du vill ha API:ets fullständiga svar.
- **Cache:** svar cachas i minnet enligt API:ets egna cachetider (10 sekunder till 10 minuter).

### Inställningar

Servern fungerar utan inställningar. Vid behov kan du ändra beteendet med miljövariabler:

| Variabel            | Standard | Beskrivning                                            |
| ------------------- | -------- | ------------------------------------------------------ |
| `SR_API_TIMEOUT_MS` | `10000`  | Tidsgräns per anrop till SR:s API, i millisekunder     |
| `SR_FULL_RESPONSES` | `false`  | `true` behåller bildlänkar och andra sidofält i svaren |

```bash
# Claude Code
claude mcp add --scope user -e SR_FULL_RESPONSES=true sveriges-radio -- npx -y github:isakskogstad/Sveriges.Radio-MCP

# Codex
codex mcp add sveriges-radio --env SR_FULL_RESPONSES=true -- npx -y github:isakskogstad/Sveriges.Radio-MCP
```

---

## Felsökning

| Problem                                             | Lösning                                                                                                                                                                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx: command not found` eller servern startar inte | Node.js saknas eller är för gammalt. Kör `node --version` och installera version 22 eller senare.                                                                                                                       |
| Servern hinner inte starta första gången            | Kör `npx -y github:isakskogstad/Sveriges.Radio-MCP` en gång i terminalen. När raden `Sveriges Radio MCP server running on stdio` visas är servern hämtad – avsluta med Ctrl+C och starta om klienten.                   |
| Codex: servern saknas i `/mcp`                      | Sätt `startup_timeout_sec = 30` i `~/.codex/config.toml` (se ovan) och starta om Codex.                                                                                                                                 |
| Claude Code: status `✘ Failed to connect`           | Kör `claude mcp get sveriges-radio` för detaljer. Väntetiden vid start kan höjas med miljövariabeln `MCP_TIMEOUT` (millisekunder).                                                                                      |
| Claude Code: servern syns inte i ett annat projekt  | Den lades till med räckvidden `local`. Ta bort den och lägg till igen med `--scope user`.                                                                                                                               |
| Svar med koden `GONE` eller `NOT_FOUND`             | Sveriges Radio har stängt en API-metod eller så finns inte ID:t. Kontrollera ID:t med `search_programs` eller `list_channels`, och [rapportera gärna felet](https://github.com/isakskogstad/Sveriges.Radio-MCP/issues). |
| Du vill ha senaste versionen                        | npx kan återanvända en cachad kopia. Ta bort mappen `_npx` i npm-cachen (sökvägen visas med `npm config get cache`) och starta om klienten.                                                                             |

Du kan också undersöka servern fristående med MCP Inspector:

```bash
npx @modelcontextprotocol/inspector npx -y github:isakskogstad/Sveriges.Radio-MCP
```

---

## Egen server över HTTP

Vill du nå servern från flera datorer eller från en webbaserad klient kan du köra den som en HTTP-tjänst (Streamable HTTP, tillståndslös). Du kan också drifta en egen instans i stället för den publika.

```bash
npm install
npm run build
MCP_AUTH_TOKEN=välj-en-lång-hemlighet npm run start:http
```

- MCP-endpoint: `POST http://localhost:3000/mcp`
- Hälsokontroll: `GET http://localhost:3000/health`

Vid driftsättning hos en molntjänst (t.ex. Railway, Render eller Fly.io): använd byggkommandot `npm run build` och startkommandot `npm run start:http`, och sätt `HOST=0.0.0.0` samt `MCP_AUTH_TOKEN`. Anslut sedan klienten till `https://din-domän/mcp`:

```bash
# Claude Code
claude mcp add --transport http sveriges-radio https://din-domän/mcp --header "Authorization: Bearer välj-en-lång-hemlighet"

# Codex (läser hemligheten från miljövariabeln SR_MCP_TOKEN)
codex mcp add sveriges-radio --url https://din-domän/mcp --bearer-token-env-var SR_MCP_TOKEN
```

| Variabel                | Standard    | Beskrivning                                                    |
| ----------------------- | ----------- | -------------------------------------------------------------- |
| `PORT`                  | `3000`      | Port                                                           |
| `HOST`                  | `127.0.0.1` | Nätverksgränssnitt (`0.0.0.0` vid driftsättning)               |
| `MCP_AUTH_TOKEN`        | –           | Kräv `Authorization: Bearer <token>`                           |
| `ALLOWED_HOSTS`         | –           | Tillåtna `Host`-huvuden, kommaseparerade                       |
| `RATE_LIMIT_PER_MINUTE` | `0`         | Max antal MCP-anrop per IP-adress och minut (`0` = obegränsat) |
| `TRUST_PROXY`           | `0`         | Antal omvända proxyer framför servern (`1` hos t.ex. Render)   |

Utan `MCP_AUTH_TOKEN` är servern öppen för alla som når adressen. Den exponerar bara publik data, men en hemlighet skyddar mot missbruk av din instans.

### Driftsätt på Render (gratisnivå)

Repot innehåller en färdig [`render.yaml`](render.yaml), så att du kan starta en egen publik instans med några klick:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/isakskogstad/Sveriges.Radio-MCP)

1. Klicka på knappen och logga in på Render.
2. Godkänn förslaget – tjänsten skapas på gratisnivån i Frankfurt.
3. När bygget är klart får tjänsten en adress i stil med `https://sveriges-radio-mcp.onrender.com`. MCP-adressen är den adressen följd av `/mcp`.

Instansen är öppen utan inloggning (det krävs för att webbklienter som Claude och ChatGPT ska kunna ansluta utan OAuth) men begränsad till 60 anrop per minut och IP-adress.

Bra att veta om gratisnivån: tjänsten somnar efter 15 minuter utan trafik, och första anropet därefter tar ungefär en minut.

### Anslut från Claude och ChatGPT på webben

Webbklienter kan inte starta lokala program, så de behöver en HTTP-adress som den ovan.

- **Claude (claude.ai och Claude Desktop):** lägg till en anpassad connector under inställningarna för connectors och ange MCP-adressen.
- **ChatGPT:** lägg till servern som en egen connector/app under inställningarna (kräver utvecklarläge) och ange MCP-adressen, utan autentisering.
- **Claude Code / Codex:** `claude mcp add --transport http sveriges-radio https://din-tjänst.onrender.com/mcp` respektive `codex mcp add sveriges-radio --url https://din-tjänst.onrender.com/mcp`.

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

## Nytt i version 2

Version 2.0.0 är en genomgripande uppdatering där varje verktyg har kontrollerats mot Sveriges Radios riktiga API.

**Rättat**

- Programsöket hittar nu alla cirka 490 program (tidigare bara de 200 första) och söker även i beskrivningar.
- Avsnittssöket fungerar igen. Sveriges Radio har stängt sitt globala sök, så `search_episodes` söker nu inom ett program i taget.
- Kanal- och kategorilistorna hämtas live. De tidigare inbyggda listorna innehöll felaktiga ID:n.
- Verktygen för ljudmallar returnerade alltid tomma listor.
- Listor över kanaler, tablåer, kategorier och trafikområden visade bara de tio första posterna.
- "Idag" i tablån räknas i svensk tid i stället för UTC.
- Tydliga felkoder i stället för "Unknown error".

**Nytt**

- Installation med ett enda kommando, utan att klona repot.
- Steg-för-steg-guider för Claude Code och Codex, samt felsökningsavsnitt.
- Tider returneras som ISO 8601 och svaren är ungefär hälften så stora.
- Enklare egen drift över HTTP med valfri lösenordsskyddad åtkomst.
- Ett veckovis test mot SR:s API som larmar om metoder ändras eller stängs.

**Ändrat och borttaget**

- Node.js 22 eller senare krävs.
- `get_program_schedule` och `get_program_broadcasts` är borttagna, eftersom API:et inte längre levererar tablå per program. Använd `get_channel_schedule`.
- `get_channel_rightnow` kräver `channelId`; `get_all_rightnow` visar alla kanaler.
- `get_episodes_batch` tar en lista med ID:n i stället för en kommaseparerad sträng.
- Parametern `format` är borttagen ur alla verktyg.
- De tidigare HTTP-servrarna (med SSE och sessioner) är ersatta av en enklare.

Fullständig lista finns i [ändringsloggen](CHANGELOG.md).

---

## Licens

[MIT](LICENSE) © Isak Skogstad. Projektet är fristående från Sveriges Radio. Data och ljud tillhör Sveriges Radio och omfattas av [API-villkoren](https://www.sverigesradio.se/artikel/api-villkor).

- [Dokumentation för SR:s API](https://api.sr.se/api/documentation/v2/index.html)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Ändringslogg](CHANGELOG.md)
