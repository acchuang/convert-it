# Convert-it — Universal File Converter

**[Live Demo → convert-it.oilygold.xyz](https://convert-it.oilygold.xyz)**

A bold, modern web app for converting files between popular formats — entirely in the browser. Your files never leave your device: no uploads, no accounts.

[![ci](https://img.shields.io/github/actions/workflow/status/acchuang/convert-it/ci.yml?branch=main&label=ci%20%2B%20deploy&style=flat-square)](https://github.com/acchuang/convert-it/actions/workflows/ci.yml)
[![repo](https://img.shields.io/badge/source-github-blue?style=flat-square)](https://github.com/acchuang/convert-it)
[![issues](https://img.shields.io/github/issues/acchuang/convert-it?style=flat-square)](https://github.com/acchuang/convert-it/issues)

## Features

### Formats

- **Images**:
  - Read: JPG, PNG, WebP, AVIF, JPEG XL, GIF, BMP, ICO, SVG, HEIC and TIFF.
  - Write: JPG, PNG, WebP, AVIF, JPEG XL, BMP and ICO.
  - Encoding goes through WASM codecs (mozjpeg, libpng + oxipng, libwebp, libavif, libjxl), not `canvas.toBlob`.
  - SVG is rendered by resvg with a bundled font.
  - HEIC converts the primary photo, or every image as a ZIP.
- **Video**:
  - Convert between MP4, WebM, MOV, MKV, AVI, FLV, M4V and 3GP.
  - Also read MPEG, VOB, MPEG-TS/M2TS, WMV/ASF and F4V.
  - Make GIF (with a proper palette) or animated WebP.
- **Audio**:
  - Convert between MP3, WAV, AAC, OGG, FLAC, M4A, WMA and Opus.
  - Also read AIFF, AC3, DTS, WavPack, CAF and AMR, and extract the audio from any video.
- **Documents**:
  - Convert between TXT, Markdown, HTML and Word (DOCX).
  - Typeset PDFs with proper headings, lists, tables and CJK fonts.
  - Export EPUB 3 that passes W3C epubcheck.
- **PDF**:
  - Pages to PNG/JPG/WebP (one page, or all of them as a ZIP at 1×/2×/3×), and text to TXT/HTML.
  - Pick, reorder, rotate and split pages, compress, turn any image into a PDF, and merge PDFs and images.
- **OCR**: images and scanned PDFs to text in 8 languages, with tesseract.js running in a worker.
- **Subtitles**: SRT ⇄ VTT, re-timing, a plain-text transcript, and burning subtitles into a video.
- **Data**: CSV ⇄ JSON ⇄ XML ⇄ YAML ⇄ TSV ⇄ HTML ⇄ Excel (XLSX, all sheets if you like). CSV and TSV are streamed.

### Tools and controls

- **Media editing**:
  - Trim and cut on a scrubber.
  - Resize or mute video.
  - Presets (including lossless video), with quality, CRF, bitrate and speed controls underneath.
- **Faster video**:
  - Many video conversions run on the browser's own codecs (WebCodecs), with no FFmpeg download.
  - The rest use FFmpeg WASM, and its multi-threaded build on capable machines.
- **Photo metadata**:
  - Stripped by default, so a photo's location doesn't travel with it.
  - "Keep" and "keep without GPS" options.
  - A report of what the file carries and what will be removed.
- **Batch work**:
  - Drop whole folders; "Download all" rebuilds them in the ZIP.
  - Name outputs with a template (`{name}`, `{n}`, `{date}`, `{w}x{h}`…).
  - "Apply to other .EXT files", and Undo for Remove and Clear.
- **Paste and copy**:
  - Paste files, screenshots, a spreadsheet range (as TSV), JSON or rich text.
  - Copy image results to the clipboard.
- **Before/after preview** for images, with sizes; text previews with copy.
- **Unsupported files explain themselves**:
  - A misnamed file is read as what it really is.
  - Anything else says what it is and what to export it as.
- **Installable app**:
  - Works offline once saved ("Save for offline use").
  - "Open with" from the desktop, and a share target on mobile.

### Privacy, by design

- **Every conversion runs in your browser.** Files are never uploaded.
- **Network badge**:
  - The service worker counts every byte the app sends and receives, and shows the totals live above the drop zone.
  - "Sent" stays at 0 B.
- **No analytics, tracking scripts or cookies.** Conversion stats (counts per format pair) are kept on your device only, and leave it only if you press "Copy report".
- **Stored locally only**: recent history (can be turned off, which deletes it), theme, language and name template, plus app files cached for offline use. The About page lists all of it.
- **Security**:
  - Strict CSP with hashed inline scripts, and cross-origin isolation.
  - The FFmpeg engine (~10.5MB gzipped) comes from this same site, only the first time FFmpeg is needed, and its hashes are checked before it runs.

### Quality bars

- **CI checks** on every push:
  - Type-check, lint, format, 860+ unit tests (several on the real codecs) and a dependency audit.
  - A browser smoke suite with real codecs, which fails on any CSP violation.
  - axe-core accessibility checks (WCAG 2.1 AA, both themes) and an offline test.
- **UI**: 5 languages (English, 繁體中文, 简体中文, 日本語, Español), dark/light themes that don't flash, keyboard focus rings and reduced-motion support.
- **Size limits**: 100MB images, 500MB video, 200MB audio, 50MB documents, 100MB data.

## Design

- **Aesthetic**: Dark brutalist with acid-green (#C8FF00) accents, flame (#FF4D00) for images, ice (#00C2FF) for documents
- **Fonts**: Bebas Neue (display) + DM Sans (body) + DM Mono (monospace)
- **Motion**: Framer Motion for card animations and status transitions

## Getting Started

```bash
git clone https://github.com/acchuang/convert-it.git
cd convert-it
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`predev` and `prebuild` run `scripts/stage-ffmpeg.mjs`, which verifies and stages both
`@ffmpeg/core` and `@ffmpeg/core-mt` from `node_modules` into `public/ffmpeg/` (gzipped
`.wasm.gz` so each file fits under Cloudflare Pages' 25 MiB limit). No `.env.local` is
required. Optional `NEXT_PUBLIC_FFMPEG_BASE_URL` and `NEXT_PUBLIC_FFMPEG_MT_BASE_URL`
overrides are in `.env.example`.

## Build for Production

```bash
npm run build
```

The static export is output to the `out/` directory. Deploy it to any static host (Cloudflare Pages, Vercel, Netlify, etc.).

## Deploying

The Cloudflare Pages project is **direct upload** — it is not connected to this Git repo, so
pushing alone builds nothing on Cloudflare's side. Pushing to `main` runs
[`ci.yml`](.github/workflows/ci.yml), which typechecks, lints, tests, builds, and then uploads
`out/` with `wrangler pages deploy`. It needs two repo secrets:

| Secret                  | Value                                                |
| ----------------------- | ---------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | API token with **Account → Cloudflare Pages → Edit** |
| `CLOUDFLARE_ACCOUNT_ID` | `d583c243261fbfe8d012005d5b59bfeb`                   |

To deploy by hand:

```bash
npm run build
npx wrangler pages deploy out --project-name convert-it --branch main
```

## Browser Tests

`npm test` covers the converters in isolation. The browser suites drive the real UI against
the built site, served with its production headers (`out/_headers`):

```bash
npm run fixtures   # writes .smoke-fixtures/ (once)
npm run build      # also stages both FFmpeg cores into public/ffmpeg/
npm run serve      # port 3000; restart it after each build
npm run smoke      # one pair per engine; checks the output bytes, fails on CSP violations
npm run a11y       # axe-core, WCAG 2.1 AA, both themes
node scripts/offline-smoke.mjs   # service worker, with the server really stopped
```

Chrome is used via Playwright's `channel: 'chrome'`, so no browser download is needed. Set
`SMOKE_CHROMIUM_PATH` to use another Chromium. `npm run smoke webkit` runs on WebKit, after
`npx playwright install webkit`. Point the smoke suite at a deployed build with
`SMOKE_URL=https://… npm run smoke`.

## Hosting the FFmpeg Core

Each uncompressed FFmpeg core (`ffmpeg-core.wasm`) is ~31 MB, which exceeds Cloudflare
Pages' 25 MiB per-file limit. Instead of using a separate R2 bucket or third-party CDN,
[`scripts/stage-ffmpeg.mjs`](scripts/stage-ffmpeg.mjs) stages both `@ffmpeg/core@0.12.10`
and `@ffmpeg/core-mt@0.12.10` from `devDependencies` into `public/ffmpeg/` (gitignored):

- `.js` files are copied verbatim.
- Each `ffmpeg-core.wasm` is gzip-compressed at level 9 into `ffmpeg-core.wasm.gz`
  (~10–11 MiB, well under Pages' 25 MiB limit).
- Every source file is checked against `FFMPEG_CORE_SHA256` / `FFMPEG_CORE_MT_SHA256`
  in [`lib/audio-video-converters.ts`](lib/audio-video-converters.ts) before staging.
- At runtime, the browser fetches the `.wasm.gz` file same-origin, decompresses it via
  `DecompressionStream('gzip')`, and checks the SHA-256 of the uncompressed bytes before
  creating a `blob:` URL for the worker.

`predev` and `prebuild` run `scripts/stage-ffmpeg.mjs` automatically; you can also run
`npm run stage-ffmpeg` manually.

### Multi-threaded core

Every page is cross-origin isolated (COOP + COEP in `out/_headers`), so browsers can run
`@ffmpeg/core-mt`, which encodes video 2–3× faster on a 4-core machine. Both cores are
staged by default; the app uses `@ffmpeg/core-mt` when the device qualifies (isolated,
4+ cores, 4+ GB where the browser reports memory), and falls back to the single-threaded
core if it fails to load or crashes. CI runs `SMOKE_EXPECT_MT=1` so a silent fallback
fails the build. Set `NEXT_PUBLIC_FFMPEG_MT_BASE_URL=''` at build time to disable it.

### Upgrading `@ffmpeg/core`

1. Bump the pinned exact versions of `@ffmpeg/core` and `@ffmpeg/core-mt` in `devDependencies`.
2. Update `FFMPEG_CORE_SHA256`, `FFMPEG_CORE_MT_SHA256`, `DEFAULT_FFMPEG_BASE_URL`, and
   `DEFAULT_FFMPEG_MT_BASE_URL` in `lib/audio-video-converters.ts`.
3. Run `npm run stage-ffmpeg`, `npm test`, and `SMOKE_EXPECT_MT=1 npm run smoke`.

## Tech Stack

- **Next.js 15** (App Router, static export), **TypeScript** (strict), **Tailwind CSS**, **Framer Motion**
- **Video/audio**: WebCodecs + **mediabunny**, then **FFmpeg WASM** (single- or multi-threaded core, served gzipped from the site itself)
- **Images**: **jSquash** WASM codecs (mozjpeg, libpng, libwebp, libavif, libjxl), **oxipng**, **resvg-wasm**, **libheif-js**, **UTIF** (TIFF), **exifr** (metadata)
- **PDF**: **PDFium WASM** (render, text), **pdf-lib** (page tools), **jsPDF** with Noto font subsets (typesetting)
- **Documents**: **mammoth** (DOCX in), an in-house DOCX writer, **marked**, **Turndown**, an in-house EPUB 3 writer
- **OCR**: **tesseract.js**, self-hosted with its language data
- **Data**: **Papa Parse** (streaming), **fast-xml-parser**, **yaml**, and an in-house XLSX reader/writer on **JSZip**
- **Cloudflare Pages** for hosting, FFmpeg cores included. No analytics or tracking scripts.

## Adding More Formats

1. Add the format to `FORMATS` in `lib/formats.ts`: its extension, label, MIME type and category. Another spelling of an existing format gets `aliasOf`.
2. Add one `add(from, to, run, settings)` line per pair in `lib/converters.ts`. It is the single registry: `CONVERSION_MAP`, the target menus, the settings panel, the worker pool and the `/convert/*` pages all read it.
3. Put the conversion logic in the matching module under `lib/`.
4. Update the snapshot (`npx vitest run -u lib/__tests__/registry.test.ts`) and the manifest's `file_handlers` and `share_target` lists, which `manifest.test.ts` keeps in step with the registry.

See [`AGENTS.md`](AGENTS.md) for the contracts each engine follows.

## License

[MIT](https://github.com/acchuang/convert-it/blob/main/LICENSE)
