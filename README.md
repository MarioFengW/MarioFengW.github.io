# Mario Feng Portfolio

Gatsby portfolio site built with React and component-scoped content data.

## Development

```bash
npm install
npm run develop
```

Open http://localhost:8000.

## Production build

```bash
npm run build
npm run serve
```

## Tests

```bash
npm test               # Vitest + Testing Library
npm run test:coverage  # fails below 80% lines/functions/statements, 75% branches
```

CI runs `npm test` before every deploy.

## How the ASCII design works

- **Content** lives in `src/data/content.js`. Edit profile copy, facts, expertise, experience,
  projects (including per-project roles and inline `AsciiFlow` diagrams) and social links there.
- **Hero willow** (`src/components/WillowField.jsx`, drawing in `src/lib/willow.js`): a procedural
  ASCII willow swaying in the wind. The 12s loop is computed once at 12fps and replayed from memory;
  under reduced motion it stands still. Dark colours are the "twilight" desktop scheme.
- **Single page nebula** (`src/components/PageNebula.jsx`, `src/components/AsciiField.jsx`, shader
  in `src/lib/asciiShader.js`, noise in `src/lib/nebula.js`, scenes in `src/lib/stages.js`): one
  fixed ASCII gas canvas behind the whole page with zero seams between sections. As you move across
  sections, the gas morphs into the active focus (hero sky, live Guadalajara weather, expertise
  stages, experience roles, and right-stage project scenes). Content opens soft clearings around
  itself (`src/lib/clearings.js`), and the `[||] ascii` button in the header (`MotionToggle.jsx`)
  pauses/resumes animation (WCAG 2.2.2).
- **Boot screen** (`BootScreen.jsx`): a ~0.6s terminal boot log shown once per session
  (`sessionStorage['boot-seen']`), dissolving in an ASCII wipe. Click/any key skips; skipped under
  reduced motion; hidden without JS; a CSS fail-safe removes it after 4s if JS never runs.
- **Live weather** (`About.jsx`, `WeatherStatus.jsx`, `src/lib/weather.js`): fetches current
  Guadalajara conditions from Open-Meteo (no geolocation prompt, falls back to "weather offline")
  and drives the `weatherGas` scene in `PageNebula`.
- **Scroll-linked sections** (`useScrollLinked` hook, maths in `src/lib/scrollMath.js`):
  - **Expertise** (`Expertise.jsx`): horizontal scrollytelling on desktop with jump tabs and a
    `NebulaBar` progress readout; native scroll-snap carousel on phones/touch screens.
  - **Experience** (`Experience.jsx`): left-column timeline whose rail fills as you read and pings
    each milestone, with accessible CSS grid-rows accordions (`inert` when closed).
  - **Projects** (`Projects.jsx`): asymmetric desktop layout (cards on the left, full ASCII project
    scenes unobstructed on the right stage) with per-project `AsciiFlow` architecture diagrams
    (`src/lib/flow.js`) and one-shot reveal.
- **Theme switch** (`ThemeToggle.jsx`, `src/lib/theme.js`): dark ("black") and light ("white") token
  sets. An inline head script (`gatsby-ssr.js`) applies the saved or OS theme before first paint (no
  flash); pointer toggles reveal the new theme with a View Transition scanline wipe, keyboard
  toggles and reduced motion switch instantly.
- **No animation library.** Every effect is CSS, a View Transition, or a small rAF loop; content is
  visible by default (nothing waits on JS to appear). JS timing tokens live in `src/lib/motion-tokens.js`.
- **Scroll meter** in the header is an ASCII progress bar (`ScrollMeter.jsx`, `src/lib/nebulaBar.js`).
- **Section transitions** (`PageTransition.jsx`): clicking any in-page `#link` plays a diagonal ASCII
  wipe (cover 180ms, jump while covered, reveal 300ms), then moves focus to the section and records
  it in history. Never blocks input, and a second click interrupts it. Keyboard activation and reduced
  motion jump instantly; add `data-no-transition` to a link to opt out (the skip link does).
- **Headings** decode from random glyphs the first time they scroll into view (`ScrambleText.jsx`);
  screen readers always get the real text.
- **Contact** (`Footer.jsx`, `src/lib/compose.js`, `src/lib/routes.js`): terminal `mail mario`
  composer that builds a pre-filled `mailto:` link with a 1-click `[ copy email ]` fallback, paired
  with an interactive ASCII wiring diagram for GitHub, LinkedIn, Discord and resume, plus a static
  terminal business card (`static/card.txt`, runnable via `curl -s https://mariofengw.github.io/card.txt`).
- **Command Palette (`CommandPalette.jsx`, `src/lib/commands.js`):** press `/` or `⌘K`/`Ctrl+K` (or
  click `[ / ]` in the header) to open a lightweight terminal shell with commands like `ls projects`,
  `cat multiview`, `whoami`, `card`, `theme`, `ascii`, `copy`, `resume`, `notes`, and `multiview`.
- **Interactive MultiView IoT Lab & Notes (`/research/multiview`, `/notes`):** an interactive 4-view
  ablation explorer for the CIC IoT-DIAD 2024 MultiView Stacking research (`src/lib/multiview.js`)
  plus concise technical notes (`src/data/notes.js`) surfaced from `NotesPreview.jsx` and `About.jsx`.
- **Fonts & metadata:** JetBrains Mono (self-hosted via `@fontsource`, no Google Fonts request) for
  body copy, Pixelta (`src/assets/fonts`) for display headings only (keep display headings free of
  apostrophes and `"$\^{|}~`), and a static `static/og-image.png` social preview card.
