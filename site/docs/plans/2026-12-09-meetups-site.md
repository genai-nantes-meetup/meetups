# Meetups Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Static bilingual site in `site/` where visitors browse GenAI Nantes events and read PDF/HTML presentations in the browser.

**Architecture:** Astro static build. A build-time scanner turns the repo's event folders and READMEs into typed `EventEntry` objects. Astro pages render them. A post-build script copies slides into `dist/slides/`, compresses PDFs over the host limit and checks deploy limits. One React island views PDFs.

**Tech Stack:** Astro, React, TypeScript, `pdfjs-dist`, Vitest, Ghostscript (`gs`, build-time only).

**Spec:** `site/docs/2026-12-09-meetups-site-design.md`

## Global Constraints

- Create and edit files only under `site/`. Never modify existing files elsewhere (user rule).
- Host Cloudflare Pages: max **25 MiB per file**, max **20 000 files** per deploy. Build fails on violation.
- Code, comments, docs in English. TypeScript only. Astro for pages, React only for the PDF viewer island.
- UI languages `fr` (default, `/` redirects to `/fr/`) and `en`. Event titles and README text stay as written (French).
- No magic numbers or strings inline: named constants, each justified in a comment.
- Never ignore errors. Log a warning and degrade for malformed README; fail the build for limit violations.
- No Storybook, no design system beyond `atoms/molecules/organisms` folders and CSS tokens.
- No CI workflow, analytics, search or comments.
- Look: meetup.com style, white page, `assets/cover.webp` banner, `assets/logo.png`, accent colour read from the logo.
- Gates (list in `site/CLAUDE.md`): `npm run check` (astro check), `npm test` (vitest), `npm run build`. All must pass before "done".
- Repo root is `..` relative to `site/`; event folders match `^S\d+E\d+ - `.

## Review Focus

- Root README link points to a missing folder (`./S2E1%20-%20Crisp/` vs real `S2E01 - Crisp`): resolve by episode code `S2E01`, warn, keep event.
- Event folder with no slides (`S1E01`, `S3E12`, `S4E02`, `S4E14`): event page renders with no viewer, no error.
- README without `Speakers:`/`Speaker:` or with empty links `[Replay X]()`: no crash, empty links dropped.
- Filenames with spaces, apostrophes, accents, `+` (`Des slides canon avec l'IA générative.pdf`, `S2E12 - Workshop Streamlit + Langchain`): URLs encoded, files found after deploy.
- HTML deck folders with hundreds of files (`le-port-impossible/`) and 8 MB single-file HTML: copied whole, iframe loads, file budget counted.

---

### Task 1: Scaffold `site/` project

**Files:**
- Create: `site/package.json`, `site/astro.config.ts`, `site/tsconfig.json`, `site/vitest.config.ts`, `site/.gitignore`, `site/CLAUDE.md`, `site/src/pages/index.astro`

**Interfaces:**
- Produces: npm scripts `dev`, `build` (astro build then `tsx scripts/publish-slides.ts`, added in Task 3), `check`, `test`.

- [ ] **Step 1:** Look up current Astro, `@astrojs/react`, React, Vitest docs with Context7. Pick latest releases compatible with Node 26.
- [ ] **Step 2:** Create the project files. `astro.config.ts`: `output: 'static'`, React integration, `i18n: { defaultLocale: 'fr', locales: ['fr','en'] }`. `site/.gitignore`: `node_modules`, `dist`, `.astro`. `index.astro` redirects to `/fr/`.
- [ ] **Step 3:** `site/CLAUDE.md`: purpose, folder map, gates, glossary (event, slide, deck, episode code), "never modify files outside site/".
- [ ] **Step 4:** Run `npm install` in `site/`, then `npm run check && npm run build`. Expected: both exit 0.
- [ ] **Step 5:** Commit `feat(site): scaffold astro project`.

---

### Task 2: Content scanner

**Files:**
- Create: `site/src/lib/content/types.ts`, `parse-root.ts`, `parse-event.ts`, `scan-slides.ts`, `load-events.ts`
- Test: `site/src/lib/content/*.test.ts` (use temp dirs for fs tests)

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type Link = { label: string; url: string };
  export type Slide = { title: string; kind: 'pdf' | 'html' | 'deck'; file: string; bytes: number };
  export type EventEntry = {
    slug: string; code: string; date: string; year: number; title: string;
    folder: string; speakers: Link[]; eventLinks: Link[]; resources: Link[]; slides: Slide[];
  };
  ```
  `slug` = lowercase episode code (`s5e04`). `file` is relative to the event folder (`news.pdf`, `le-port-impossible/index.html`). `bytes` for a deck = sum of its files.
- Produces: `parseRootReadme(md: string): { date: string; title: string; folderHint: string }[]`
- Produces: `parseEventReadme(md: string): { speakers: Link[]; eventLinks: Link[]; resources: Link[] }`
- Produces: `scanSlides(eventDir: string, resources: Link[]): Promise<Slide[]>`
- Produces: `loadEvents(repoRoot: string): Promise<EventEntry[]>` sorted by date descending.

- [ ] **Step 1: Write failing tests** for `parseRootReadme`: line `- [2026-12-08 - Open mic - lighting talks de la communauté](./S5E04%20-%20Open%20mic/)` gives date `2026-12-08`, title `Open mic - lighting talks de la communauté`, folderHint `S5E04 - Open mic` (decoded); links under `### Suivre…` are ignored.
- [ ] **Step 2:** Write failing tests for `parseEventReadme`: `Speaker:` and `Speakers:` both parsed; `[Replay X]()` dropped; line `Slides Second Brain: [pdf](./a.pdf) - [html](./a.html)` yields two resources; missing sections yield empty arrays.
- [ ] **Step 3:** Write failing tests for `scanSlides`: finds `*.pdf`, top-level `*.html`, subfolders holding `index.html` as `deck`; ignores `README.md`, `.gitkeep`; a resource whose local target equals the file supplies its `title`, else title is the file name without extension; deck `bytes` sums nested files.
- [ ] **Step 4:** Write failing tests for `loadEvents`: folder resolved by episode code when `folderHint` is missing (`S2E1 - Crisp` resolves `S2E01 - Crisp`) with a warning; malformed README keeps the event with empty lists.
- [ ] **Step 5:** Run `npx vitest run src/lib/content`. Expected: FAIL.
- [ ] **Step 6:** Implement the four functions. Use plain regex line parsing, no markdown dependency. Normalise decoded paths with `path.posix`.
- [ ] **Step 7:** Run the tests. Expected: PASS. Then run `loadEvents('..')` once and check it returns 45 events, newest `S5E04`.
- [ ] **Step 8:** Commit `feat(site): scan events and slides from the repo`.

---

### Task 3: Publish slides, compress, enforce limits

**Files:**
- Create: `site/scripts/publish-slides.ts`, `site/src/lib/publish/{copy.ts,compress.ts,limits.ts}`, `site/src/integrations/slides-dev-server.ts`
- Modify: `site/package.json` (build script), `site/astro.config.ts` (dev integration)
- Test: `site/src/lib/publish/*.test.ts`

**Interfaces:**
- Consumes: `loadEvents`, `EventEntry`.
- Produces: `MAX_FILE_BYTES = 25 * 1024 * 1024` and `MAX_FILE_COUNT = 20_000` in `limits.ts` (comment: Cloudflare Pages limits).
- Produces: `checkLimits(files: { path: string; bytes: number }[]): string[]` returns violation messages, empty when fine.
- Produces: `compressPdf(src: string, dest: string, run?: Runner): Promise<number>` returns output bytes; tries `/ebook`, then `/screen`.
- Produces: `publishSlides(repoRoot: string, distDir: string): Promise<void>`.

- [ ] **Step 1:** Ask the user to run `brew install ghostscript` (**installs a system package**). Check `gs --version`.
- [ ] **Step 2: Write failing tests** for `checkLimits`: 25 MiB exact passes, 25 MiB + 1 byte reports the path, 20 001 files reports the count.
- [ ] **Step 3:** Write failing tests for `compressPdf` with an injected `Runner`: runner shrinks on `/ebook` only, `/screen` is not tried; runner never shrinks enough, both presets tried, function throws naming the file.
- [ ] **Step 4:** Write failing test for `publishSlides` on a temp repo: file with a space and apostrophe is copied to `dist/slides/<slug>/` byte-identical; a deck folder is copied whole; original source file stays unchanged.
- [ ] **Step 5:** Run tests. Expected: FAIL.
- [ ] **Step 6:** Implement. Copy only slide files and decks, never READMEs. Compress copies larger than `MAX_FILE_BYTES` (never the source). After copying, walk `dist/` and run `checkLimits`; exit non-zero with messages on violation.
- [ ] **Step 7:** Implement the dev integration: `astro:server:setup` middleware serving `/slides/<slug>/<file>` from the repo folders, no copy, no compression.
- [ ] **Step 8:** Set `"build": "astro build && tsx scripts/publish-slides.ts"`. Run `npm test`, then `npm run build`. Expected: exit 0; `find dist -size +25M` prints nothing; `git status` outside `site/` is clean.
- [ ] **Step 9:** Commit `feat(site): publish slides with compression and deploy limits`.

---

### Task 4: i18n, layout, home page

**Files:**
- Create: `site/src/i18n/{fr.ts,en.ts,index.ts}`, `site/src/styles/tokens.css`, `site/src/components/atoms/*`, `molecules/EventCard.astro`, `organisms/{Header,Footer,EventList}.astro`, `site/src/layouts/Base.astro`, `site/src/pages/[lang]/index.astro`
- Test: `site/src/i18n/i18n.test.ts`

**Interfaces:**
- Produces: `type Lang = 'fr' | 'en'`; `t(lang: Lang, key: Key): string` where `Key` is the key union of `fr` (compile error if `en` lacks a key).
- Produces: `formatDate(iso: string, lang: Lang): string`.

- [ ] **Step 1: Write failing tests:** `fr` and `en` have identical key sets; `formatDate('2026-12-08','fr')` equals `8 décembre 2026`, `en` equals `December 8, 2026`.
- [ ] **Step 2:** Run tests, expect FAIL, then implement `i18n/*`.
- [ ] **Step 3:** Read the accent colour from `assets/logo.png` (open it, pick the dominant colour) and set it in `tokens.css` with other tokens. Copy `assets/cover.webp` and `logo.png` into `site/public/` (copies, originals untouched).
- [ ] **Step 4:** Build `Base.astro` (head, `hreflang` alternates, language switch in `Header`), `EventCard` (date, title, slide count, speakers), `EventList` grouped by year with `<h2>` per year. Home page loads events with `loadEvents('..')`.
- [ ] **Step 5:** Run `npm run check && npm test && npm run build`. Expected: exit 0.
- [ ] **Step 6:** Open `npm run dev` in Chrome, screenshot `/fr/` and `/en/` at desktop and 390 px width; fix overflow and glued text. Confirm visually before reporting.
- [ ] **Step 7:** Commit `feat(site): bilingual home page`.

---

### Task 5: Event page

**Files:**
- Create: `site/src/pages/[lang]/events/[slug].astro`, `site/src/components/molecules/{LinkList,SlideList}.astro`, `organisms/EventHeader.astro`

**Interfaces:**
- Consumes: `EventEntry`, `t`, `Lang`.
- Produces: `slideUrl(event: EventEntry, slide: Slide): string` in `src/lib/slide-url.ts`, returns `/slides/<slug>/<each path segment encodeURIComponent'd>`.

- [ ] **Step 1: Write failing test** for `slideUrl`: `news.pdf` gives `/slides/s5e02/news.pdf`; `Des slides canon avec l'IA générative.pdf` gives an encoded URL that decodes back to the file name; deck file `le-port-impossible/index.html` keeps `/` between segments.
- [ ] **Step 2:** Run test, expect FAIL, implement `slideUrl`, run, expect PASS.
- [ ] **Step 3:** Build the page via `getStaticPaths` over `loadEvents` × langs. Sections: header (date, title), speakers, event links, resources (external), slides (list with a placeholder `<div data-slide-viewer>` for Task 6). Event without slides shows a localized "no slides yet" note.
- [ ] **Step 4:** Run `npm run check && npm run build`. Expected: exit 0, `dist/fr/events/s1e01/index.html` and `dist/fr/events/s5e04/index.html` exist.
- [ ] **Step 5:** Chrome screenshot of `s5e04` and `s1e01`. Confirm no empty sections.
- [ ] **Step 6:** Commit `feat(site): event pages`.

---

### Task 6: Slide viewer

**Files:**
- Create: `site/src/components/organisms/SlideViewer.tsx`, `site/src/components/molecules/PdfViewer.tsx`, `HtmlDeckFrame.tsx`, `site/src/lib/viewer-state.ts`
- Modify: `site/src/pages/[lang]/events/[slug].astro`
- Test: `site/src/lib/viewer-state.test.ts`

**Interfaces:**
- Consumes: `Slide`, `slideUrl`.
- Produces: `<SlideViewer client:visible slides labels />` where `labels` carries translated strings.
- Produces: pure reducer `viewerReducer(state: ViewerState, action: ViewerAction): ViewerState` for page navigation, clamped to `[1, pageCount]`.

- [ ] **Step 1: Write failing tests** for `viewerReducer`: next on last page stays; prev on page 1 stays; `loaded` with `pageCount` 0 yields error state; `goto(999)` clamps.
- [ ] **Step 2:** Run tests, expect FAIL, implement reducer, run, expect PASS.
- [ ] **Step 3:** Implement `PdfViewer` with `pdfjs-dist` (worker bundled by Vite). Load the PDF only after the user clicks "open", never on page load. Canvas render, prev/next, keyboard arrows, page counter, download link, error message with the download link when load fails.
- [ ] **Step 4:** Implement `HtmlDeckFrame`: `<iframe sandbox="allow-scripts allow-same-origin" loading="lazy">`, "open in new tab" link.
- [ ] **Step 5:** Run `npm run check && npm test && npm run build`. Expected: exit 0.
- [ ] **Step 6:** In Chrome via `npm run dev`: open `s5e02` (38 MB PDF, 8 MB HTML), `s5e04` (deck folder) and `s4e11` (apostrophe filename). Check each renders and arrows work. Screenshot each.
- [ ] **Step 7:** Commit `feat(site): pdf and html slide viewer`.

---

### Task 7: Docs, final verification

**Files:**
- Create: `site/README.md`
- Modify: `site/CLAUDE.md`

- [ ] **Step 1:** `site/README.md`: how to run, how content is discovered, Cloudflare Pages settings (root `site`, build `npm run build`, output `dist`, Ghostscript needed on the build image), how to add an event.
- [ ] **Step 2:** Update `site/CLAUDE.md` with final folder map and gates.
- [ ] **Step 3:** Run `npx prettier --write site/README.md site/CLAUDE.md`.
- [ ] **Step 4:** Run `npm run check && npm test && npm run build`. Then `find dist -type f | wc -l` (must be under 20 000), `find dist -size +25M` (must print nothing), and `git status --short | grep -v '^?? site/'` (must print nothing).
- [ ] **Step 5:** Mutation check: set `MAX_FILE_BYTES` to 1 MiB, run `npm run build`, expect failure naming files; restore.
- [ ] **Step 6:** Commit `docs(site): readme and agent guide`.

## Self-review

- Spec coverage: scanner (T2), publish and limits (T3), home and i18n (T4), event page (T5), viewer (T6), deploy doc (T7). Malformed README and broken root link covered in T2 tests.
- Types: `EventEntry`, `Slide`, `slideUrl`, `Lang` defined once, reused with the same names.
- Review Focus lines map to tests: T2 steps 3-4 (missing folder, empty links, no slides), T3 step 4 and T5 step 1 (encoded names), T3 step 6 and T6 step 6 (decks, big files).
