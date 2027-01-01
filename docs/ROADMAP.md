# Implementation Roadmap

This roadmap describes the current Next.js web repository. It does not describe the separate Android APK project.

## Phase 0 — Web foundation
- [x] Public repository and Next.js 15 / React 19 / TypeScript application.
- [x] Arabic-first RTL shell and responsive reader layout.
- [x] Bun-based GitHub Actions workflow with lint and production build.
- [x] Pinned QVP v0.9.0 data contract and strict asset proxy allowlist.

## Phase 1 — Quran page engine
- [x] Integrate QVP JavaScript/WebAssembly runtime.
- [x] Load the 604-page Hafs Madinah atlas and QVP page files.
- [x] Verify manifest metadata and SHA-256 before decoding.
- [x] Render the Mushaf page and navigate between pages.
- [x] Word hit testing, ayah selection, RTL spread, zoom and page gestures.
- [x] Surah headers, page/hizb decorations and sajdah indicators.

## Phase 2 — Local state and offline capabilities
- [x] IndexedDB cache for verified QVP assets.
- [x] Browser-local reader state, bookmarks, favorites, notes, history and preferences.
- [x] PWA manifest, service-worker registration and app-shell caching.
- [x] Audio Cache API and recitation download controls.
- [ ] Automated browser tests for offline restart, cache eviction and corrupted-cache recovery.
- [ ] Prove full-pack download completion, storage quota handling and rollback behavior on supported browsers.

## Phase 3 — Reader and study experience
- [x] Surah/page navigation and reading position persistence.
- [x] Tafsir and translation library with source labels.
- [x] Tajweed annotations with strict edition digest verification and caveats.
- [x] Qiraat ayah-numbering comparison.
- [x] Word morphology, translation/transliteration and word audio references.
- [x] Search, copy/share cards, Hifz review scheduling and Khatmah tracking.
- [ ] Add comprehensive interaction-level browser coverage for all reader sheets, menus and audio controls.

## Phase 4 — Reliability and quality
- [x] Production smoke test command and CI integration.
- [x] Verify homepage RTL shell, PWA manifest/icons, service-worker QVP asset path, QVP assets, qiraat and tajweed API behavior.
- [x] Extend smoke coverage to search, word lookup, tafsir and QVP invalid-asset handling.
- [ ] Add deterministic unit tests for QVP manifest parsing, digest mismatch, Hifz scheduling and local-state migration (test suite added; awaiting CI execution).
- [ ] Add accessibility checks for keyboard navigation, focus restoration, screen-reader labels and reduced motion.
- [ ] Verify 390px and smaller viewport behavior with a browser that supports the requested viewport width.

## Phase 5 — Release integrity
- [ ] Verify all 604 QVP page assets against the pinned manifest in a reproducible release audit.
- [ ] Compare representative pages and page boundaries against an authorized printed Mushaf.
- [ ] Complete license and attribution review for all bundled and remote content.
- [ ] Add release notes, versioning and a documented recovery/rollback procedure.
- [ ] Run production browser regression after every deployment.
