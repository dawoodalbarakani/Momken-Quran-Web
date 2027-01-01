# Architecture

## Product boundary

Momken Quran Web is an Arabic-first, RTL Quran reading and study application built around the Hafs 'an Asim Madinah Mushaf. The Quran page artwork and Uthmani text are served from the pinned QVP data release; study services (tafsir, translations, tajweed, qiraat comparison, word morphology), recitation, memorisation, bookmarks, notes, Khatmah tracking and sharing are supporting features. Study metadata must never replace or rewrite the verified Mushaf page.

## Runtime

- Next.js 15 App Router, React 19 and TypeScript.
- Bun is the pinned CI package manager/runtime; Node.js 20+ is supported for local development.
- QVP JavaScript/WebAssembly runtime is served from `public/qvp`; `src/qvp/qvp-loader.ts` owns browser initialization.
- `QvpDataRepository` loads the immutable QVP v0.9.0 manifest, atlas, page data and word sidecars; it verifies SHA-256 before decoding and persists verified assets in IndexedDB.
- `components/MushafReader.tsx` owns the browser-side QVP engine lifecycle, page renderers, navigation, gestures, audio playback and modal orchestration.
- Reader preferences and personal reading state are persisted locally through `src/storage/reader-store.ts` using localStorage. Audio downloads use the Cache API. The service worker provides the installable PWA shell and static asset caching.
- API route handlers proxy pinned QVP assets and provide qiraat, tajweed, tafsir/translation, search and word lookup services.

## QVP compatibility and integrity contract

- Pin page data to `qvp/v0.9.0`; never use a floating latest release in production.
- `VERSION.json` defines version, format version, page count and SHA-256 digests.
- The expected corpus contains 604 pages. Atlas, page files and word sidecars must be verified against the manifest before QVP decodes them.
- The reader displays only QVP-rendered page data. Search normalization is a separate search representation and must never mutate displayed Uthmani text.
- Do not mix page data, engine runtime, ornaments, narration or Mushaf editions without an explicit compatibility and provenance review.

## Data lifecycle

1. Load the pinned QVP manifest through `/api/qvp`.
2. Validate release version, format version, page count and digest entries.
3. Fetch the atlas and the requested page/word sidecar.
4. Verify each asset's SHA-256 before decoding.
5. Decode through the QVP WASM runtime and validate page identity.
6. Cache verified immutable assets in IndexedDB for subsequent and offline reads.
7. Keep personal reading state local to the browser unless a future, separately reviewed sync design is approved.

## Storage boundaries

| Data | Storage | Authority |
|---|---|---|
| Mushaf atlas/pages/word sidecars | IndexedDB + verified QVP manifest | Pinned QVP release |
| Reader preferences, bookmarks, notes, history, Khatmah and Hifz state | localStorage | User's browser |
| Downloaded recitation audio | Cache API | Selected reciter/audio provider |
| App shell and static runtime assets | Service Worker Cache Storage | Current application build |
| Tafsir, translations, word morphology and search results | Server route + upstream cache | Identified upstream source |

Local browser storage is not a cloud backup. Users should use the application's export/restore feature when moving their personal state between browsers or devices.

## API boundaries

- `/api/qvp/[...asset]`: strict allowlist for manifest, atlas, page and sidecar assets from the pinned CDN.
- `/api/qiraat`: Kufi-to-other-system ayah numbering maps; it does not change the displayed Hafs page.
- `/api/tajweed`: verified annotation metadata; text snippets are exposed only when the upstream edition digest matches.
- `/api/tafsir`: separately labeled tafsir and translation sources.
- `/api/search`: normalized search query against a remote Quran search index; returned matches are references, not a source for page rendering.
- `/api/word`: word morphology, translation/transliteration and audio reference metadata.

External API failures must degrade the relevant study feature without blocking QVP page reading. External requests should have bounded timeouts and responses must be treated as untrusted data.

## Quality gates

- Lint, production build and production smoke tests pass in GitHub Actions.
- QVP release metadata and asset SHA-256 checks pass before decode.
- API routes reject malformed coordinates and disallowed QVP asset paths.
- Browser checks cover desktop, tablet and mobile layouts; exact viewport widths must be reported accurately when a browser provider imposes a minimum width.
- PWA manifest, service worker registration and offline asset behavior are verified.
- Quran display text is never generated, silently corrected, normalized or substituted.
- Licensing and provenance are tracked separately for application code, engine, Mushaf data/artwork, ornaments, fonts, tafsir, translations and audio.
