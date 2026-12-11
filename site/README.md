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

## Update team, partners and links

Site data lives in JSON files under `src/data/`. `src/data/schema.ts` validates them at build time and throws an error naming the file, entry and field.

- `site.json`: `siteUrl` (production origin), `repositoryUrl`, and `links.meetup`, `links.eventbrite`, `links.linkedin`.
- `team.json`: organizers in display order. Fields: `name`, `linkedin`, `photo`.
- `partners.json`: partners in display order. Fields: `name`, `url`, `years`, `logo`, `width`, `height` (intrinsic size of the optimized logo, integers).
- Rules: every URL starts with `https://`, names are unique and non-empty, image paths start with `/community/` and exist under `public/`.
- The team mirrors the root README. Keep current sponsors in sync and preserve previous years in the site register.

Add a partner logo:

1. Copy the original image to `assets-src/community/`.
2. Create an optimized copy named `<name>-optimized.webp` in `public/community/partners/` (`cwebp`, 320 px wide). Team photos go in `public/community/team/` (256 px).
3. Add the entry to `partners.json` with the real width and height.
4. Run `npm test` and the build: both fail when a referenced file is missing or a field is invalid.

## Deploy on Cloudflare Pages

Settings:

- Root directory: `site`.
- Build command: `npm run build`.
- Output directory: `dist`.
- Environment variable `NODE_VERSION`: `22.23.4` or later.
- Custom domain: attach `meetups.naomakers.com` in the Pages project. The origin is defined once as `siteUrl` in `src/data/site.json`.

Routing: `src/pages/404.astro` builds `dist/404.html` (bilingual, `noindex`), which Pages serves with status 404 for unknown paths. `public/_redirects` sends `/` to `/fr/` (302); the meta-refresh page at `dist/index.html` stays as a fallback.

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

## Programme, replays and directories

The homepage reads the public iCalendar feed at the Meetup group’s `/events/ical/` URL.
It renders the next event at build time. The Cloudflare Pages Function at
`/api/meetup-calendar` refreshes the agenda between builds, without credentials.
The browser checks again when the tab becomes visible and every five minutes.
Times are compared in Europe/Paris. Once a meetup ends, the next announcement
takes its place. With no upcoming announcement the homepage features the most
recent archived meetup, linking to its last recording when available.

An announcement can appear before its episode folder exists. Add the event to
the root index and its own README to publish the archive page, speakers, slides
and replays. Include the Meetup event URL so the homepage can match the live
announcement to that page even if the date changes.

The season poster uses the elephant illustration from the community slide in the S3E04 news deck.
The photograph of Le Palace comes from the Naomakers SHIFT archive. For a home-page edition preview,
add a WebP still from the talk to `public/editions/<episode-slug>.webp`. Episodes without a selected
still use their archive cover. The three previews for S5E04, S5E03 and S5E02 come from the PS Vita,
marketing second brain and Rodz presentations respectively.

YouTube links in the resources and the older standalone Replay format appear in the video player.
The speaker directory groups LinkedIn person profiles by profile identifier so spelling variants do
not split a speaker. Organisation and project links stay on the event as resources.

Each entry in `src/data/partners.json` has a `years` map. Use `major`, `minor`, or `unrecorded`
when the level is unknown. A year describes a documented appearance during the calendar year.
The initial register uses the repository partner lists (commits a1b42a3, 5f36625, cb84167,
49cbffd, f8d65b0 and 70b1211). The separate highlighted SII row is interpreted as major,
the second row as minor. The Gold/Silver partner slide in S5E01 confirms this hierarchy. For 2023 and early
2024, the sponsor slides in S1E02, S2E01, S2E02 and S2E04 also document Seyos, Le Wagon,
Snipr and Screeb. The register retains their historical platinum labels when documented.
The [opening slide from the April 2024 Nuit des meetups](../S2E08%20-%20Nuit%20des%20meetups/nuit-des-meetups.pdf#page=1)
also credits Seyos without specifying a sponsorship level.
