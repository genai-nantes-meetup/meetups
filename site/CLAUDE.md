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
- `src/styles/tokens.css`: design tokens (accent colour justified there) and base reset.
- `src/lib/site/`: path helpers, year grouping, external community links.
- `docs/`: design spec.
- `src/lib/publish/`: copies slides into `dist/slides/<slug>/`, compresses PDFs over 25 MiB with Ghostscript (`gs` required), enforces Cloudflare limits. Run by `scripts/publish-slides.ts` after `astro build`.
- `src/integrations/slides-dev-server.ts`: serves `/slides/...` from the repo folders in dev.
- `astro.config.ts`: static output, React integration, i18n (`fr` default, `en`).
- `vitest.config.ts`: node environment (jsdom localStorage breaks on Node 26).

## Gates

Run all before done:

- `npm run check`: `astro check` (types).
- `npm test`: Vitest.
- `npm run build`: `astro build`.

## Glossary

- **Event**: one meetup, one `SxExx - Title/` folder in the repo root.
- **Slide**: one presentation file (PDF or HTML) of an event.
- **Deck**: HTML presentation folder containing `index.html`.
- **Episode code**: `SxExx` folder prefix (season, episode), e.g. `S5E04`.
