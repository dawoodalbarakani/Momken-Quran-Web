# Architecture Decisions

## ADR-0001 — Standalone Momken Quran Web repository
**Status:** Accepted

Maintain the web application in `dawoodalbarakani/Momken-Quran-Web`. It is a distinct product repository from the separate Momken Quran Android project; web implementation and deployment decisions do not change Android APK scope.

## ADR-0002 — Next.js full-stack web application
**Status:** Accepted

Use Next.js 15 App Router, React 19 and TypeScript for the Arabic-first RTL web application. Server route handlers own remote data access and API boundaries; browser components own QVP rendering and local interactions. Bun is used for deterministic CI dependency installation and scripts.

## ADR-0003 — Hafs Madinah Mushaf
**Status:** Accepted

Use Hafs 'an Asim and the KFGQPC Madinah Mushaf page layout from the pinned QVP data release. Do not mix qira'at, page editions, data versions or incompatible ornament sets. Other qiraat are exposed only as clearly labeled study/reference comparisons.

## ADR-0004 — QVP as the authoritative page renderer
**Status:** Accepted

Use the QVP JavaScript/WebAssembly runtime for page rendering, layout, hit-testing, selection, and highlights. The application owns the lifecycle of the runtime, the verified data repository and personal reader state. Never re-typeset or generate the authoritative Mushaf page from search or translation text.

## ADR-0005 — Verified immutable QVP data release
**Status:** Accepted

Pin QVP page data to v0.9.0. Validate the manifest and SHA-256 digest of the atlas, page files and word sidecars before decoding. Cache verified assets in IndexedDB; do not silently accept corrupt or mismatched assets.

## ADR-0006 — Browser-local personal state
**Status:** Accepted

Persist bookmarks, notes, favorites, reading position/history, preferences, Khatmah and Hifz progress locally in the browser. Audio uses Cache API and QVP data uses IndexedDB. No cloud account or cross-device sync is implied. Export/restore is the portability path until a separately reviewed sync design exists.

## ADR-0007 — PWA and offline reading
**Status:** Accepted

Provide an installable PWA with a service-worker app shell and durable local QVP asset caching. Offline guarantees must be based on assets actually cached and verified; do not imply that every page or every recitation is available offline merely because the app is installable.

## ADR-0008 — Study data remains separate from Quran page data
**Status:** Accepted

Tafsir, translations, tajweed, qiraat maps, search results and word morphology are separately sourced and labeled. Their failure or absence must not block the core Mushaf reader or alter displayed Quran text.

## ADR-0009 — Provenance and licensing
**Status:** Accepted

Track source versions, checksums, notices and rights independently for application code, QVP engine/data, KFGQPC artwork, ornaments, fonts, tafsir, translations and audio. The application source license remains undecided until a complete dependency and asset review.
