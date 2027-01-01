# مصحف ممكن — Momken Quran

**مصحف ممكن** — an Arabic-first **Next.js 15** RTL reader for the Madinah Mushaf (**Hafs 'an Asim**), powered by the **QVP** vector engine and verified immutable `v0.9.0` page data, with offline QVP page caching, audio playback, search, tafsir/translations/tajweed, memorization tools, and Khatmah tracking.

---

## Features (Next.js Web App)

- **Vector Mushaf Rendering & RTL Spread**: Renders all 604 Madinah Mushaf pages via QVP WebAssembly with strictly RTL navigation and swipe direction, pinch-zoom and pan, ornamental page/hizb cartouche footers, **sajdah indicators**, and a classic two-page RTL spread on wide screens (`>= 1024px`).
- **KFGQPC Surah Header Ornaments**: Choose between the classic vector banner and **6 authentic KFGQPC-traced SVG Surah headers** (*Mumtaza*, *Kabir*, *Qalon*, *Warsh*, *Douri*, *Shubah*) sourced from `quran-ws` (`SettingsModal`, `MushafOrnamentsOverlay`).
- **Themes & Display**: System, Light, Dark, and OLED black modes, plus optional thematic coloring for waqf signs, sifr markers, and ayah ornaments.
- **Word Menu & Ayah Bottom Sheet**:
  - Long-press (or right-click) a word to inspect its meaning, root, grammar, and pronunciation playback (`WordMenuModal` + `/api/word`), copy with or without diacritics, or search occurrences.
  - Tap or long-press an ayah mark to open the full ayah sheet (`AyahSheet`) with sajdah badges, a lazy-loaded **Qiraat ayah-numbering comparison card** across 5 readings (`/api/qiraat`), green bookmark, custom bookmarks, favorites, personal notes, recitation shortcuts, library access, and share cards.
- **Memorization (Hifz) Mode & Spaced Repetition**: Hide/reveal testing using native QVP masking (`block`, `hide`, `blur`), word/line reveal, **first-word recall hints** (`أول كلمة`), SM-2-lite **spaced repetition scheduling** (`صعب`, `جيد`, `سهل`) with a due review queue in the Khatmah drawer (`MemorizationBar`, `DrawerModal`), and ayah-range looping (`AudioControlsPopover`).
- **Audio Recitation & Offline Manager**: 16 Hafs reciters via EveryAyah, favorite reciters (`ReciterModal`), playback speed (`0.75x`–`2x`), repeat count (`1`, `3`, `5`, `10`, or infinite), sleep timer (`15m`, `30m`, `60m`, or end of page), Media Session controls, and a concurrency-limited **Page / Surah / Juz offline audio download manager** with per-reciter cache tracking.
- **Instant Search**: Hybrid local cache and server search API across the 604 Mushaf pages (`SearchModal` + `/api/search`).
- **Library (Tafsir, Translations & Tajweed)**: Integrated ayah library (`TafsirModal`) with selectable Arabic tafsirs (*Al-Mukhtasar*, *Al-Muyassar*, *Al-Sa'di*, *Al-Jalalayn*, *Ibn Kathir*), properly labeled translations (*English — Sahih International*, *Français — Muhammad Hamidullah*, *Bahasa Indonesia — Kemenag*, *اردو — فتح محمد جالندھری*, *Türkçe — Diyanet İşleri*) via `/api/tafsir`, and a **Tajweed** tab (`/api/tajweed`) with 7-topic color filtering, school filter, and disputed-rule indicators.
- **Ayah Share Cards**: Exportable PNG ayah cards (`ShareAyahModal`) with diacritics toggle and three visual themes (`parchment`, `forest`, `night`).
- **Khatmah, Progress & Backups**: Local persistence in `localStorage` for Khatmah plans, daily reading logs, Hifz review logs, bookmarks, favorites, notes, reading history, daily reminder notifications, and JSON backup export/import (`DrawerModal`, `SettingsModal`).
- **Keyboard Shortcuts & Accessibility**: Desktop shortcuts (`←`/`→`, `Space`, `M`, `S`, `/`, `?`, `Esc`) with an in-app guide (`ShortcutsModal`), ARIA dialog/status labels, and large RTL touch targets.
- **Offline PWA Support**: Web App Manifest (`app/manifest.ts`), install button (`PWAInstallButton`), app-shell service worker (`public/sw.js`) precaching the QVP WASM engine and KFGQPC SVG headers, and an Arabic offline connectivity banner (`PwaServiceWorkerRegister`).

---

## Data Integrity & Offline Storage

- The reader pins QVP page data release `v0.9.0` and fetches assets through `/api/qvp/[...asset]`.
- Every downloaded atlas, page file, and word sidecar is verified with **SHA-256** against `VERSION.json` before decoding (`src/qvp/qvp-data-repository.ts`).
- Verified assets are persisted locally in **IndexedDB** (`momken_quran_qvp_v090`), with a full-pack offline download manager and cache clear option in Settings.
- `/api/tajweed` enforces strict SHA-256 digest verification of `@quran.ws/tajwid-annotations` edition text before slicing snippets; when the upstream digest does not match, it safely omits text snippets and returns only verified rule metadata, school tags, and honest caveats.
- `/api/qiraat` maps Kufi ayah numbering across five readings via `@quran.ws/qiraat-ayah-map`, handling both `splits_into` and `merges_with_next`.
- Displayed Qur'anic text comes exclusively from verified QVP data and is never generated or silently altered. See [Data and content policy](docs/DATA_AND_CONTENT.md) and **About & Sources** inside Settings (`LicenseRef-KFGQPC` digital use only for KFGQPC Surah headers).

---

## Project Structure

```text
app/
  api/
    qiraat/route.ts           # Qiraat ayah numbering comparison (5 readings)
    qvp/[...asset]/route.ts   # Verified QVP asset proxy
    search/route.ts           # Server search across Mushaf pages
    tafsir/route.ts           # Tafsir & translation lookup
    tajweed/route.ts          # Verified Tajweed rule metadata & caveat API
    word/route.ts             # Word meaning, root, grammar & audio lookup
  globals.css                 # Tailwind CSS v4 styles
  layout.tsx                  # Root layout, metadata & SW registration
  manifest.ts                 # PWA manifest
  page.tsx                    # Entry point rendering MushafReader
components/                   # Reader, spread overlays, modals, sheets, SW banner
src/
  hooks/                      # Custom React hooks
  qvp/                        # QVP WASM loader, types, and IndexedDB repository
  storage/                    # Reader state persistence, reciters & library catalogs
  utils/                      # Arabic numerals, audio cache, Hifz SRS, share cards, reminders
public/
  assets/quran-ws/            # 6 vendored KFGQPC-traced SVG Surah headers
  qvp/                        # QVP JS/WASM runtime assets
  sw.js                       # App-shell & asset offline service worker
  pwa-*.png, icon.svg         # App icons
docs/                         # Original architecture, content policy, roadmap & ADRs
```

---

## Development

### Web App (Next.js 15)

Requires Node.js 20+ (or Bun).

```bash
npm install
npm run dev      # Starts dev server on http://localhost:3000
npm run lint     # Runs ESLint
npm run build    # Creates production build
npm run start    # Serves the production build on port 3000
```

---

## Engineering Documents

- [Architecture](docs/ARCHITECTURE.md)
- [Data and content policy](docs/DATA_AND_CONTENT.md)
- [Implementation roadmap](docs/ROADMAP.md)
- [Architecture decisions](docs/DECISIONS.md)
- [QVP integration task](https://github.com/dawoodalbarakani/momken-quran/issues/1)

---

## License

The application source license is not yet selected. Third-party engine code, Mushaf page data, recitations, tafsirs, translations, artwork, and fonts retain their respective licenses and attribution notices.
