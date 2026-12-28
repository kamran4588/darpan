<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-wordmark-white.svg">
  <img src="docs/logo-wordmark.svg" alt="Darpan" height="44">
</picture>

**Darpan (दर्पण, "mirror") turns India's scattered crime and legal records on violence against women into one dashboard, for citizens and for women's rights NGOs.**

*Refusing to hide what the numbers leave out.*

## [Try Darpan live →](https://kamran4588.github.io/darpan/)

It opens in the browser, with no login. To see the NGO side, press **NGO access**, then **Demo: NGO account**.

## Demo video

[![Darpan demo: click to watch the full video with sound](docs/darpan-demo.gif)](https://kamran4588.github.io/darpan/demo.mp4)

**[Watch the full video with sound](https://kamran4588.github.io/darpan/demo.mp4)** (2 minutes, Hindi voice, English captions). The picture above is a silent preview.

## The problem

India registered 4,41,534 crimes against women in 2024, 1.5% fewer than the year before (NCRB 2024). A lower number looks like progress, but it can also mean silence:

- Many women never report. In NFHS-6, 22.3% of ever-married women report spousal violence.
- Marital rape is missing from the count, because BNS Section 63, Exception 2 does not call it rape.
- The records that could explain this sit apart: police tables, surveys, and a new criminal code with new section numbers.

So a woman struggles to find her rights, and an NGO struggles to find its evidence.

## The solution

One set of sourced data, with two views.

![Darpan home overview](docs/screenshots/home.png)

| Personal View (no login) | NGO Workspace |
|---|---|
| Explore cases by state and crime | Compare states by number of cases and by rate |
| Know your rights, in plain words | See where cases stop between FIR and verdict |
| Help, helplines and compensation | Field intake: the legal section, next steps and who to call |
| Cards to share in English or Hindi | Notes that become a report with its sources |

### How it works

| | |
|---|---|
| ![Uttar Pradesh](docs/screenshots/uttar-pradesh.png) **Size and rate together.** Uttar Pradesh has the most cases in India, but ranks 16th by rate. | ![Justice funnel](docs/screenshots/justice-funnel.png) **Where cases stop.** From FIR to verdict. What the law leaves out gets a hatched pattern, never a zero. |
| ![Field intake](docs/screenshots/field-intake.png) **Help in the field.** If a helpline is not confirmed in a state, it says so and gives another number. | ![Report](docs/screenshots/report.png) **Reports with sources.** Saved facts keep their source, and the report lists what is missing. |

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm ci
npm run dev       # opens a local copy
npm run build     # writes one self-contained file: dist/index.html
```

`dist/index.html` works on any static host, or by opening the file. `npm run deploy` builds it and updates the [live app](https://kamran4588.github.io/darpan/) on GitHub Pages.

### Tests

The tests drive the built app in a headless Edge or Chrome. They need Bash (Git Bash on Windows) and Python 3.

```bash
npm run build && npm test
```

## How it is built

- **React 19, TypeScript and Vite 8**, bundled into a single HTML file. There is no server.
- **Charts and maps** are drawn with hand-written SVG and canvas, without a chart library.
- **Accounts and notes** stay in the browser. Passwords are stored only as a salted hash.
- **Reports** are assembled by rules from saved facts, so every line can be traced.

| Path | What is inside |
|---|---|
| `src/data/` | Crime figures, legal sections, rights, compensation and map outlines |
| `src/views/` | One file for each screen |
| `src/store.tsx` | App state and page addresses |
| `src/auth.tsx` | The two workspaces and local accounts |
| `src/report.ts` | Builds the cited report and flags what is missing |
| `tests/` | Browser tests |

## What it does not do yet

- It is a working prototype. It has not been used by an NGO yet.
- **AI answers only work when Darpan runs as a page inside Claude.** Anywhere else, Ask Darpan AI answers from the built-in data by rules.
- Team sync is shared between people only on the Claude page. Elsewhere it stays in one browser.
- Only the format of an NGO ID is checked. Nothing here verifies an NGO.
- Hindi covers the cards people share, not the whole app.
- Darpan gives information, not legal advice.

## Data sources

- **Cases, chargesheets and courts:** Crime in India 2024, NCRB
- **Spousal violence:** NFHS-6 (2023–24), as reported by The South First and Oneindia
- **Complaints:** National Commission for Women, 2025, as reported by The Morning Voice
- **Law:** Bharatiya Nyaya Sanhita 2023, IPC 1860, ITPA 1956, PWDVA 2005
- **Compensation:** NALSA Compensation Scheme for Women Victims, 2018
- **Maps:** DataMeet India community, MIT licence, simplified. Not for legal or survey use.

The **Sources** page in the app lists the exact tables, and the figures that could not be traced.

## Open-source packages

[React](https://react.dev) (MIT), [Vite](https://vite.dev) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache 2.0), [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) (MIT), [Lucide icons](https://lucide.dev) (ISC), and the Inter, Plus Jakarta Sans and JetBrains Mono fonts through [Fontsource](https://fontsource.org) (OFL 1.1).

## Credits

- **Product design and prototype:** Mohammad Kamran Siddiqui
- **Early research and poster:** Group 22
- **Demo video voice:** made with ElevenLabs

The app was built in December 2026, before it was added to this repository, so the first commit contains the finished prototype.

Darpan is an independent project. It is separate from NGO Darpan, the government portal run by NITI Aayog.
