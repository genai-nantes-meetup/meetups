# Meetups site design

## Intent

Visitors browse GenAI Nantes meetup events and read the presentations (PDF or HTML) on the web, without cloning the repo.

## Goals

- List every event, newest first, grouped by year.
- One page per event: speakers, event links, slides, resources.
- View a PDF or HTML deck in the page, with a download link.
- French and English UI.
- A new event folder shows up with no site code change.

## Non-goals

- No change to files outside `site/`.
- No CI workflow, no analytics, no comments, no search (v1).
- No translation of event titles or READMEs.

## Anti-goals

- Site that breaks when a README has an odd format.
- Deploy that fails silently on a file over the host limit.

## Constraints

- Host: Cloudflare Pages. Limit 25 MB per file, 20 000 files per deploy.
- Repo has about 800 files, 548 MB. Five PDFs exceed or approach 25 MB.
- Existing events live in `SxExx - Title/` folders. Root `README.md` lists events as `- [YYYY-MM-DD - Title](./folder/)`.
- User rules: Astro for static pages, React for app parts, TypeScript, English code and comments.

## Approaches considered

1. **Build-time scanner (chosen).** Script reads root README and event READMEs, discovers files, copies them to `dist/`. No change outside `site/`.
2. `meta.json` per event. Cleaner data, but adds files to 45 existing folders. Rejected: user wants no change to existing folders.
3. Hand-written data file. Drifts as events are added. Rejected.

## Design

### Stack

Astro (static output) with one React island for the PDF viewer (`pdfjs-dist`). TypeScript. Atomic folders (`atoms`, `molecules`, `organisms`) and shared CSS tokens. No Storybook.

### Content pipeline

1. Parse root `../README.md`: date, title and folder per event, year from the `###` heading.
2. For each event folder, parse `README.md`: heading, speakers, event links, resources (links with a non-empty target).
3. Scan the folder for slides:
   - `*.pdf` files.
   - `*.html` files at folder level.
   - Subfolders that contain `index.html` (HTML decks such as `le-port-impossible/`).
4. Build `events.json` consumed by Astro pages.
5. After `astro build`, copy slide files and deck folders into `dist/slides/<event-slug>/`. Compress any PDF copy over 25 MB with Ghostscript. Fail the build if a file stays over 25 MB or the file count exceeds 20 000.

Malformed README: log a warning, keep the event with title and date from the root README only.

### Pages

- `/fr/` and `/en/` home: banner (`assets/cover.webp`), logo, events by year as cards (date, title, slide count). `/` redirects to `/fr/`.
- `/fr/events/<slug>/` and `/en/events/<slug>/`: speakers, event links (Meetup, Eventbrite, LinkedIn), resources, slide list, viewer.
- Viewer: PDF.js canvas with page navigation, loaded on click. HTML deck in a sandboxed iframe. Download or open-in-new-tab link always shown.

### Look

Meetup.com style: white page, card grid, group banner, rounded cards, one accent colour taken from the logo.

### i18n

UI strings in a typed dictionary (`fr`, `en`). Event content stays as written in the READMEs.

### Deploy

Cloudflare Pages. Root directory `site`, build command `npm run build`, output `dist`. Documented in `site/README.md`.

## Left to the builder

- Exact accent colour (read from logo).
- README parsing details for odd formats (Resources links, empty links).
- Ghostscript quality preset that gets each big PDF under 25 MB with readable text.
- Gates: `astro check`, unit tests for the parser, build check for file limits.
