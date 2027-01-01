# مصحف ممكن — Momken Quran

**مصحف ممكن** — an Arabic-first RTL reader for the Madinah Mushaf (**Hafs 'an Asim**), powered by the **QVP** vector engine and verified immutable `v0.9.0` page data.

This repository contains:
- A **Next.js 15** web reader (`app/`, `components/`, `src/`) with full offline QVP page caching, audio playback, search, tafsir/translations, memorization tools, and Khatmah tracking.
- The original **Flutter** project files and engineering specifications (`pubspec.yaml`, `lib/`, `docs/`, `test/`, `tool/`).

---

## Features (Next.js Web App)

- **Vector Mushaf Rendering & RTL Spread**: Renders all 604 Madinah Mushaf pages via QVP WebAssembly with strictly RTL navigation and swipe direction, pinch-zoom and pan, ornamental SVG Surah banners and page/hizb cartouche footers, and a classic two-page RTL spread on wide screens (`>= 1024px`).
- **Themes & Display**: System, Light, Dark, and OLED black modes, plus optional thematic coloring for waqf signs, sifr markers, and ayah ornaments.
- **Word Menu & Ayah Bottom Sheet**:
  - Long-press (or right-click) a word to inspect its meaning, root, grammar, and pronunciation playback (`WordMenuModal` + `/api/word`), copy with or without diacritics, or search occurrences.
  - Tap or long-press an ayah mark to open the full ayah sheet (`AyahSheet`) with the green bookmark, custom bookmarks, favorites, personal notes, recitation shortcuts, library access, and share cards.
- **Memorization (Hifz) Mode**: Hide/reveal testing using native QVP masking (`block`, `hide`, `blur`) with word-by-word and line reveal controls (`MemorizationBar`), paired with ayah-range looping (`AudioControlsPopover`).
- **Audio Recitation**: 16 Hafs reciters via EveryAyah, favorite reciters (`ReciterModal`), playback speed (`0.75x`–`2x`), repeat count (`1`, `3`, `5`, `10`, or infinite), sleep timer (`15m`, `30m`, `60m`, or end of page), Media Session controls, and current-page offline audio caching.
- **Instant Search**: Hybrid local cache and server search API across the 604 Mushaf pages (`SearchModal` + `/api/search`).
- **Library (Tafsir & Translations)**: Integrated ayah library (`TafsirModal` + `/api/tafsir`) with selectable Arabic tafsirs (*Al-Mukhtasar*, *Al-Muyassar*, *Al-Sa'di*, *Al-Jalalayn*, *Ibn Kathir*) and translations (*English — Sahih International*, *Français — Muhammad Hamidullah*, *Bahasa Indonesia — Kemenag*, *اردو — فتح محمد جالندھری*, *Türkçe — Diyanet İşleri*).
- **Ayah Share Cards**: Exportable PNG ayah cards (`ShareAyahModal`) with diacritics toggle and three visual themes (`parchment`, `forest`, `night`).
- **Khatmah, Progress & Backups**: Local persistence in `localStorage` for Khatmah plans, daily reading logs, bookmarks, favorites, notes, reading history, daily reminder notifications, and JSON backup export/import (`DrawerModal`, `SettingsModal`).
- **PWA Support**: Web App Manifest (`app/manifest.ts`), install button (`PWAInstallButton`), and app icons in `public/`.

---

## Data Integrity & Offline Storage

- The reader pins QVP page data release `v0.9.0` and fetches assets through `/api/qvp/[...asset]`.
- Every downloaded atlas, page file, and word sidecar is verified with **SHA-256** against `VERSION.json` before decoding (`src/qvp/qvp-data-repository.ts`).
- Verified assets are persisted locally in **IndexedDB** (`momken_quran_qvp_v090`), with a full-pack offline download manager and cache clear option in Settings.
- Displayed Qur'anic text comes exclusively from verified QVP data and is never generated or silently altered. See [Data and content policy](docs/DATA_AND_CONTENT.md).

---

## Project Structure

```text
app/
  api/
    qvp/[...asset]/route.ts   # Verified QVP asset proxy
    search/route.ts           # Server search across Mushaf pages
    tafsir/route.ts           # Tafsir & translation lookup
    word/route.ts             # Word meaning, root, grammar & audio lookup
  globals.css                 # Tailwind CSS v4 styles
  layout.tsx                  # Root layout & metadata
  manifest.ts                 # PWA manifest
  page.tsx                    # Entry point rendering MushafReader
components/                   # Reader, spread overlays, modals, and sheets
src/
  hooks/                      # Custom React hooks
  qvp/                        # QVP WASM loader, types, and IndexedDB repository
  storage/                    # Reader state persistence, reciters & library catalogs
  utils/                      # Arabic numerals, audio cache, share cards, reminders
public/
  qvp/                        # QVP JS/WASM runtime assets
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

### Companion Flutter App

The repository also retains the Flutter configuration and engineering docs (requires Flutter 3.22+ and Dart 3.6+):

```bash
bash tool/bootstrap_platforms.sh
flutter pub get
flutter analyze
flutter test
flutter build web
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
