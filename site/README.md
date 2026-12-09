# GenAI Nantes meetups site

Static bilingual (fr/en) Astro site. It lists the meetup events of this repository and views their slides (PDF and HTML decks).

## Requirements

- Node >= 22.23.4. Astro 7 and `@astrojs/react` require it (`pdfjs-dist` alone needs >= 22.13).
- Ghostscript (`gs`) for `npm run build`, only when a PDF exceeds 25 MiB.

## Run

From `site/`:

```sh
npm ci
npm run dev
```

- Astro 7 daemonizes the dev server: manage it with `astro dev status`, `astro dev stop`, `astro dev logs`.
- Dev serves slides straight from the event folders: no copy, no compression.

## Gates

- `npm run check`: types (`astro check`).
- `npm test`: Vitest.
- `npm run build`: `astro build`, then `scripts/publish-slides.ts` copies slides into `dist/slides/`.

## How content is discovered

- The root `README.md` lists events, one line each, under year headings. It sets title and date.
- Each line links an event folder. A broken link resolves by episode code (`S2E1` finds `S2E01 - ...`).
- The event `README.md` sections `Speaker(s)`, `Event`, `Resources` fill the event page.
- Slides are found in the event folder, not in the README:
  - `*.pdf` files.
  - Top-level `*.html` files.
  - Subfolders containing `index.html` (decks).
- Local file links are hidden from the Resources section, because slides are listed separately.

## Add an event

1. Create the folder `SxExx - Title/` at the repository root.
2. Add its `README.md` and the slide files.
3. Add one line to the root `README.md`, under the right year heading.
4. Run `npm run build` and check the new page.

## Update the team or partners

- The community page reads `src/lib/site/community.ts`, which mirrors the root README sections `Organisateurs` and `Partenaires`. Edit both by hand.
- Keep the original image in `assets-src/community/`, add an optimized copy named `<name>-optimized.webp` under `public/community/{team,partners}/` (`cwebp`, 256 px photos, 320 px logos), and put its real size in the entry.
- `npm test` fails when a referenced image file is missing.

## Deploy on Cloudflare Pages

Settings:

- Root directory: `site`.
- Build command: `npm run build`.
- Output directory: `dist`.
- Environment variable `NODE_VERSION`: `22.23.4` or later.
- Custom domain: attach `meetups.naomakers.com` in the Pages project. The origin is defined once as `SITE_URL` in `src/lib/site/links.ts`.

Ghostscript:

- The build runs `gs` on PDF copies over 25 MiB and fails when `gs` is missing.
- The Pages build image is not known to include Ghostscript, and the build cannot install it. Verify this before relying on Git-based builds.
- Fallback that works anywhere: build locally or in CI, then upload.

```sh
brew install ghostscript   # or: apt-get install ghostscript
cd site
npm ci && npm run build
npx wrangler pages deploy dist --project-name <name>
```

## Limits

- Cloudflare Pages allows 25 MiB per file and 20 000 files. The build enforces both and names offending files.
- Sources are never modified: only the copy in `dist/` is compressed.
- Accented file names in macOS decomposed form (NFD) are not normalized. Behavior on Cloudflare is unverified.
- `assets-src/` holds original images. It is not shipped.
