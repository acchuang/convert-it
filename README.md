# Convert-it — Universal File Converter

**[Live Demo → convert-it.oilygold.xyz](https://convert-it.oilygold.xyz)**

A bold, modern web app for converting files between popular formats — entirely in the browser. Your files never leave your device: no uploads, no accounts.

[![ci](https://img.shields.io/github/actions/workflow/status/acchuang/convert-it/ci.yml?branch=main&label=ci%20%2B%20deploy&style=flat-square)](https://github.com/acchuang/convert-it/actions/workflows/ci.yml)
[![repo](https://img.shields.io/badge/source-github-blue?style=flat-square)](https://github.com/acchuang/convert-it)
[![issues](https://img.shields.io/github/issues/acchuang/convert-it?style=flat-square)](https://github.com/acchuang/convert-it/issues)

## Features

- **Image conversions**: JPG ↔ PNG ↔ WebP ↔ BMP ↔ ICO ↔ GIF ↔ SVG, plus **HEIC** and **AVIF** decode. Output (JPEG/PNG/WebP) is encoded via **jSquash WASM** codecs, PNG is losslessly optimized with **oxipng**, and SVG is rasterized with **resvg-wasm** (bundled Noto Sans font) — no `canvas.toBlob` or `<img>`+canvas in the image path
- **Video conversions**: MP4 ↔ WebM ↔ AVI ↔ MOV ↔ MKV ↔ FLV, plus **animated WebP** output (FFmpeg WASM)
- **Audio conversions**: MP3 ↔ WAV ↔ AAC ↔ OGG ↔ FLAC ↔ M4A ↔ OPUS (FFmpeg WASM)
- **Audio extraction**: Extract audio tracks from video files
- **Data conversions**: CSV ↔ JSON ↔ XML ↔ YAML ↔ TSV ↔ HTML ↔ Excel
- **Document conversions**: TXT ↔ Markdown ↔ HTML ↔ PDF, plus **ePub export**
- **PDF as input**: convert PDF pages to PNG/JPG/WebP (single page, or all pages as a ZIP at 1×/2×/3× render scale) and extract text to TXT/HTML via **pdfium-wasm**
- **Configurable settings**: Quality, bitrate, CRF, delimiter, indentation per conversion
- **Drag & drop** with auto-detection of file category
- **Batch conversion** — convert all files at once with bulk format selector
- **Real-time progress** tracking for FFmpeg-based conversions
- **Preview panel** for text and image results with copy-to-clipboard
- **Conversion history** persisted in localStorage
- **Dark/light theme** with system preference detection, applied before first paint so there is no flash
- **i18n support** — English, 繁體中文, 简体中文, 日本語, Español
- **Degrades, doesn't crash** — with browser storage blocked, theme, language, and history fall back to memory for the session
- **File size limits** with early rejection (100MB images, 500MB video, 200MB audio)
- **Download all as ZIP** for batch results
- **PWA-ready** with manifest and app icons
- **Accessibility**: ARIA labels, focus-visible rings, reduced-motion support
- **Error boundary** — caught errors show a fallback UI instead of a white screen
- **No analytics, no tracking scripts, no cookies** — the only things stored on your device are your theme and language preferences
- **Client-side conversion** — your files never leave your browser. The only network traffic is the app itself plus a one-time ~10.5MB gzipped FFmpeg engine download (self-hosted same-origin on Cloudflare Pages) the first time you convert video or audio.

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

## Smoke Test

`npm test` covers the converters in isolation; the smoke run drives one pair per engine
through the real UI in a real browser and checks the downloaded bytes. Build and serve
`out/` first so the staged FFmpeg cores and `out/_headers` match production:

```bash
npm run fixtures   # writes .smoke-fixtures/ (once)
npm run smoke      # system Chrome
npm run smoke webkit
```

Chrome is used via Playwright's `channel: 'chrome'`, so no browser download is needed.
WebKit is not installed by default — run `npx playwright install webkit` first. Point the
run at a deployed build with `SMOKE_URL=https://… npm run smoke`.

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

- **Next.js 15** (App Router, static export)
- **TypeScript** (strict, zero type assertions)
- **Tailwind CSS** with CSS custom properties for theming
- **Framer Motion** for animations
- **FFmpeg WASM** for video/audio conversions
- **jSquash WASM** codecs (mozjpeg/libpng/libwebp) for image encoding, **oxipng** for lossless PNG optimization, **resvg-wasm** for SVG rasterization
- **pdfium-wasm** for PDF input (page render and text extraction)
- **libheif-js** for HEIC decode, native `createImageBitmap` for AVIF decode
- **In-house XLSX reader/writer** (`lib/xlsx.ts`, on jszip + fast-xml-parser) for Excel read/write
- **JSZip** for batch downloads, ePub generation, and multi-page PDF image zips
- **Cloudflare Pages** for static hosting (including gzipped FFmpeg cores) — no analytics or tracking scripts

## Adding More Formats

Edit `lib/converters.ts`:

1. Add your format to the `FORMATS` array
2. Add the converter function to `CONVERTER_REGISTRY` (key format: `sourceExt:targetExt`)
3. `CONVERSION_MAP` is auto-generated from the registry — no manual sync needed
4. Add conversion logic in the appropriate converter module (`lib/*.ts`)

## License

[MIT](https://github.com/acchuang/convert-it/blob/main/LICENSE)
