# site/

Static bilingual (fr/en) Astro site. Lists GenAI Nantes meetup events, shows slides. Hosted on Cloudflare Pages.

## Rules

- Never modify files outside `site/`.
- Code, comments, docs in English. TypeScript only.
- Astro for pages. React only for the PDF viewer island.
- No magic numbers or strings inline: named constants with a justification comment.
- Design: `docs/2026-12-09-meetups-site-design.md`.

## Folder map

- `src/pages/[lang]/`: localized routes (`fr`, `en`). `/` redirects to `/fr/` via `redirects` in `astro.config.ts`.
- `src/i18n/`: dictionaries (`fr.ts` defines the key union, `en.ts` must match), `t`, `slideCount`, `formatDate`.
- `src/components/{atoms,molecules,organisms}/`: atomic design. `src/layouts/Base.astro`: head, hreflang, header, footer.
- `src/styles/tokens.css`: "Dusk" design tokens for light and dark (`prefers-color-scheme`, no toggle), contrast ratios, shape system, z-index scale, motion, grain; base reset. Components read tokens only. Geist and Geist Mono self-hosted (latin) via `@fontsource-variable`, `@font-face` rules in `Base.astro`; icons from `@phosphor-icons/core` (regular) through `atoms/Icon.astro`.
- `src/pages/404.astro`: bilingual `noindex` page (builds `dist/404.html`). `public/_redirects`: `/` to `/fr/` (302) on Cloudflare Pages.
- `src/lib/site/page-title.ts`: the one `<title>` builder (`Label | GenAI Nantes`).
- `src/lib/content/safe-url.ts`: README links keep only `https:`, `http:`, `mailto:` and scheme-less targets (applied in `parse-event.ts`).
- `src/lib/site/stats.ts`: real home-page figures (`computeStats`, `latestEvent`) from `loadEvents`.
- `src/lib/content/`: parses root and event READMEs, scans slides, `loadEvents` (build-time source of truth).
- `src/data/`: site data as JSON (`site.json`: production URL, repo URL, Meetup/Eventbrite/LinkedIn links; `team.json`; `partners.json`). `schema.ts` validates by hand and throws naming file, entry, field; `index.ts` loads and exports `SITE_URL`, link constants, `TEAM`, `PARTNERS`. `astro.config.ts` reads `SITE_URL` from it.
- `src/lib/site/`: path helpers, year grouping, re-exports of the data constants (`links.ts`, `community.ts`), `REPO_ROOT`, `TEAM_PHOTO_SIZE`.
- Team and partners are hand-mirrored from the root README. Images in `public/community/`, originals in `assets-src/community/`.
- `src/lib/slide-url.ts`, `viewer-*.ts`: slide URLs and PDF viewer state/labels.
- `scripts/publish-slides.ts`: post-build step (see `src/lib/publish/`).
- `assets-src/`: original images, not shipped. `public/`: static assets.
- `docs/`: design spec.
- `README.md`: run, content discovery, add an event, Cloudflare Pages deploy.
- `src/lib/publish/`: copies slides into `dist/slides/<slug>/`, compresses PDFs over 25 MiB with Ghostscript (`gs` required), enforces Cloudflare limits. Run by `scripts/publish-slides.ts` after `astro build`.
- `src/integrations/slides-dev-server.ts`: serves `/slides/...` from the repo folders in dev.
- `astro.config.ts`: static output, React integration, i18n (`fr` default, `en`).
- `vitest.config.ts`: node environment (jsdom localStorage breaks on Node 26).

## Gates

Run all before done:

- `npm run check`: `astro check` (types).
- `npm test`: Vitest.
- `npm run build`: `astro build` then `tsx scripts/publish-slides.ts`. Needs `gs` when a PDF exceeds 25 MiB.
- Node >= 22.23.4 (Astro 7, `@astrojs/react`).
- In sandboxed shells, prefix `ASTRO_TELEMETRY_DISABLED=1` (telemetry write fails).

## Glossary

- **Event**: one meetup, one `SxExx - Title/` folder in the repo root.
- **Slide**: one presentation file (PDF or HTML) of an event.
- **Deck**: HTML presentation folder containing `index.html`.
- **Episode code**: `SxExx` folder prefix (season, episode), e.g. `S5E04`.
