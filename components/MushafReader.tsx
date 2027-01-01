"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  Calendar,
  ChevronDown,
  CloudOff,
  Columns2,
  Eye,
  EyeOff,
  FileEdit,
  Keyboard,
  List,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";
import AudioControlsPopover, {
  formatSleepCountdown,
  type AyahRangeLoopConfig,
  type SleepTimerMode,
} from "@/components/AudioControlsPopover";
import AyahSheet, { type PlayUntilMode } from "@/components/AyahSheet";
import DrawerModal, { type DrawerTab } from "@/components/DrawerModal";
import MemorizationBar from "@/components/MemorizationBar";
import {
  MushafOrnamentsOverlay,
  PageCartoucheFooter,
  type SurahHeaderBox,
} from "@/components/MushafOrnamentsOverlay";
import ReciterModal from "@/components/ReciterModal";
import SearchModal from "@/components/SearchModal";
import SettingsModal from "@/components/SettingsModal";
import ShareAyahModal from "@/components/ShareAyahModal";
import ShortcutsModal from "@/components/ShortcutsModal";
import TafsirModal from "@/components/TafsirModal";
import TodayModal from "@/components/TodayModal";
import WordMenuModal, { type SelectedWord } from "@/components/WordMenuModal";
import { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
import { getExactWordIndex, getWordIndexAtPoint, getShortTapAction } from "@/src/qvp/word-hit.mjs";
import { initQvpWebEngine } from "@/src/qvp/qvp-loader";
import type {
  QvpAtlas,
  QvpCanvasRenderer,
  QvpEngine,
  QvpGlobalNamespace,
  QvpPage,
  QvpView,
} from "@/src/qvp/types";
import {
  ayahAudioUrl,
  DEFAULT_STATE,
  loadReaderState,
  RECITERS,
  saveReaderState,
  type AyahNote,
  type BookmarkEntry,
  type FavoriteAyah,
  type HifzRating,
  type MemorizationMaskStyle,
  type ReaderPersistedState,
} from "@/src/storage/reader-store";
import { juzLabel, toArabicDigits } from "@/src/utils/arabic";
import { resolvePlayableAudioUrl } from "@/src/utils/audio-cache";
import {
  computeNextHifzReview,
  formatRelativeReview,
  getDueHifzReviews,
} from "@/src/utils/hifz";
import { getUiStrings } from "@/src/utils/i18n";
import {
  getReaderPageTopPadding,
  shouldFillReaderPageHeight,
} from "@/src/utils/reader-layout";
import { localDateKey, sendReadingNotification } from "@/src/utils/reminders";
import {
  EASE_ARCHIVAL,
  SPRING_PILL,
  TRANSITION_CHROME,
  TRANSITION_PAGE_TURN,
} from "@/src/utils/motion";

const IDENTITY_VIEW: QvpView = { scale: 1, offsetX: 0, offsetY: 0 };

interface SelectedAyah {
  surah: number;
  ayah: number;
  surahName: string;
  text: string;
}

type ActiveModal =
  | { type: "drawer"; tab: DrawerTab }
  | { type: "today" }
  | { type: "search"; initialQuery?: string }
  | { type: "settings" }
  | { type: "reciters" }
  | {
      type: "tafsir";
      surah: number;
      ayah: number;
      surahName: string;
      text: string;
    }
  | {
      type: "share";
      surah: number;
      ayah: number;
      page: number;
      surahName: string;
      textWithDiacritics: string;
      textWithoutDiacritics: string;
    }
  | { type: "shortcuts" }
  | null;

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export default function MushafReader() {
  const repositoryRef = useRef<QvpDataRepository | null>(null);
  const qvpRef = useRef<QvpGlobalNamespace | null>(null);
  const engineRef = useRef<QvpEngine | null>(null);
  const atlasRef = useRef<QvpAtlas | null>(null);
  const pageRef = useRef<QvpPage | null>(null);
  const rendererRef = useRef<QvpCanvasRenderer | null>(null);
  const companionPageRef = useRef<QvpPage | null>(null);
  const companionRendererRef = useRef<QvpCanvasRenderer | null>(null);
  const viewRef = useRef<QvpView>({ ...IDENTITY_VIEW });
  const selectionHighlightRef = useRef<number>(0);
  const audioHighlightRef = useRef<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pageAnimRef = useRef<HTMLDivElement | null>(null);
  const ornamentsLayerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const companionStageRef = useRef<HTMLDivElement | null>(null);
  const companionOrnamentsLayerRef = useRef<HTMLDivElement | null>(null);
  const companionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageTurnDirRef = useRef<1 | -1>(1);
  const rafRef = useRef<number | null>(null);
  const drawFrameRef = useRef<() => void>(() => {});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobRevokeRef = useRef<(() => void) | null>(null);
  const playRequestSeqRef = useRef<number>(0);
  const repeatRemainingRef = useRef<number>(1);
  const playLimitRef = useRef<{
    mode: "continuous" | PlayUntilMode;
    remaining?: number;
    stopOnSurahChange?: number;
  }>({ mode: "continuous" });

  const [initializing, setInitializing] = useState(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [previousJumpPage, setPreviousJumpPage] = useState<number | null>(null);
  const [sliderDraft, setSliderDraft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pageRevision, setPageRevision] = useState(0);
  const [companionRevision, setCompanionRevision] = useState(0);
  const [companionPageLoaded, setCompanionPageLoaded] = useState<number | null>(
    null
  );
  const [surahHeaders, setSurahHeaders] = useState<SurahHeaderBox[]>([]);
  const [companionSurahHeaders, setCompanionSurahHeaders] = useState<
    SurahHeaderBox[]
  >([]);

  const prefersReducedMotion = useReducedMotion();
  const [systemDark, setSystemDark] = useState(false);
  const [isWideScreen, setIsWideScreen] = useState(false);
  const [state, setState] = useState<ReaderPersistedState>(DEFAULT_STATE);
  const [stateHydrated, setStateHydrated] = useState(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [audioControlsOpen, setAudioControlsOpen] = useState(false);
  const [memorizationActive, setMemorizationActive] = useState(false);
  const [hiddenWordCount, setHiddenWordCount] = useState(0);
  const [rangeLoop, setRangeLoop] = useState<AyahRangeLoopConfig>({
    enabled: false,
    mode: "page",
    startIndex: 0,
    endIndex: 0,
  });
  const [shadowCountdown, setShadowCountdown] = useState<number | null>(null);
  const [autoTurnProgress, setAutoTurnProgress] = useState(0);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [selectedAyah, setSelectedAyah] = useState<SelectedAyah | null>(null);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | null>(null);

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioBuffering, setAudioBuffering] = useState(false);
  const [playingAyah, setPlayingAyah] = useState<{
    surah: number;
    ayah: number;
  } | null>(null);
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>("off");
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    pinching: boolean;
    lastPinchDist: number;
  } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const pageNumberRef = useRef(pageNumber);
  pageNumberRef.current = pageNumber;
  const loadingPageRef = useRef(loadingPage);
  loadingPageRef.current = loadingPage;
  const reciterIdRef = useRef(state.reciterId);
  reciterIdRef.current = state.reciterId;
  const audioPlayingRef = useRef(audioPlaying);
  audioPlayingRef.current = audioPlaying;
  const audioRepeatCountRef = useRef(state.audioRepeatCount);
  audioRepeatCountRef.current = state.audioRepeatCount;
  const audioSpeedRef = useRef(state.audioSpeed);
  audioSpeedRef.current = state.audioSpeed;
  const sleepModeRef = useRef(sleepMode);
  sleepModeRef.current = sleepMode;
  const memorizationActiveRef = useRef(memorizationActive);
  memorizationActiveRef.current = memorizationActive;
  const rangeLoopRef = useRef(rangeLoop);
  rangeLoopRef.current = rangeLoop;
  const audioShadowGapRef = useRef(state.audioShadowGapSeconds);
  audioShadowGapRef.current = state.audioShadowGapSeconds;
  const shadowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shadowIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const t = useMemo(() => getUiStrings(state.locale), [state.locale]);

  const isDark =
    state.theme === "dark" || (state.theme === "system" && systemDark);
  const oledActive = isDark && state.oledBlack;

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === state.reciterId) ?? RECITERS[0],
    [state.reciterId]
  );

  const showMessage = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    const saved = loadReaderState();
    setState(saved);
    setPageNumber(saved.lastPage);
    setStateHydrated(true);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(media.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);

    const wideMedia = window.matchMedia("(min-width: 1024px)");
    setIsWideScreen(wideMedia.matches);
    const onWideChange = (e: MediaQueryListEvent) => setIsWideScreen(e.matches);
    wideMedia.addEventListener("change", onWideChange);

    return () => {
      media.removeEventListener("change", onChange);
      wideMedia.removeEventListener("change", onWideChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    if (!stateHydrated) return;
    saveReaderState({ ...state, lastPage: pageNumber });
  }, [pageNumber, state, stateHydrated]);

  const pageMeta = useMemo(() => {
    const atlas = atlasRef.current;
    const page = pageRef.current;
    if (!atlas)
      return {
        surahNumber: null as number | null,
        surahName: "",
        surahNames: [] as string[],
        juz: null as number | null,
        hizbNumber: null as number | null,
        sajdahs: [] as Array<{ surah: number; ayah: number }>,
      };
    const range = atlas.pageRange(pageNumber);
    if (!range)
      return {
        surahNumber: null as number | null,
        surahName: "",
        surahNames: [] as string[],
        juz: null as number | null,
        hizbNumber: null as number | null,
        sajdahs: [] as Array<{ surah: number; ayah: number }>,
      };
    const [surahNumber, ayahNum] = range.first;
    const surahName = atlas.surah(surahNumber)?.arabic ?? "";
    const surahNames = page
      ? page.surahs().map((s) => s.arabic)
      : surahName
        ? [surahName]
        : [];
    const juz = atlas.juzOf(surahNumber, ayahNum);
    const hizbNumber = page
      ? (page.divisions().find((d) => d.division === "hizb")?.number ?? null)
      : null;
    const sajdahs = page
      ? page.sajdahs().map((s) => ({ surah: s.surah, ayah: s.ayah }))
      : [];
    return { surahNumber, surahName, surahNames, juz, hizbNumber, sajdahs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageRevision, initializing]);

  const pageAyahKeys = useMemo<[number, number][]>(() => {
    const page = pageRef.current;
    if (!page) return [];
    return page.ayahKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageRevision, initializing]);

  const spreadActive =
    isWideScreen &&
    state.spreadEnabled &&
    !initializing &&
    !error &&
    !memorizationActive;

  const spreadActiveRef = useRef(spreadActive);
  spreadActiveRef.current = spreadActive;

  const companionPageNumber = useMemo<number | null>(() => {
    if (!spreadActive) return null;
    if (pageNumber % 2 === 1) {
      return pageNumber < 604 ? pageNumber + 1 : null;
    }
    return pageNumber - 1 >= 1 ? pageNumber - 1 : null;
  }, [pageNumber, spreadActive]);

  const companionMeta = useMemo(() => {
    const atlas = atlasRef.current;
    const comp = companionPageRef.current;
    if (!atlas || !companionPageNumber) {
      return {
        surahName: "",
        surahNames: [] as string[],
        juz: null as number | null,
        hizbNumber: null as number | null,
      };
    }
    const range = atlas.pageRange(companionPageNumber);
    if (!range) {
      return {
        surahName: "",
        surahNames: [] as string[],
        juz: null as number | null,
        hizbNumber: null as number | null,
      };
    }
    const [surahNumber, ayahNum] = range.first;
    const surahName = atlas.surah(surahNumber)?.arabic ?? "";
    const surahNames =
      comp && companionPageLoaded === companionPageNumber
        ? comp.surahs().map((s) => s.arabic)
        : surahName
          ? [surahName]
          : [];
    const juz = atlas.juzOf(surahNumber, ayahNum);
    const hizbNumber =
      comp && companionPageLoaded === companionPageNumber
        ? (comp.divisions().find((d) => d.division === "hizb")?.number ?? null)
        : null;
    return { surahName, surahNames, juz, hizbNumber };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companionPageLoaded, companionPageNumber, companionRevision, initializing]);

  const drawFrame = useCallback(() => {
    const page = pageRef.current;
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!page || !renderer || !canvas) return;

    const anim = page.tick(performance.now());
    const dpr = window.devicePixelRatio || 1;
    renderer.draw(page, viewRef.current, dpr);

    if (ornamentsLayerRef.current) {
      const v = viewRef.current;
      ornamentsLayerRef.current.style.transform = `translate3d(${v.offsetX}px, ${v.offsetY}px, 0) scale(${v.scale})`;
    }

    if (anim) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        drawFrameRef.current();
      });
    }
  }, []);

  useEffect(() => {
    drawFrameRef.current = drawFrame;
  }, [drawFrame]);

  const highlightAyahOnPage = useCallback(
    (kind: "selection" | "audio", surah: number, ayah: number) => {
      const page = pageRef.current;
      const qvp = qvpRef.current;
      if (!page || !qvp) return;

      const ref =
        kind === "selection" ? selectionHighlightRef : audioHighlightRef;
      if (ref.current !== 0) {
        page.removeHighlight(ref.current);
        ref.current = 0;
      }

      ref.current = page.highlight(qvp.T.ayah(surah, ayah), {
        mode: "band",
        band: kind === "audio" ? "#176B5240" : "#176B5233",
        ms: 180,
        layer: kind === "audio" ? qvp.LAYER.HIGHLIGHT : qvp.LAYER.SELECTION,
      });
      drawFrame();
    },
    [drawFrame]
  );

  const highlightWordOnPage = useCallback(
    (wordIndex: number) => {
      const page = pageRef.current;
      const qvp = qvpRef.current;
      if (!page || !qvp) return;

      if (selectionHighlightRef.current !== 0) {
        page.removeHighlight(selectionHighlightRef.current);
        selectionHighlightRef.current = 0;
      }

      selectionHighlightRef.current = page.highlight(qvp.T.word(wordIndex), {
        mode: "both",
        band: "#176B5238",
        ink: isDark ? "#7FD1A6" : "#176B45",
        ms: 150,
        layer: qvp.LAYER.SELECTION,
      });
      drawFrame();
    },
    [drawFrame, isDark]
  );

  const clearSelection = useCallback(() => {
    const page = pageRef.current;
    if (page && selectionHighlightRef.current !== 0) {
      page.removeHighlight(selectionHighlightRef.current);
      selectionHighlightRef.current = 0;
      drawFrame();
    }
    setSelectedAyah(null);
    setSelectedWord(null);
  }, [drawFrame]);

  const clearAudioHighlight = useCallback(() => {
    const page = pageRef.current;
    if (page && audioHighlightRef.current !== 0) {
      page.removeHighlight(audioHighlightRef.current);
      audioHighlightRef.current = 0;
      drawFrame();
    }
  }, [drawFrame]);

  const recordPageVisit = useCallback(
    (pgNum: number, atlas: QvpAtlas | null) => {
      if (!atlas) return;
      const range = atlas.pageRange(pgNum);
      const surahName = range
        ? atlas.surah(range.first[0])?.arabic ?? `صفحة ${toArabicDigits(pgNum)}`
        : `صفحة ${toArabicDigits(pgNum)}`;
      setState((prev) => {
        if (prev.history[0]?.page === pgNum) return prev;
        const nextHistory = [
          { page: pgNum, surahName, openedAt: Date.now() },
          ...prev.history.filter((h) => h.page !== pgNum),
        ].slice(0, 40);
        return { ...prev, history: nextHistory };
      });
    },
    []
  );

  const layoutCurrentPage = useCallback(() => {
    const page = pageRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!page || !stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    const viewportW = Math.max(1, rect.width);
    const viewportH = Math.max(1, rect.height);
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.max(1, Math.round(viewportW * dpr));
    canvas.height = Math.max(1, Math.round(viewportH * dpr));

    page.clearStyles();
    page.setDefaultColor(isDark ? "#ECE7DC" : "#24201B");
    if (state.thematicBreakdown) {
      page.theme({
        ink: isDark ? "#ECE7DC" : "#24201B",
        diacritics: isDark ? "#CFC6B8" : "#4A3E31",
        dots: isDark ? "#ECE7DC" : "#1F1B17",
        waqf: isDark ? "#E6B450" : "#B45309",
        sifr: isDark ? "#7FD1A6" : "#176B45",
        ayahMark: isDark ? "#C49E59" : "#9E783B",
        numeral: isDark ? "#ECE7DC" : "#24201B",
        headers: isDark ? "#ECE7DC" : "#24201B",
      });
    } else {
      page.theme({
        ink: isDark ? "#ECE7DC" : "#24201B",
        ayahMark: isDark ? "#A68E6E" : "#C5A87D",
        numeral: isDark ? "#ECE7DC" : "#24201B",
        headers: isDark ? "#ECE7DC" : "#24201B",
      });
    }

    const padTop = getReaderPageTopPadding(viewportH, controlsVisible);
    const padBottom = viewportH >= 680 ? 122 : 104;

    const layout = page.layout({
      viewportW,
      viewportH,
      padTop,
      padBottom,
      padLeft: 0,
      padRight: 0,
      fillHeight: shouldFillReaderPageHeight(page.page),
    });

    setSurahHeaders(page.surahHeadersView());

    const engine = engineRef.current;
    if (engine) {
      viewRef.current = engine.viewClamp(
        viewRef.current,
        layout.contentW,
        layout.contentH,
        viewportW,
        viewportH
      );
    }

    drawFrame();
  }, [controlsVisible, drawFrame, isDark, state.thematicBreakdown]);

  const layoutCompanionPage = useCallback(() => {
    const comp = companionPageRef.current;
    const stage = companionStageRef.current;
    const canvas = companionCanvasRef.current;
    const renderer = companionRendererRef.current;
    if (!comp || !stage || !canvas || !renderer) return;

    const rect = stage.getBoundingClientRect();
    const viewportW = Math.max(1, rect.width);
    const viewportH = Math.max(1, rect.height);
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.max(1, Math.round(viewportW * dpr));
    canvas.height = Math.max(1, Math.round(viewportH * dpr));

    comp.clearStyles();
    comp.setDefaultColor(isDark ? "#ECE7DC" : "#24201B");
    if (state.thematicBreakdown) {
      comp.theme({
        ink: isDark ? "#ECE7DC" : "#24201B",
        diacritics: isDark ? "#CFC6B8" : "#4A3E31",
        dots: isDark ? "#ECE7DC" : "#1F1B17",
        waqf: isDark ? "#E6B450" : "#B45309",
        sifr: isDark ? "#7FD1A6" : "#176B45",
        ayahMark: isDark ? "#C49E59" : "#9E783B",
        numeral: isDark ? "#ECE7DC" : "#24201B",
        headers: isDark ? "#ECE7DC" : "#24201B",
      });
    } else {
      comp.theme({
        ink: isDark ? "#ECE7DC" : "#24201B",
        ayahMark: isDark ? "#A68E6E" : "#C5A87D",
        numeral: isDark ? "#ECE7DC" : "#24201B",
        headers: isDark ? "#ECE7DC" : "#24201B",
      });
    }

    const padTop = getReaderPageTopPadding(viewportH, controlsVisible);
    const padBottom = viewportH >= 680 ? 122 : 104;

    comp.layout({
      viewportW,
      viewportH,
      padTop,
      padBottom,
      padLeft: 0,
      padRight: 0,
      fillHeight: shouldFillReaderPageHeight(comp.page),
    });

    setCompanionSurahHeaders(comp.surahHeadersView());
    renderer.draw(comp, IDENTITY_VIEW, dpr);
  }, [controlsVisible, isDark, state.thematicBreakdown]);

  const applyMemorizationMask = useCallback(
    (
      page: QvpPage,
      active: boolean,
      style: MemorizationMaskStyle,
      dark: boolean
    ) => {
      const qvp = qvpRef.current;
      if (!qvp) return;
      if (!active) {
        page.unmask();
        setHiddenWordCount(0);
        drawFrame();
        return;
      }
      page.maskOptions({
        blockColor: dark ? "#3A4038" : "#DFD3BF",
        padX: 2,
        padY: 1,
        radius: 4,
      });
      page.mask(qvp.T.page(), style);
      setHiddenWordCount(page.maskHidden().length);
      drawFrame();
    },
    [drawFrame]
  );

  const initialize = useCallback(async () => {
    setInitializing(true);
    setError(null);

    if (!repositoryRef.current) {
      repositoryRef.current = new QvpDataRepository();
    }
    const repository = repositoryRef.current;
    const initialPage = loadReaderState().lastPage;

    let engine: QvpEngine | null = null;
    let atlas: QvpAtlas | null = null;
    let page: QvpPage | null = null;
    let cancelled = false;

    try {
      const initialized = await initQvpWebEngine();
      engine = initialized.engine;
      qvpRef.current = initialized.qvp;

      atlas = await repository.loadAtlas(engine);
      page = await repository.loadPage(engine, initialPage);

      if (cancelled) {
        page.free();
        atlas.free();
        engine.free();
        return;
      }

      engineRef.current = engine;
      atlasRef.current = atlas;
      pageRef.current = page;
      viewRef.current = { ...IDENTITY_VIEW };
      selectionHighlightRef.current = 0;
      audioHighlightRef.current = 0;

      setPageNumber(initialPage);
      recordPageVisit(initialPage, atlas);
      setInitializing(false);
      setPageRevision((r) => r + 1);
    } catch (err) {
      page?.free();
      atlas?.free();
      engine?.free();
      if (!cancelled) {
        setError(formatError(err));
        setInitializing(false);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [recordPageVisit]);

  useEffect(() => {
    let cleanupInit: (() => void) | undefined;
    initialize().then((fn) => {
      cleanupInit = fn;
    });

    return () => {
      cleanupInit?.();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      audioBlobRevokeRef.current?.();
      audioBlobRevokeRef.current = null;
      audioRef.current?.pause();
      audioRef.current = null;
      preloadAudioRef.current = null;
      companionPageRef.current?.free();
      pageRef.current?.free();
      atlasRef.current?.free();
      engineRef.current?.free();
      repositoryRef.current?.dispose();
      companionPageRef.current = null;
      companionRendererRef.current = null;
      pageRef.current = null;
      atlasRef.current = null;
      engineRef.current = null;
      rendererRef.current = null;
    };
  }, [initialize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const qvp = qvpRef.current;
    if (!canvas || !qvp) return;

    if (!rendererRef.current) {
      rendererRef.current = new qvp.CanvasRenderer(canvas);
    }
    layoutCurrentPage();
  }, [pageRevision, initializing, layoutCurrentPage]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(() => {
      layoutCurrentPage();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [layoutCurrentPage]);

  useEffect(() => {
    if (!initializing && pageRef.current) {
      layoutCurrentPage();
    }
  }, [initializing, isDark, layoutCurrentPage]);

  // Apply / clear memorization mask on page load, mode toggle, or style change.
  useEffect(() => {
    const page = pageRef.current;
    if (initializing || !page) return;
    applyMemorizationMask(
      page,
      memorizationActive,
      state.memorizationMaskStyle,
      isDark
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    applyMemorizationMask,
    initializing,
    memorizationActive,
    pageRevision,
    state.memorizationMaskStyle,
  ]);

  // Keep mask block color aligned with dark/light theme without resetting revealed words.
  useEffect(() => {
    const page = pageRef.current;
    if (!page || !memorizationActive) return;
    page.maskOptions({
      blockColor: isDark ? "#3A4038" : "#DFD3BF",
      padX: 2,
      padY: 1,
      radius: 4,
    });
    drawFrame();
  }, [drawFrame, isDark, memorizationActive]);

  // Reset page-local range loop selection when switching pages; preserve active cross-page loops.
  useEffect(() => {
    setRangeLoop((prev) => {
      if (prev.mode === "cross" && prev.enabled) return prev;
      return {
        enabled: false,
        mode: prev.mode,
        startIndex: 0,
        endIndex: Math.max(0, pageAyahKeys.length - 1),
        startRef: prev.startRef,
        endRef: prev.endRef,
      };
    });
  }, [pageNumber, pageAyahKeys.length]);

  // Load and lay out companion page for classic two-page RTL desktop spread.
  useEffect(() => {
    if (!spreadActive || !companionPageNumber) {
      companionPageRef.current?.free();
      companionPageRef.current = null;
      companionRendererRef.current = null;
      setCompanionPageLoaded(null);
      setCompanionSurahHeaders([]);
      return;
    }

    const engine = engineRef.current;
    const repository = repositoryRef.current;
    if (!engine || !repository) return;

    let cancelled = false;
    void repository
      .loadPage(engine, companionPageNumber)
      .then((nextComp) => {
        if (cancelled) {
          nextComp.free();
          return;
        }
        const prev = companionPageRef.current;
        companionPageRef.current = nextComp;
        setCompanionPageLoaded(companionPageNumber);
        setCompanionRevision((r) => r + 1);
        if (prev) {
          requestAnimationFrame(() => prev.free());
        }
      })
      .catch(() => {
        // Keep main single page readable even if companion fails to load.
      });

    return () => {
      cancelled = true;
    };
  }, [companionPageNumber, spreadActive]);

  useEffect(() => {
    const canvas = companionCanvasRef.current;
    const qvp = qvpRef.current;
    if (!spreadActive || !canvas || !qvp || !companionPageRef.current) return;

    if (!companionRendererRef.current) {
      companionRendererRef.current = new qvp.CanvasRenderer(canvas);
    }
    layoutCompanionPage();
  }, [companionRevision, layoutCompanionPage, spreadActive]);

  useEffect(() => {
    const stage = companionStageRef.current;
    if (!spreadActive || !stage) return;

    const observer = new ResizeObserver(() => {
      layoutCompanionPage();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [layoutCompanionPage, spreadActive]);

  useEffect(() => {
    if (spreadActive && companionPageRef.current) {
      layoutCompanionPage();
    }
  }, [isDark, layoutCompanionPage, spreadActive, state.thematicBreakdown]);

  const clearShadowTimers = useCallback(() => {
    if (shadowTimerRef.current) {
      clearTimeout(shadowTimerRef.current);
      shadowTimerRef.current = null;
    }
    if (shadowIntervalRef.current) {
      clearInterval(shadowIntervalRef.current);
      shadowIntervalRef.current = null;
    }
    setShadowCountdown(null);
  }, []);

  const stopAudio = useCallback(() => {
    playRequestSeqRef.current += 1;
    clearShadowTimers();
    if (audioBlobRevokeRef.current) {
      audioBlobRevokeRef.current();
      audioBlobRevokeRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
    }
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "none";
    }
    setAudioPlaying(false);
    setAudioBuffering(false);
    setPlayingAyah(null);
    playLimitRef.current = { mode: "continuous" };
    clearAudioHighlight();
  }, [clearAudioHighlight, clearShadowTimers]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = state.audioSpeed;
    }
  }, [state.audioSpeed]);

  useEffect(() => {
    if (sleepMode !== "15" && sleepMode !== "30" && sleepMode !== "60") {
      return;
    }
    const timer = setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepMode]);

  useEffect(() => {
    if (sleepSecondsLeft === 0) {
      stopAudio();
      setSleepMode("off");
      setSleepSecondsLeft(null);
      showMessage("توقف التلاوة حسب مؤقت النوم");
    }
  }, [showMessage, sleepSecondsLeft, stopAudio]);

  useEffect(() => {
    if (!state.reminderEnabled || !stateHydrated) return;
    const checkReminder = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const todayKey = localDateKey(now);
      if (
        `${hh}:${mm}` === state.reminderTime &&
        state.lastReminderFiredDate !== todayKey
      ) {
        setState((prev) => ({ ...prev, lastReminderFiredDate: todayKey }));
        const sent = sendReadingNotification(
          "وردك اليومي من مصحف ممكن",
          "حان وقت تلاوة وردك اليومي من القرآن الكريم."
        );
        if (!sent) {
          showMessage("تذكير: حان وقت تلاوة وردك اليومي من القرآن الكريم");
        }
      }
    };
    checkReminder();
    const timer = setInterval(checkReminder, 30_000);
    return () => clearInterval(timer);
  }, [
    showMessage,
    state.lastReminderFiredDate,
    state.reminderEnabled,
    state.reminderTime,
    stateHydrated,
  ]);

  const loadPage = useCallback(
    async (
      target: number,
      options?: {
        highlightAyah?: { surah: number; ayah: number };
        keepAudio?: boolean;
        recordJump?: boolean;
      }
    ): Promise<QvpPage | null> => {
      const engine = engineRef.current;
      const repository = repositoryRef.current;
      if (
        !engine ||
        !repository ||
        loadingPageRef.current ||
        target < 1 ||
        target > 604
      ) {
        return null;
      }

      if (!options?.keepAudio && audioPlayingRef.current) {
        stopAudio();
      }

      if (options?.recordJump && target !== pageNumberRef.current) {
        setPreviousJumpPage(pageNumberRef.current);
      }

      setLoadingPage(true);
      setSelectedAyah(null);
      setSelectedWord(null);
      selectionHighlightRef.current = 0;
      audioHighlightRef.current = 0;

      try {
        const next = await repository.loadPage(engine, target);
        const previous = pageRef.current;
        pageRef.current = next;
        viewRef.current = { ...IDENTITY_VIEW };

        const prevPageNum = pageNumberRef.current;
        if (target !== prevPageNum) {
          pageTurnDirRef.current = target > prevPageNum ? 1 : -1;
        }
        setPageNumber(target);
        setSliderDraft(null);
        setLoadingPage(false);
        setError(null);
        recordPageVisit(target, atlasRef.current);
        setPageRevision((r) => r + 1);

        if (!prefersReducedMotion && pageAnimRef.current && target !== prevPageNum) {
          const dir = pageTurnDirRef.current;
          // In RTL Mushaf, advancing to next page turns naturally toward the right.
          animate(
            pageAnimRef.current,
            {
              opacity: [0.35, 1],
              x: [dir * -26, 0],
              scale: [0.992, 1],
            },
            TRANSITION_PAGE_TURN
          );
        }

        if (previous) {
          requestAnimationFrame(() => previous.free());
        }

        if (options?.highlightAyah) {
          const { surah, ayah } = options.highlightAyah;
          requestAnimationFrame(() => {
            highlightAyahOnPage("selection", surah, ayah);
            const atlas = atlasRef.current;
            const surahName =
              atlas?.surah(surah)?.arabic ?? `سورة ${toArabicDigits(surah)}`;
            const text = next.text(`${surah}:${ayah}`, {
              form: "rasm_uthmani",
            });
            setSelectedAyah({ surah, ayah, surahName, text });
          });
        }

        return next;
      } catch (err) {
        setLoadingPage(false);
        setError(formatError(err));
        return null;
      }
    },
    [highlightAyahOnPage, prefersReducedMotion, recordPageVisit, stopAudio]
  );

  const playAyahQueue = useCallback(
    (
      queue: [number, number][],
      index: number,
      reciterFolderOverride?: string,
      isRepeatLoop = false
    ) => {
      if (index < 0 || index >= queue.length) return;
      const [surah, ayah] = queue[index];

      const limit = playLimitRef.current;
      if (
        limit.mode === "surah" &&
        limit.stopOnSurahChange !== undefined &&
        surah !== limit.stopOnSurahChange
      ) {
        stopAudio();
        return;
      }

      if (!isRepeatLoop) {
        repeatRemainingRef.current = audioRepeatCountRef.current;
      }

      const reciter =
        RECITERS.find((r) => r.folder === reciterFolderOverride) ??
        RECITERS.find((r) => r.id === reciterIdRef.current) ??
        RECITERS[0];
      const folder = reciterFolderOverride ?? reciter.folder;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.onended = null;
      audio.onerror = null;

      setAudioPlaying(true);
      setAudioBuffering(true);
      setPlayingAyah({ surah, ayah });
      highlightAyahOnPage("audio", surah, ayah);

      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        const sName =
          atlasRef.current?.surah(surah)?.arabic ?? `سورة ${toArabicDigits(surah)}`;
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: `سورة ${sName} - آية ${toArabicDigits(ayah)}`,
            artist: reciter.name,
            album: "مصحف ممكن",
          });
          navigator.mediaSession.playbackState = "playing";
          navigator.mediaSession.setActionHandler("pause", () => stopAudio());
          navigator.mediaSession.setActionHandler("stop", () => stopAudio());
          navigator.mediaSession.setActionHandler("nexttrack", () => {
            if (index + 1 < queue.length) {
              playAyahQueue(queue, index + 1, folder);
            }
          });
          navigator.mediaSession.setActionHandler("previoustrack", () => {
            if (index - 1 >= 0) {
              playAyahQueue(queue, index - 1, folder);
            }
          });
        } catch {
          // Ignore MediaSession limitations in embedded frames.
        }
      }

      if (index + 1 < queue.length) {
        const [ns, na] = queue[index + 1];
        if (!preloadAudioRef.current) {
          preloadAudioRef.current = new Audio();
        }
        preloadAudioRef.current.src = ayahAudioUrl(folder, ns, na);
        preloadAudioRef.current.preload = "auto";
      }

      const reqSeq = ++playRequestSeqRef.current;
      const remoteUrl = ayahAudioUrl(folder, surah, ayah);
      audio.playbackRate = audioSpeedRef.current;
      audio.onplaying = () => setAudioBuffering(false);
      audio.onended = () => {
        const proceed = () => {
          if (repeatRemainingRef.current === 0) {
            playAyahQueue(queue, index, folder, true);
            return;
          }
          if (repeatRemainingRef.current > 1) {
            repeatRemainingRef.current -= 1;
            playAyahQueue(queue, index, folder, true);
            return;
          }

          const rl = rangeLoopRef.current;
          if (rl.enabled && rl.mode === "cross" && rl.startRef && rl.endRef) {
            const atOrAfterEnd =
              surah > rl.endRef.surah ||
              (surah === rl.endRef.surah && ayah >= rl.endRef.ayah);
            if (atOrAfterEnd) {
              const startPage =
                atlasRef.current?.pageOf(rl.startRef.surah, rl.startRef.ayah) ??
                pageNumberRef.current;
              const startS = rl.startRef.surah;
              const startA = rl.startRef.ayah;
              if (startPage === pageNumberRef.current) {
                const startIdxOnPage = queue.findIndex(
                  ([s, a]) => s === startS && a === startA
                );
                playAyahQueue(
                  queue,
                  startIdxOnPage >= 0 ? startIdxOnPage : 0,
                  folder
                );
              } else {
                void loadPage(startPage, { keepAudio: true }).then(
                  (targetPage) => {
                    if (!targetPage) {
                      stopAudio();
                      return;
                    }
                    const tKeys = targetPage.ayahKeys();
                    const tIdx = tKeys.findIndex(
                      ([s, a]) => s === startS && a === startA
                    );
                    if (tKeys.length > 0) {
                      playAyahQueue(tKeys, tIdx >= 0 ? tIdx : 0, folder);
                    } else {
                      stopAudio();
                    }
                  }
                );
              }
              return;
            }
          } else if (rl.enabled && rl.mode === "page" && queue.length > 0) {
            const safeStart = Math.max(
              0,
              Math.min(rl.startIndex, queue.length - 1)
            );
            const safeEnd = Math.max(
              safeStart,
              Math.min(rl.endIndex, queue.length - 1)
            );
            if (index >= safeStart && index < safeEnd) {
              playAyahQueue(queue, index + 1, folder);
            } else {
              playAyahQueue(queue, safeStart, folder);
            }
            return;
          }

          const curLimit = playLimitRef.current;
          if (curLimit.mode === "five") {
            const left = (curLimit.remaining ?? 1) - 1;
            if (left <= 0) {
              stopAudio();
              return;
            }
            playLimitRef.current = { ...curLimit, remaining: left };
          }

          if (index + 1 < queue.length) {
            playAyahQueue(queue, index + 1, folder);
          } else if (
            curLimit.mode === "page" ||
            sleepModeRef.current === "page"
          ) {
            if (sleepModeRef.current === "page") {
              setSleepMode("off");
              showMessage("توقف التلاوة بنهاية الصفحة");
            }
            stopAudio();
          } else if (pageNumberRef.current < 604) {
            void loadPage(pageNumberRef.current + 1, { keepAudio: true }).then(
              (nextPage) => {
                if (!nextPage) {
                  stopAudio();
                  return;
                }
                const nextKeys = nextPage.ayahKeys();
                if (nextKeys.length > 0) {
                  playAyahQueue(nextKeys, 0, folder);
                } else {
                  stopAudio();
                }
              }
            );
          } else {
            stopAudio();
          }
        };

        const gapSetting = audioShadowGapRef.current;
        const gapSec =
          gapSetting === -1
            ? Math.max(
                2,
                Math.min(
                  18,
                  Number.isFinite(audio.duration) && audio.duration > 0
                    ? Math.round(audio.duration)
                    : 4
                )
              )
            : gapSetting;

        if (gapSec > 0) {
          clearShadowTimers();
          setShadowCountdown(gapSec);
          let left = gapSec;
          shadowIntervalRef.current = setInterval(() => {
            left -= 1;
            if (left > 0) {
              setShadowCountdown(left);
            } else {
              if (shadowIntervalRef.current) {
                clearInterval(shadowIntervalRef.current);
                shadowIntervalRef.current = null;
              }
              setShadowCountdown(null);
            }
          }, 1000);
          shadowTimerRef.current = setTimeout(() => {
            clearShadowTimers();
            if (playRequestSeqRef.current === reqSeq) {
              proceed();
            }
          }, gapSec * 1000);
        } else {
          proceed();
        }
      };
      audio.onerror = () => {
        setAudioBuffering(false);
        setAudioPlaying(false);
        showMessage("تعذر تشغيل التلاوة الصوتية، تحقق من الاتصال");
      };

      void resolvePlayableAudioUrl(remoteUrl).then((resolved) => {
        if (playRequestSeqRef.current !== reqSeq) {
          resolved.revoke();
          return;
        }
        if (audioBlobRevokeRef.current) {
          audioBlobRevokeRef.current();
        }
        audioBlobRevokeRef.current = resolved.revoke;
        audio.src = resolved.src;
        audio.playbackRate = audioSpeedRef.current;
        void audio.play().catch(() => {
          if (playRequestSeqRef.current === reqSeq) {
            setAudioBuffering(false);
            setAudioPlaying(false);
            showMessage("تعذر بدء التلاوة الصوتية");
          }
        });
      });
    },
    [clearShadowTimers, highlightAyahOnPage, loadPage, showMessage, stopAudio]
  );

  const handleTogglePlay = useCallback(() => {
    if (audioPlaying) {
      stopAudio();
      return;
    }
    const page = pageRef.current;
    if (!page) return;
    const keys = page.ayahKeys();
    if (keys.length === 0) {
      showMessage("لا توجد آيات في هذه الصفحة");
      return;
    }
    playLimitRef.current = { mode: "continuous" };
    playAyahQueue(keys, 0);
  }, [audioPlaying, playAyahQueue, showMessage, stopAudio]);

  // Hands-free auto-turn page timer (pauses while audio, modals, or hifz mode are active)
  useEffect(() => {
    const durationSec = state.autoTurnSeconds;
    if (
      durationSec <= 0 ||
      initializing ||
      !!error ||
      !!activeModal ||
      audioPlaying ||
      memorizationActive ||
      pageNumber >= 604
    ) {
      setAutoTurnProgress(0);
      return;
    }
    const startedAt = Date.now();
    const totalMs = durationSec * 1000;
    const step = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setAutoTurnProgress(pct);
      if (elapsed >= totalMs) {
        clearInterval(step);
        setAutoTurnProgress(0);
        const nextPage = Math.min(604, pageNumberRef.current + (spreadActive ? 2 : 1));
        void loadPage(nextPage);
      }
    }, 250);
    return () => clearInterval(step);
  }, [
    activeModal,
    audioPlaying,
    error,
    initializing,
    loadPage,
    memorizationActive,
    pageNumber,
    spreadActive,
    state.autoTurnSeconds,
  ]);

  const handleSkipPlayingAyah = useCallback(
    (delta: -1 | 1) => {
      const page = pageRef.current;
      if (!page || !playingAyah) return;
      const keys = page.ayahKeys();
      if (keys.length === 0) return;
      const idx = keys.findIndex(
        ([s, a]) => s === playingAyah.surah && a === playingAyah.ayah
      );
      if (idx < 0) return;
      const nextIdx = idx + delta;
      if (nextIdx >= 0 && nextIdx < keys.length) {
        playAyahQueue(keys, nextIdx);
      } else if (delta === 1 && pageNumberRef.current < 604) {
        void loadPage(pageNumberRef.current + 1, { keepAudio: true }).then(
          (nextPage) => {
            if (!nextPage) return;
            const nextKeys = nextPage.ayahKeys();
            if (nextKeys.length > 0) playAyahQueue(nextKeys, 0);
          }
        );
      } else if (delta === -1 && pageNumberRef.current > 1) {
        void loadPage(pageNumberRef.current - 1, { keepAudio: true }).then(
          (prevPage) => {
            if (!prevPage) return;
            const prevKeys = prevPage.ayahKeys();
            if (prevKeys.length > 0)
              playAyahQueue(prevKeys, prevKeys.length - 1);
          }
        );
      }
    },
    [loadPage, playAyahQueue, playingAyah]
  );

  const handlePlayFromAyah = useCallback(
    (surah: number, ayah: number, mode: "continuous" | PlayUntilMode) => {
      const page = pageRef.current;
      if (!page) return;
      const keys = page.ayahKeys();
      const idx = keys.findIndex(([s, a]) => s === surah && a === ayah);
      if (mode === "five") {
        playLimitRef.current = { mode: "five", remaining: 5 };
      } else if (mode === "surah") {
        playLimitRef.current = { mode: "surah", stopOnSurahChange: surah };
      } else if (mode === "page") {
        playLimitRef.current = { mode: "page" };
      } else {
        playLimitRef.current = { mode: "continuous" };
      }
      playAyahQueue(keys, idx >= 0 ? idx : 0);
    },
    [playAyahQueue]
  );

  const handleRetry = useCallback(() => {
    if (!engineRef.current) {
      void initialize();
    } else {
      setError(null);
      void loadPage(pageNumberRef.current);
    }
  }, [initialize, loadPage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeModal !== null) {
          e.preventDefault();
          setActiveModal(null);
        } else if (selectedAyah !== null || selectedWord !== null) {
          e.preventDefault();
          clearSelection();
        } else if (audioControlsOpen) {
          e.preventDefault();
          setAudioControlsOpen(false);
        } else if (memorizationActive) {
          e.preventDefault();
          setMemorizationActive(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (
        activeModal !== null ||
        selectedAyah !== null ||
        selectedWord !== null ||
        initializing
      ) {
        return;
      }

      const step = spreadActiveRef.current ? 2 : 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const next = Math.min(604, pageNumberRef.current + step);
        if (next !== pageNumberRef.current) void loadPage(next);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const prev = Math.max(1, pageNumberRef.current - step);
        if (prev !== pageNumberRef.current) void loadPage(prev);
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        clearSelection();
        setAudioControlsOpen(false);
        setMemorizationActive((v) => !v);
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          spreadEnabled: !prev.spreadEnabled,
        }));
      } else if (e.key === "/") {
        e.preventDefault();
        setActiveModal({ type: "search" });
      } else if (e.key === "?") {
        e.preventDefault();
        setActiveModal({ type: "shortcuts" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeModal,
    audioControlsOpen,
    clearSelection,
    handleTogglePlay,
    initializing,
    loadPage,
    memorizationActive,
    selectedAyah,
    selectedWord,
  ]);

  const applyZoom = useCallback(
    (focalX: number, focalY: number, factor: number) => {
      const engine = engineRef.current;
      const page = pageRef.current;
      const stage = stageRef.current;
      if (!engine || !page || !stage || !page.currentLayout) return;

      const rect = stage.getBoundingClientRect();
      let nextView = engine.viewZoomAbout(
        viewRef.current,
        focalX,
        focalY,
        factor,
        { min: 1, max: 12 }
      );
      nextView = engine.viewClamp(
        nextView,
        page.currentLayout.contentW,
        page.currentLayout.contentH,
        rect.width,
        rect.height
      );
      viewRef.current = nextView;
      drawFrame();
    },
    [drawFrame]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (!pageRef.current) return;
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const vx = e.clientX - rect.left;
      const vy = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * 0.002);
      applyZoom(vx, vy, factor);
    },
    [applyZoom]
  );

  const resolveCanvasTarget = useCallback(
    (clientX: number, clientY: number) => {
      const page = pageRef.current;
      const canvas = canvasRef.current;
      if (!page || !canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const vx = clientX - rect.left;
      const vy = clientY - rect.top;
      const layoutPt = page.viewToLayout(viewRef.current, vx, vy);
      // Convert the contact point through the active pan/zoom view first.
      // Both hitTest and hitAreas use the page coordinate space.
      const hit = page.hitTest(layoutPt.x, layoutPt.y);

      const marks = page.ayahMarks();
      if (hit && hit.decoration >= 0) {
        const decMark = marks.find((m) => m.decoration === hit.decoration);
        if (decMark) {
          return {
            kind: "ayahMark" as const,
            surah: decMark.surah,
            ayah: decMark.ayah,
          };
        }
      }

      // A word is actionable only when QVP says the pointer is inside that
      // word's exact hit area. A proximity fallback can silently pick a
      // neighbouring word, especially on dense lines and small screens.
      const exactWordIndex = getExactWordIndex(hit);
      if (exactWordIndex !== null) {
        const wKey = hit?.wordKey || page.wordKey(exactWordIndex);
        const [sStr, aStr, wStr] = wKey.split(":");
        const surah = Number(sStr);
        const ayah = Number(aStr);
        const wordInAyah = Number(wStr);
        if (Number.isInteger(surah) && Number.isInteger(ayah)) {
          return {
            kind: "word" as const,
            wordIndex: exactWordIndex,
            wordInAyah: Number.isInteger(wordInAyah) ? wordInAyah : 1,
            surah,
            ayah,
          };
        }
      }

      let nearestMark: { surah: number; ayah: number; dist: number } | null =
        null;
      for (const m of marks) {
        const dist = Math.hypot(layoutPt.x - m.cx, layoutPt.y - m.cy);
        const radius = Math.max(m.r * 1.75, 16);
        if (dist <= radius && (!nearestMark || dist < nearestMark.dist)) {
          nearestMark = { surah: m.surah, ayah: m.ayah, dist };
        }
      }
      if (nearestMark) {
        return {
          kind: "ayahMark" as const,
          surah: nearestMark.surah,
          ayah: nearestMark.ayah,
        };
      }

      // QVP's hit areas partition each line into word-specific rectangles
      // in the same page coordinate space as hitTest. Containment cannot jump
      // to a nearby word outside the area that actually contains the pointer.
      const areaWordIndex = getWordIndexAtPoint(
        page.hitAreas(),
        layoutPt.x,
        layoutPt.y
      );
      if (areaWordIndex !== null) {
        const wKey = page.wordKey(areaWordIndex);
        const [sStr, aStr, wStr] = wKey.split(":");
        const surah = Number(sStr);
        const ayah = Number(aStr);
        const wordInAyah = Number(wStr);
        if (Number.isInteger(surah) && Number.isInteger(ayah)) {
          return {
            kind: "word" as const,
            wordIndex: areaWordIndex,
            wordInAyah: Number.isInteger(wordInAyah) ? wordInAyah : 1,
            surah,
            ayah,
          };
        }
      }

      return null;
    },
    []
  );

  const openAyahSheet = useCallback(
    (surah: number, ayah: number) => {
      const page = pageRef.current;
      if (!page) return;
      setSelectedWord(null);
      highlightAyahOnPage("selection", surah, ayah);
      const surahName =
        atlasRef.current?.surah(surah)?.arabic ?? `سورة ${toArabicDigits(surah)}`;
      const text = page.text(`${surah}:${ayah}`, { form: "rasm_uthmani" });
      setSelectedAyah({ surah, ayah, surahName, text });
    },
    [highlightAyahOnPage]
  );

  const openWordMenu = useCallback(
    (wordIndex: number, surah: number, ayah: number, wordInAyah: number) => {
      const page = pageRef.current;
      const qvp = qvpRef.current;
      if (!page || !qvp) return;
      setSelectedAyah(null);
      highlightWordOnPage(wordIndex);
      const surahName =
        atlasRef.current?.surah(surah)?.arabic ?? `سورة ${toArabicDigits(surah)}`;
      const wordTarget = qvp.T.word(wordIndex);
      const wordUthmani = page.text(wordTarget, { form: "rasm_uthmani" });
      const wordPlain =
        page.text(wordTarget, { form: "rasm" }) ||
        engineRef.current?.strip(wordUthmani) ||
        wordUthmani;
      const wordImlai =
        page.text(wordTarget, { form: "rasm_imlai" }) || wordPlain;
      const ayahText = page.text(`${surah}:${ayah}`, { form: "rasm_uthmani" });
      setSelectedWord({
        wordIndex,
        wordInAyah,
        surah,
        ayah,
        surahName,
        wordUthmani,
        wordPlain,
        wordImlai,
        ayahText,
      });
    },
    [highlightWordOnPage]
  );

  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      // The canvas is an interactive reader surface, never selectable text.
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      cancelLongPress();
      longPressTriggeredRef.current = false;

      if (activePointersRef.current.size === 1) {
        const downX = e.clientX;
        const downY = e.clientY;
        gestureRef.current = {
          startX: downX,
          startY: downY,
          startTime: performance.now(),
          lastX: downX,
          lastY: downY,
          moved: false,
          pinching: false,
          lastPinchDist: 0,
        };

        if (
          (e.button === 0 || e.pointerType !== "mouse") &&
          stateRef.current.longTapEnabled
        ) {
          const pressedTarget = resolveCanvasTarget(downX, downY);
          longPressTimerRef.current = setTimeout(() => {
            longPressTimerRef.current = null;
            const gesture = gestureRef.current;
            if (
              !stateRef.current.longTapEnabled ||
              !gesture ||
              gesture.moved ||
              gesture.pinching ||
              activePointersRef.current.size !== 1 ||
              loadingPageRef.current
            ) {
              return;
            }
            const target = pressedTarget;
            if (!target) return;

            longPressTriggeredRef.current = true;
            if (target.kind === "ayahMark") {
              navigator.vibrate?.(14);
              openAyahSheet(target.surah, target.ayah);
            } else if (target.kind === "word") {
              navigator.vibrate?.(12);
              openWordMenu(
                target.wordIndex,
                target.surah,
                target.ayah,
                target.wordInAyah
              );
            }
          }, 400);
        }
      } else if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (gestureRef.current) {
          gestureRef.current.pinching = true;
          gestureRef.current.moved = true;
          gestureRef.current.lastPinchDist = dist;
        }
      }
    },
    [cancelLongPress, openAyahSheet, openWordMenu, resolveCanvasTarget]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!activePointersRef.current.has(e.pointerId)) return;
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      const gesture = gestureRef.current;
      const engine = engineRef.current;
      const page = pageRef.current;
      const stage = stageRef.current;
      if (!gesture || !engine || !page || !stage || !page.currentLayout) return;

      if (activePointersRef.current.size === 2) {
        cancelLongPress();
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (gesture.lastPinchDist > 0 && dist > 0) {
          const rect = stage.getBoundingClientRect();
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
          applyZoom(midX, midY, dist / gesture.lastPinchDist);
        }
        gesture.lastPinchDist = dist;
        gesture.pinching = true;
        gesture.moved = true;
        return;
      }

      const dx = e.clientX - gesture.lastX;
      const dy = e.clientY - gesture.lastY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;

      if (
        Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY) > 6
      ) {
        gesture.moved = true;
        cancelLongPress();
      }

      if (viewRef.current.scale > 1.02) {
        const rect = stage.getBoundingClientRect();
        let nextView = engine.viewPan(viewRef.current, dx, dy);
        nextView = engine.viewClamp(
          nextView,
          page.currentLayout.contentW,
          page.currentLayout.contentH,
          rect.width,
          rect.height
        );
        viewRef.current = nextView;
        drawFrame();
      }
    },
    [applyZoom, cancelLongPress, drawFrame]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      cancelLongPress();
      activePointersRef.current.delete(e.pointerId);
      const gesture = gestureRef.current;
      if (activePointersRef.current.size === 0) {
        gestureRef.current = null;
      }

      if (longPressTriggeredRef.current) {
        longPressTriggeredRef.current = false;
        return;
      }

      const page = pageRef.current;
      const qvp = qvpRef.current;
      if (!gesture || !page || !qvp || loadingPageRef.current) return;
      if (gesture.pinching) return;

      const totalDx = e.clientX - gesture.startX;
      const totalDy = e.clientY - gesture.startY;

      if (!gesture.moved && Math.hypot(totalDx, totalDy) < 6) {
        const target = resolveCanvasTarget(e.clientX, e.clientY);
        if (target) {
          const shortTapAction = getShortTapAction({
            shortTapEnabled: stateRef.current.shortTapEnabled,
            memorizationActive: memorizationActiveRef.current,
            targetKind: target.kind,
          });
          if (shortTapAction === "toggleMemorizedWord" && target.kind === "word") {
            const hiddenSet = page.maskHidden();
            if (hiddenSet.includes(target.wordIndex)) {
              page.unmaskWord(target.wordIndex);
            } else {
              page.maskWord(target.wordIndex);
            }
            setHiddenWordCount(page.maskHidden().length);
            drawFrame();
            return;
          }
          if (shortTapAction === "toggleControls") {
            // Short taps never open word details; they only toggle reader chrome.
            setControlsVisible((visible) => !visible);
          }
          return;
        }

        // Tapping outside words/medallions clears active selection or toggles chrome.
        if (selectedAyah || selectedWord) {
          clearSelection();
        } else {
          if (stateRef.current.shortTapEnabled) {
            setControlsVisible((v) => !v);
          }
        }
        return;
      }

      if (viewRef.current.scale <= 1.02 && engineRef.current) {
        const dtSec = Math.max(
          (performance.now() - gesture.startTime) / 1000,
          0.016
        );
        const vx = totalDx / dtSec;
        const vy = totalDy / dtSec;
        // Mushaf pages are strictly RTL: swipe right (dx > 0) turns to the next page (+1).
        const delta = engineRef.current.swipePages(totalDx, totalDy, vx, vy);
        if (delta !== 0) {
          const step = spreadActiveRef.current ? 2 : 1;
          const next = Math.min(
            604,
            Math.max(1, pageNumberRef.current + delta * step)
          );
          if (next !== pageNumberRef.current) {
            void loadPage(next);
          }
        }
      }
    },
    [
      cancelLongPress,
      clearSelection,
      drawFrame,
      loadPage,
      resolveCanvasTarget,
      selectedAyah,
      selectedWord,
    ]
  );

  const handleCanvasContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      cancelLongPress();
      const target = resolveCanvasTarget(e.clientX, e.clientY);
      if (!target) return;
      if (target.kind === "ayahMark") {
        openAyahSheet(target.surah, target.ayah);
      } else {
        openWordMenu(
          target.wordIndex,
          target.surah,
          target.ayah,
          target.wordInAyah
        );
      }
    },
    [cancelLongPress, openAyahSheet, openWordMenu, resolveCanvasTarget]
  );

  const handleSetGreenBookmark = useCallback(() => {
    if (!selectedAyah) return;
    const entry: BookmarkEntry = {
      id: "green-bookmark",
      page: pageNumber,
      surah: selectedAyah.surah,
      ayah: selectedAyah.ayah,
      surahName: selectedAyah.surahName,
      label: "الفاصل الأخضر",
      createdAt: Date.now(),
    };
    setState((prev) => ({ ...prev, greenBookmark: entry }));
    showMessage("تم نقل الفاصل الأخضر");
  }, [pageNumber, selectedAyah, showMessage]);

  const handleAddCustomBookmark = useCallback(
    (label: string) => {
      if (!selectedAyah) return;
      const entry: BookmarkEntry = {
        id: `bm-${Date.now()}`,
        page: pageNumber,
        surah: selectedAyah.surah,
        ayah: selectedAyah.ayah,
        surahName: selectedAyah.surahName,
        label,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        bookmarks: [entry, ...prev.bookmarks],
      }));
      showMessage(`تم حفظ الفاصل: ${label}`);
    },
    [pageNumber, selectedAyah, showMessage]
  );

  const isSelectedAyahStarred = useMemo(() => {
    if (!selectedAyah) return false;
    return state.favorites.some(
      (f) => f.surah === selectedAyah.surah && f.ayah === selectedAyah.ayah
    );
  }, [selectedAyah, state.favorites]);

  const handleToggleStar = useCallback(() => {
    if (!selectedAyah) return;
    setState((prev) => {
      const exists = prev.favorites.some(
        (f) => f.surah === selectedAyah.surah && f.ayah === selectedAyah.ayah
      );
      if (exists) {
        return {
          ...prev,
          favorites: prev.favorites.filter(
            (f) =>
              !(f.surah === selectedAyah.surah && f.ayah === selectedAyah.ayah)
          ),
        };
      }
      const nextFav: FavoriteAyah = {
        id: `fav-${selectedAyah.surah}-${selectedAyah.ayah}`,
        page: pageNumber,
        surah: selectedAyah.surah,
        ayah: selectedAyah.ayah,
        surahName: selectedAyah.surahName,
        text: selectedAyah.text,
        createdAt: Date.now(),
      };
      return { ...prev, favorites: [nextFav, ...prev.favorites] };
    });
  }, [pageNumber, selectedAyah]);

  const selectedAyahNote = useMemo(() => {
    if (!selectedAyah) return null;
    return (
      state.notes.find(
        (n) => n.surah === selectedAyah.surah && n.ayah === selectedAyah.ayah
      ) ?? null
    );
  }, [selectedAyah, state.notes]);

  const handleSaveNote = useCallback(
    (body: string) => {
      if (!selectedAyah) return;
      setState((prev) => {
        const filtered = prev.notes.filter(
          (n) =>
            !(n.surah === selectedAyah.surah && n.ayah === selectedAyah.ayah)
        );
        const note: AyahNote = {
          id: `note-${selectedAyah.surah}-${selectedAyah.ayah}`,
          page: pageNumber,
          surah: selectedAyah.surah,
          ayah: selectedAyah.ayah,
          surahName: selectedAyah.surahName,
          body,
          updatedAt: Date.now(),
        };
        return { ...prev, notes: [note, ...filtered] };
      });
      showMessage("تم حفظ الملاحظة");
    },
    [pageNumber, selectedAyah, showMessage]
  );

  const handleDeleteNote = useCallback(() => {
    if (!selectedAyah) return;
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter(
        (n) =>
          !(n.surah === selectedAyah.surah && n.ayah === selectedAyah.ayah)
      ),
    }));
    showMessage("تم حذف الملاحظة");
  }, [selectedAyah, showMessage]);

  const handleCopySelectedAyah = useCallback(async () => {
    if (!selectedAyah) return;
    const formatted = `«${selectedAyah.text}»\n[سورة ${selectedAyah.surahName}: ${toArabicDigits(selectedAyah.ayah)}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      showMessage("تم نسخ الآية الكريمة");
    } catch {
      showMessage("تعذر النسخ إلى الحافظة");
    }
  }, [selectedAyah, showMessage]);

  const openShareModal = useCallback(
    (payload: {
      surah: number;
      ayah: number;
      page: number;
      surahName: string;
      text: string;
      qvpPage?: QvpPage | null;
    }) => {
      const stripped =
        payload.qvpPage?.text(`${payload.surah}:${payload.ayah}`, {
          form: "rasm",
        }) ||
        engineRef.current?.strip(payload.text) ||
        payload.text;
      setActiveModal({
        type: "share",
        surah: payload.surah,
        ayah: payload.ayah,
        page: payload.page,
        surahName: payload.surahName,
        textWithDiacritics: payload.text,
        textWithoutDiacritics: stripped,
      });
    },
    []
  );

  const handleShareSelectedAyah = useCallback(() => {
    if (!selectedAyah) return;
    const s = selectedAyah;
    clearSelection();
    openShareModal({
      surah: s.surah,
      ayah: s.ayah,
      page: pageNumber,
      surahName: s.surahName,
      text: s.text,
      qvpPage: pageRef.current,
    });
  }, [clearSelection, openShareModal, pageNumber, selectedAyah]);

  const handleNavigateTafsirAyah = useCallback(
    async (delta: -1 | 1) => {
      if (activeModal?.type !== "tafsir" || !pageRef.current || !atlasRef.current)
        return;
      const keys = pageRef.current.ayahKeys();
      const idx = keys.findIndex(
        ([s, a]) => s === activeModal.surah && a === activeModal.ayah
      );
      if (idx >= 0 && idx + delta >= 0 && idx + delta < keys.length) {
        const [ns, na] = keys[idx + delta];
        const sName =
          atlasRef.current.surah(ns)?.arabic ?? `سورة ${toArabicDigits(ns)}`;
        const text = pageRef.current.text(`${ns}:${na}`, {
          form: "rasm_uthmani",
        });
        setActiveModal({
          type: "tafsir",
          surah: ns,
          ayah: na,
          surahName: sName,
          text,
        });
        return;
      }
      const targetPage = pageNumberRef.current + delta;
      if (targetPage >= 1 && targetPage <= 604) {
        const loaded = await loadPage(targetPage);
        if (loaded && atlasRef.current) {
          const nextKeys = loaded.ayahKeys();
          if (nextKeys.length > 0) {
            const pick = delta > 0 ? nextKeys[0] : nextKeys[nextKeys.length - 1];
            const [ns, na] = pick;
            const sName =
              atlasRef.current.surah(ns)?.arabic ?? `سورة ${toArabicDigits(ns)}`;
            const text = loaded.text(`${ns}:${na}`, {
              form: "rasm_uthmani",
            });
            setActiveModal({
              type: "tafsir",
              surah: ns,
              ayah: na,
              surahName: sName,
              text,
            });
          }
        }
      }
    },
    [activeModal, loadPage]
  );

  const displayPage = sliderDraft ?? pageNumber;
  const sliderPct = ((displayPage - 1) / 603) * 100;

  const pageBg = oledActive
    ? "bg-black text-[#ECE7DC]"
    : isDark
      ? "bg-[#20231F] text-[#ECE7DC]"
      : "bg-[#F8F1E3] text-[#176B45]";
  const overlayBg = oledActive
    ? "bg-black/90"
    : isDark
      ? "bg-[#20231F]/92"
      : "bg-[#F8F1E3]/92";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const headerMuted = isDark ? "text-[#ECE7DC]/55" : "text-[#9C8B74]";

  return (
    <div
      dir="rtl"
      className={`relative flex h-dvh w-full flex-col overflow-hidden select-none transition-colors duration-200 ${pageBg}`}
    >
      {/* Non-destructive Reading Comfort overlay (warm sepia tint + page dimming) */}
      {(state.readingWarmth > 0 || state.readingBrightness < 100) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-15 transition-all duration-150"
          style={{
            backgroundColor:
              state.readingWarmth > 0
                ? `rgba(196, 138, 56, ${(state.readingWarmth / 100) * 0.42})`
                : undefined,
            boxShadow:
              state.readingBrightness < 100
                ? `inset 0 0 0 9999px rgba(0, 0, 0, ${(100 - state.readingBrightness) / 100 * 0.72})`
                : undefined,
          }}
        />
      )}

      {/* Subtle hands-free auto-turn progress hairline */}
      {autoTurnProgress > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[2.5px] bg-transparent"
        >
          <div
            className="h-full bg-[#176B45]/75 transition-[width] duration-200 ease-linear"
            style={{ width: `${autoTurnProgress}%` }}
          />
        </div>
      )}

      {/* Subtle Mushaf Running Header showing Juz + ALL Surah names on the page(s) when reading */}
      {!initializing && !error && !controlsVisible && (
        spreadActive && companionPageNumber ? (
          <div
            dir="rtl"
            className={`grid shrink-0 grid-cols-2 divide-x divide-x-reverse text-xs font-medium ${
              isDark ? "divide-white/10" : "divide-[#D9CBB4]"
            } ${headerMuted}`}
          >
            <div
              className={`flex items-center justify-between gap-2 px-6 pb-1 pt-2.5 ${
                pageNumber % 2 === 1 ? "order-1" : "order-2"
              }`}
            >
              <div className="flex items-center gap-2">
                <span>{juzLabel(pageMeta.juz)}</span>
                {pageMeta.sajdahs.length > 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      isDark
                        ? "bg-[#7FD1A6]/15 text-[#7FD1A6]"
                        : "bg-[#176B45]/10 text-[#176B45]"
                    }`}
                  >
                    سجدة
                  </span>
                )}
              </div>
              <span className="truncate">
                {pageMeta.surahNames.length > 0
                  ? pageMeta.surahNames.join(" ")
                  : pageMeta.surahName}
              </span>
            </div>
            <div
              className={`flex items-center justify-between gap-2 px-6 pb-1 pt-2.5 ${
                pageNumber % 2 === 1 ? "order-2" : "order-1"
              }`}
            >
              <span>{juzLabel(companionMeta.juz)}</span>
              <span className="truncate">
                {companionMeta.surahNames.length > 0
                  ? companionMeta.surahNames.join(" ")
                  : companionMeta.surahName}
              </span>
            </div>
          </div>
        ) : (
          <div
            className={`flex shrink-0 items-center justify-between gap-2 px-6 pb-1 pt-2.5 text-xs font-medium ${headerMuted}`}
          >
            <div className="flex items-center gap-2">
              <span>{juzLabel(pageMeta.juz)}</span>
              {pageMeta.sajdahs.length > 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    isDark
                      ? "bg-[#7FD1A6]/15 text-[#7FD1A6]"
                      : "bg-[#176B45]/10 text-[#176B45]"
                  }`}
                >
                  سجدة
                </span>
              )}
            </div>
            <span className="truncate">
              {pageMeta.surahNames.length > 0
                ? pageMeta.surahNames.join(" ")
                : pageMeta.surahName}
            </span>
          </div>
        )
      )}

      {/* Mushaf Page Stage (Single Page or Classic RTL Two-Page Spread on Desktop) */}
      <div
        dir="rtl"
        className={`relative mx-auto min-h-0 w-full flex-1 overflow-hidden ${
          spreadActive && companionPageNumber
            ? "grid max-w-[960px] grid-cols-2"
            : "flex max-w-[490px]"
        }`}
      >
        <main
          ref={stageRef}
          className={`relative min-h-0 flex-1 overflow-hidden touch-none ${
            spreadActive && companionPageNumber
              ? pageNumber % 2 === 1
                ? `order-1 border-l ${isDark ? "border-white/10" : "border-[#D9CBB4]/80"}`
                : `order-2 border-r ${isDark ? "border-white/10" : "border-[#D9CBB4]/80"}`
              : ""
          }`}
        >
          {initializing ? (
            <div className="flex h-full w-full items-center justify-center">
              <div
                className={`h-9 w-9 animate-spin rounded-full border-3 border-t-transparent ${
                  isDark ? "border-[#ECE7DC]" : "border-[#176B45]"
                }`}
                role="status"
                aria-label="جاري تحميل المصحف"
              />
            </div>
          ) : error ? (
            <div className="flex h-full w-full items-center justify-center p-6">
              <div className="flex max-w-[520px] flex-col items-center text-center">
                <CloudOff className="mb-4 h-12 w-12 opacity-80" strokeWidth={1.6} />
                <h1 className="mb-2 text-xl font-medium">
                  تعذر تحميل بيانات المصحف
                </h1>
                <p className="mb-5 text-sm opacity-75 select-text">{error}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 rounded-full bg-[#176B45] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            </div>
          ) : (
            <div ref={pageAnimRef} className="relative h-full w-full will-change-transform">
              <div
                ref={ornamentsLayerRef}
                style={{ transformOrigin: "0 0" }}
                className="pointer-events-none absolute inset-0"
              >
                <MushafOrnamentsOverlay
                  headers={surahHeaders}
                  scale={1}
                  offsetX={0}
                  offsetY={0}
                  isDark={isDark}
                  oledBlack={oledActive}
                  ornamentStyle={state.ornamentStyle}
                />
              </div>
              <canvas
                ref={canvasRef}
                data-testid="mushaf-canvas"
                draggable={false}
                onWheel={handleWheel}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onContextMenu={handleCanvasContextMenu}
                className="relative z-10 block h-full w-full cursor-pointer select-none touch-none [-webkit-touch-callout:none]"
              />
              <AnimatePresence>
                {loadingPage && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden ${
                      isDark ? "bg-white/10" : "bg-[#E4D9C9]"
                    }`}
                  >
                    <div className="mushaf-loading-bar h-full w-1/3 rounded-full bg-[#176B45]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </main>

        {/* Companion Page for Classic RTL Two-Page Spread */}
        {spreadActive && companionPageNumber && (
          <div
            ref={companionStageRef}
            className={`relative min-h-0 flex-1 overflow-hidden ${
              pageNumber % 2 === 1 ? "order-2" : "order-1"
            } opacity-95 transition-opacity hover:opacity-100`}
          >
            <div
              ref={companionOrnamentsLayerRef}
              style={{ transformOrigin: "0 0" }}
              className="pointer-events-none absolute inset-0"
            >
              <MushafOrnamentsOverlay
                headers={companionSurahHeaders}
                scale={1}
                offsetX={0}
                offsetY={0}
                isDark={isDark}
                oledBlack={oledActive}
                ornamentStyle={state.ornamentStyle}
              />
            </div>
            <canvas
              ref={companionCanvasRef}
              data-testid="mushaf-companion-canvas"
              draggable={false}
              onClick={() => void loadPage(companionPageNumber)}
              title={`الانتقال إلى الصفحة ${toArabicDigits(companionPageNumber)}`}
              className="relative z-10 block h-full w-full cursor-pointer select-none touch-none [-webkit-touch-callout:none]"
            />
          </div>
        )}
      </div>

      {/* Ornamental Page Cartouche Footer when overlay hidden */}
      <AnimatePresence>
        {!initializing && !error && !controlsVisible && (
          <motion.div
            key="cartouche-footer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={TRANSITION_CHROME}
          >
            {spreadActive && companionPageNumber ? (
              <div dir="rtl" className="grid shrink-0 grid-cols-2">
                <div className={pageNumber % 2 === 1 ? "order-1" : "order-2"}>
                  <PageCartoucheFooter
                    pageNumber={pageNumber}
                    hizbNumber={pageMeta.hizbNumber}
                    isDark={isDark}
                    oledBlack={oledActive}
                  />
                </div>
                <div className={pageNumber % 2 === 1 ? "order-2" : "order-1"}>
                  <PageCartoucheFooter
                    pageNumber={companionPageNumber}
                    hizbNumber={companionMeta.hizbNumber}
                    isDark={isDark}
                    oledBlack={oledActive}
                  />
                </div>
              </div>
            ) : (
              <PageCartoucheFooter
                pageNumber={pageNumber}
                hizbNumber={pageMeta.hizbNumber}
                isDark={isDark}
                oledBlack={oledActive}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Overlay Chrome (matches Screenshot 7) */}
      <AnimatePresence>
        {controlsVisible && !initializing && !error && (
          <>
            {/* Top Overlay Toolbar */}
            <motion.header
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={TRANSITION_CHROME}
              className={`absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-between px-4 backdrop-blur-md ${overlayBg}`}
            >
              <div className={`flex items-center gap-1.5 sm:gap-2 ${accent}`}>
                <button
                  type="button"
                  title="الإعدادات"
                  aria-label="الإعدادات"
                  onClick={() => setActiveModal({ type: "settings" })}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Settings className="h-6 w-6" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  title={t.today}
                  aria-label={t.today}
                  onClick={() => setActiveModal({ type: "today" })}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Calendar className="h-6 w-6" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  title={t.search}
                  aria-label={t.search}
                  onClick={() => setActiveModal({ type: "search" })}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Search className="h-6 w-6" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  title={t.hifzMode}
                  aria-label={
                    memorizationActive ? "إيقاف وضع الحفظ" : t.hifzMode
                  }
                  onClick={() => {
                    clearSelection();
                    setAudioControlsOpen(false);
                    setMemorizationActive((v) => !v);
                  }}
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${
                    memorizationActive ? "bg-[#176B45]/15" : ""
                  }`}
                >
                  {memorizationActive ? (
                    <EyeOff className="h-6 w-6" strokeWidth={1.85} />
                  ) : (
                    <Eye className="h-6 w-6" strokeWidth={1.85} />
                  )}
                </button>
                <button
                  type="button"
                  title={
                    state.spreadEnabled ? "عرض صفحة واحدة" : "عرض صفحتين"
                  }
                  aria-label={
                    state.spreadEnabled ? "عرض صفحة واحدة" : "عرض صفحتين"
                  }
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      spreadEnabled: !prev.spreadEnabled,
                    }))
                  }
                  className={`hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10 lg:flex ${
                    state.spreadEnabled ? "bg-[#176B45]/15" : ""
                  }`}
                >
                  <Columns2 className="h-5 w-5" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  title="اختصارات لوحة المفاتيح"
                  aria-label="اختصارات لوحة المفاتيح"
                  onClick={() => setActiveModal({ type: "shortcuts" })}
                  className="hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10 lg:flex"
                >
                  <Keyboard className="h-5 w-5" strokeWidth={1.85} />
                </button>
              </div>

              <div
                className={`hidden items-center gap-2 truncate px-3 text-xs font-semibold md:flex ${headerMuted}`}
              >
                <span className="truncate">
                  {spreadActive && companionPageNumber
                    ? `${juzLabel(pageMeta.juz)} • ص ${toArabicDigits(Math.min(pageNumber, companionPageNumber))}–${toArabicDigits(Math.max(pageNumber, companionPageNumber))}`
                    : `${juzLabel(pageMeta.juz)} • ${pageMeta.surahNames.length > 0 ? pageMeta.surahNames.join(" ") : pageMeta.surahName} • ص ${toArabicDigits(pageNumber)}`}
                </span>
                {pageMeta.sajdahs.length > 0 && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      isDark
                        ? "bg-[#7FD1A6]/15 text-[#7FD1A6]"
                        : "bg-[#176B45]/10 text-[#176B45]"
                    }`}
                  >
                    سجدة
                  </span>
                )}
              </div>

              <button
                type="button"
                title={t.indexDrawer}
                aria-label={t.indexDrawer}
                onClick={() =>
                  setActiveModal({ type: "drawer", tab: "surahs" })
                }
                className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
              >
                <List className="h-6 w-6" strokeWidth={1.85} />
              </button>
            </motion.header>

            {/* Bottom Floating Reciter Pill + Memorization Audio Popover */}
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={SPRING_PILL}
              className="pointer-events-none absolute inset-x-0 bottom-[66px] z-20 flex flex-col items-center px-4"
            >
              <AnimatePresence>
                {audioControlsOpen && (
                  <AudioControlsPopover
                    atlas={atlasRef.current}
                    repeatCount={state.audioRepeatCount}
                    shadowGapSeconds={state.audioShadowGapSeconds}
                    shadowCountdown={shadowCountdown}
                    speed={state.audioSpeed}
                    sleepMode={sleepMode}
                    sleepSecondsLeft={sleepSecondsLeft}
                    pageAyahKeys={pageAyahKeys}
                    rangeLoop={rangeLoop}
                    locale={state.locale}
                    isDark={isDark}
                    oledBlack={oledActive}
                    onChangeRepeat={(count) =>
                      setState((prev) => ({
                        ...prev,
                        audioRepeatCount: count,
                      }))
                    }
                    onChangeShadowGap={(gap) =>
                      setState((prev) => ({
                        ...prev,
                        audioShadowGapSeconds: gap,
                      }))
                    }
                    onChangeSpeed={(speed) =>
                      setState((prev) => ({ ...prev, audioSpeed: speed }))
                    }
                    onSelectSleepTimer={(mode) => {
                      setSleepMode(mode);
                      if (mode === "off" || mode === "page") {
                        setSleepSecondsLeft(null);
                      } else {
                        setSleepSecondsLeft(Number(mode) * 60);
                      }
                    }}
                    onChangeRangeLoop={(next) => setRangeLoop(next)}
                    onPlayRangeLoop={(override) => {
                      const next = override ?? rangeLoop;
                      if (next.mode === "cross" && next.startRef && next.endRef) {
                        const nextLoop: AyahRangeLoopConfig = {
                          ...next,
                          enabled: true,
                          mode: "cross",
                        };
                        rangeLoopRef.current = nextLoop;
                        setRangeLoop(nextLoop);
                        playLimitRef.current = { mode: "continuous" };
                        setAudioControlsOpen(false);
                        const startS = next.startRef.surah;
                        const startA = next.startRef.ayah;
                        const targetPage =
                          atlasRef.current?.pageOf(startS, startA) ?? pageNumber;
                        if (targetPage === pageNumber && pageAyahKeys.length > 0) {
                          const idx = pageAyahKeys.findIndex(
                            ([s, a]) => s === startS && a === startA
                          );
                          playAyahQueue(pageAyahKeys, idx >= 0 ? idx : 0);
                        } else {
                          void loadPage(targetPage, { keepAudio: true }).then(
                            (pg) => {
                              if (!pg) return;
                              const keys = pg.ayahKeys();
                              const idx = keys.findIndex(
                                ([s, a]) => s === startS && a === startA
                              );
                              if (keys.length > 0) {
                                playAyahQueue(keys, idx >= 0 ? idx : 0);
                              }
                            }
                          );
                        }
                        return;
                      }
                      if (pageAyahKeys.length === 0) return;
                      const safeStart = Math.max(
                        0,
                        Math.min(next.startIndex, pageAyahKeys.length - 1)
                      );
                      const safeEnd = Math.max(
                        safeStart,
                        Math.min(next.endIndex, pageAyahKeys.length - 1)
                      );
                      const nextLoop: AyahRangeLoopConfig = {
                        enabled: true,
                        mode: "page",
                        startIndex: safeStart,
                        endIndex: safeEnd,
                      };
                      rangeLoopRef.current = nextLoop;
                      setRangeLoop(nextLoop);
                      playLimitRef.current = { mode: "continuous" };
                      setAudioControlsOpen(false);
                      playAyahQueue(pageAyahKeys, safeStart);
                    }}
                    onClose={() => setAudioControlsOpen(false)}
                  />
                )}
              </AnimatePresence>

              <motion.div
                layout
                transition={SPRING_PILL}
                className={`pointer-events-auto flex h-12 items-center gap-2 rounded-2xl px-3 shadow-lg backdrop-blur-md ring-1 ${
                  oledActive
                    ? "bg-[#151515]/95 text-[#ECE7DC] ring-white/10"
                    : isDark
                      ? "bg-[#2A2E29]/95 text-[#ECE7DC] ring-white/10"
                      : "bg-[#F2EDE4]/95 text-[#176B45] ring-black/5"
                }`}
              >
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={audioPlaying ? "إيقاف التلاوة" : "تشغيل التلاوة"}
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {audioBuffering ? (
                      <motion.div
                        key="buffering"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.14 }}
                        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                      />
                    ) : audioPlaying ? (
                      <motion.span
                        key="pause"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.14 }}
                        className="flex items-center justify-center"
                      >
                        <Pause className="h-6 w-6 fill-current" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="play"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.14 }}
                        className="flex items-center justify-center"
                      >
                        <Play className="h-6 w-6 fill-current" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <AnimatePresence initial={false}>
                  {audioPlaying && playingAyah && (
                    <motion.div
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.18, ease: EASE_ARCHIVAL }}
                      className="flex items-center overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => handleSkipPlayingAyah(-1)}
                        aria-label="الآية السابقة"
                        title="الآية السابقة"
                        className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                      >
                        <SkipForward className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSkipPlayingAyah(1)}
                        aria-label="الآية التالية"
                        title="الآية التالية"
                        className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                      >
                        <SkipBack className="h-4 w-4" />
                      </button>
                      {shadowCountdown !== null && shadowCountdown > 0 && (
                        <span
                          className={`mx-1 rounded-md bg-[#176B45]/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${accent}`}
                        >
                          {state.locale === "en"
                            ? `Repeat ${shadowCountdown}s`
                            : `ردّد ${toArabicDigits(shadowCountdown)}ث`}
                        </span>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setActiveModal({ type: "reciters" })}
                  className={`flex items-center gap-1.5 rounded-xl px-2 py-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                >
                  <ChevronDown className="h-4 w-4" />
                  <span className="text-sm font-semibold">
                    {activeReciter.name}
                  </span>
                  {audioPlaying && !audioBuffering && (
                    <span
                      aria-hidden="true"
                      className="flex h-3.5 items-center gap-0.5 px-0.5"
                    >
                      <span
                        className="audio-wave-bar h-3 w-0.5 rounded-full bg-current"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="audio-wave-bar h-3.5 w-0.5 rounded-full bg-current"
                        style={{ animationDelay: "160ms" }}
                      />
                      <span
                        className="audio-wave-bar h-2.5 w-0.5 rounded-full bg-current"
                        style={{ animationDelay: "320ms" }}
                      />
                    </span>
                  )}
                  {playingAyah && (
                    <span className="mr-0.5 rounded-full bg-black/10 px-1.5 py-0.5 text-[11px] tabular-nums dark:bg-white/15">
                      {toArabicDigits(playingAyah.ayah)}
                    </span>
                  )}
                </button>

                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => setAudioControlsOpen((v) => !v)}
                  aria-label="إعدادات التكرار والسرعة ومؤقت النوم"
                  title="إعدادات التلاوة والحفظ"
                  className={`flex h-9 items-center gap-1 rounded-xl px-2 transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${
                    audioControlsOpen ? "bg-[#176B45]/12" : ""
                  } ${accent}`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {(state.audioRepeatCount !== 1 ||
                    state.audioSpeed !== 1 ||
                    sleepMode !== "off") && (
                    <span className="text-[11px] font-semibold tabular-nums">
                      {[
                        state.audioRepeatCount === 0
                          ? "∞"
                          : state.audioRepeatCount > 1
                            ? `${toArabicDigits(state.audioRepeatCount)}×`
                            : null,
                        state.audioSpeed !== 1
                          ? `${toArabicDigits(String(state.audioSpeed).replace(".", "٫"))}×`
                          : null,
                        sleepMode === "page"
                          ? "صفحة"
                          : sleepSecondsLeft !== null
                            ? formatSleepCountdown(sleepSecondsLeft)
                            : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </motion.button>
              </motion.div>
            </motion.div>

            {/* Bottom Scrubber Footer */}
            <motion.footer
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={TRANSITION_CHROME}
              className={`absolute inset-x-0 bottom-0 z-20 flex h-14 items-center gap-3 px-4 backdrop-blur-md ${overlayBg}`}
            >
              <button
                type="button"
                title="الفواصل والملاحظات"
                aria-label="الفواصل والملاحظات"
                onClick={() =>
                  setActiveModal({ type: "drawer", tab: "bookmarks" })
                }
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
              >
                <FileEdit className="h-5 w-5" strokeWidth={1.8} />
              </button>

              <div className="relative flex flex-1 items-center" dir="rtl">
                <div
                  className={`pointer-events-none absolute inset-x-0 h-[22px] rounded-full ${
                    isDark ? "bg-white/10" : "bg-[#E6DFD3]"
                  }`}
                >
                  <div
                    className="absolute inset-y-0 right-0 rounded-full bg-[#176B45]/15"
                    style={{ width: `${sliderPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  dir="rtl"
                  min={1}
                  max={604}
                  step={1}
                  value={displayPage}
                  aria-label="رقم الصفحة"
                  onChange={(e) => setSliderDraft(Number(e.target.value))}
                  onPointerUp={() => {
                    if (sliderDraft !== null && sliderDraft !== pageNumber) {
                      void loadPage(sliderDraft, { recordJump: true });
                    }
                  }}
                  onKeyUp={() => {
                    if (sliderDraft !== null && sliderDraft !== pageNumber) {
                      void loadPage(sliderDraft, { recordJump: true });
                    }
                  }}
                  style={
                    {
                      "--slider-ink": "#176B45",
                    } as React.CSSProperties
                  }
                  className="mushaf-slider relative z-10 w-full bg-transparent"
                />
              </div>

              <button
                type="button"
                title={
                  previousJumpPage
                    ? `العودة إلى صفحة ${toArabicDigits(previousJumpPage)}`
                    : "الصفحة الحالية"
                }
                onClick={() => {
                  if (previousJumpPage && previousJumpPage !== pageNumber) {
                    const backTarget = previousJumpPage;
                    setPreviousJumpPage(null);
                    void loadPage(backTarget);
                  }
                }}
                className={`flex w-10 shrink-0 flex-col items-center justify-center leading-none ${accent}`}
              >
                <Undo2 className="h-5 w-5" strokeWidth={1.85} />
                <span className="mt-0.5 text-[10px] font-semibold">
                  {toArabicDigits(displayPage)}
                </span>
              </button>
            </motion.footer>
          </>
        )}
      </AnimatePresence>

      {/* Memorization (Hifz) Hide/Reveal Bar */}
      <AnimatePresence>
        {memorizationActive && !initializing && !error && (
          <MemorizationBar
            maskStyle={state.memorizationMaskStyle}
            hiddenCount={hiddenWordCount}
            currentReview={
              state.hifzReviews.find((r) => r.page === pageNumber) ?? null
            }
            dueReviewCount={getDueHifzReviews(state.hifzReviews).length}
            isDark={isDark}
            oledBlack={oledActive}
            onChangeStyle={(style) =>
              setState((prev) => ({ ...prev, memorizationMaskStyle: style }))
            }
            onRevealNextWord={() => {
              const page = pageRef.current;
              if (!page) return;
              page.unmaskNext(1);
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onRevealNextLine={() => {
              const page = pageRef.current;
              if (!page) return;
              page.unmaskNext(5);
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onRevealFirstWords={() => {
              const page = pageRef.current;
              if (!page) return;
              page.maskAll();
              for (let i = 0; i < page.nWords; i++) {
                if (page.wordKey(i).endsWith(":1")) {
                  page.unmaskWord(i);
                }
              }
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onHidePrevious={() => {
              const page = pageRef.current;
              if (!page) return;
              page.maskBack(1);
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onRevealAll={() => {
              const page = pageRef.current;
              if (!page) return;
              page.unmaskAll();
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onHideAll={() => {
              const page = pageRef.current;
              if (!page) return;
              page.maskAll();
              setHiddenWordCount(page.maskHidden().length);
              drawFrame();
            }}
            onRatePage={(rating: HifzRating) => {
              const surahLabel = pageMeta.surahName || `صفحة ${pageNumber}`;
              let nextEntryLabel = "";
              setState((prev) => {
                const existing = prev.hifzReviews.find(
                  (r) => r.page === pageNumber
                );
                const updated = computeNextHifzReview(
                  existing,
                  pageNumber,
                  surahLabel,
                  rating
                );
                nextEntryLabel = formatRelativeReview(updated.nextReviewAt);
                const rest = prev.hifzReviews.filter(
                  (r) => r.page !== pageNumber
                );
                return {
                  ...prev,
                  hifzReviews: [...rest, updated].sort(
                    (a, b) => a.nextReviewAt - b.nextReviewAt
                  ),
                };
              });
              showMessage(
                nextEntryLabel
                  ? `تم جدولة مراجعة الصفحة (${nextEntryLabel})`
                  : "تم حفظ تقييم الحفظ"
              );
            }}
            onClose={() => setMemorizationActive(false)}
          />
        )}
      </AnimatePresence>

      {/* Ayah Tap Bottom Sheet */}
      <AnimatePresence>
        {selectedAyah && (
          <AyahSheet
            surah={selectedAyah.surah}
            ayah={selectedAyah.ayah}
            page={pageNumber}
            surahName={selectedAyah.surahName}
            ayahText={selectedAyah.text}
            isSajdah={pageMeta.sajdahs.some(
              (s) =>
                s.surah === selectedAyah.surah && s.ayah === selectedAyah.ayah
            )}
            isStarred={isSelectedAyahStarred}
            greenBookmark={state.greenBookmark}
            existingNote={selectedAyahNote}
            isDark={isDark}
            oledBlack={oledActive}
            onToggleStar={handleToggleStar}
            onCopy={() => void handleCopySelectedAyah()}
            onShare={handleShareSelectedAyah}
            onSetGreenBookmark={handleSetGreenBookmark}
            onAddCustomBookmark={handleAddCustomBookmark}
            onPlay={() =>
              handlePlayFromAyah(
                selectedAyah.surah,
                selectedAyah.ayah,
                "continuous"
              )
            }
            onPlayUntil={(mode) =>
              handlePlayFromAyah(selectedAyah.surah, selectedAyah.ayah, mode)
            }
            onOpenTafsir={() => {
              const s = selectedAyah;
              clearSelection();
              setActiveModal({
                type: "tafsir",
                surah: s.surah,
                ayah: s.ayah,
                surahName: s.surahName,
                text: s.text,
              });
            }}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onClose={clearSelection}
          />
        )}
      </AnimatePresence>

      {/* Word Long-Press Menu */}
      <AnimatePresence>
        {selectedWord && (
          <WordMenuModal
            word={selectedWord}
            isDark={isDark}
            oledBlack={oledActive}
            onCopyWord={(withDiacritics) => {
              const text = withDiacritics
                ? selectedWord.wordUthmani
                : selectedWord.wordPlain;
              void navigator.clipboard
                ?.writeText(text)
                .then(() => showMessage("تم نسخ الكلمة"))
                .catch(() => showMessage("تعذر النسخ إلى الحافظة"));
            }}
            onSearchWord={(q) => {
              clearSelection();
              setActiveModal({ type: "search", initialQuery: q });
            }}
            onPlayAyah={() =>
              handlePlayFromAyah(
                selectedWord.surah,
                selectedWord.ayah,
                "continuous"
              )
            }
            onOpenTafsir={() => {
              const w = selectedWord;
              clearSelection();
              setActiveModal({
                type: "tafsir",
                surah: w.surah,
                ayah: w.ayah,
                surahName: w.surahName,
                text: w.ayahText,
              });
            }}
            onOpenFullAyahSheet={() =>
              openAyahSheet(selectedWord.surah, selectedWord.ayah)
            }
            onNotify={showMessage}
            onClose={clearSelection}
          />
        )}
      </AnimatePresence>

      {/* Modals & Drawer */}
      <AnimatePresence>
        {activeModal?.type === "drawer" && (
          <DrawerModal
            initialTab={activeModal.tab}
            atlas={atlasRef.current}
            currentPage={pageNumber}
            currentSurahNumber={pageMeta.surahNumber}
            greenBookmark={state.greenBookmark}
            bookmarks={state.bookmarks}
            favorites={state.favorites}
            notes={state.notes}
            history={state.history}
            khatmah={state.khatmah}
            hifzReviews={state.hifzReviews}
            locale={state.locale}
            isDark={isDark}
            oledBlack={oledActive}
            onSelectPage={(p, ayah) =>
              void loadPage(p, {
                highlightAyah: ayah,
                recordJump: true,
              })
            }
            onRemoveBookmark={(id) =>
              setState((prev) => ({
                ...prev,
                bookmarks: prev.bookmarks.filter((b) => b.id !== id),
              }))
            }
            onRemoveFavorite={(id) =>
              setState((prev) => ({
                ...prev,
                favorites: prev.favorites.filter((f) => f.id !== id),
              }))
            }
            onRemoveNote={(id) =>
              setState((prev) => ({
                ...prev,
                notes: prev.notes.filter((n) => n.id !== id),
              }))
            }
            onToggleCurrentPageKhatmah={() =>
              setState((prev) => {
                const exists = prev.khatmah.completedPages.includes(pageNumber);
                const nextPages = exists
                  ? prev.khatmah.completedPages.filter((p) => p !== pageNumber)
                  : [...prev.khatmah.completedPages, pageNumber];
                const todayKey = localDateKey(new Date());
                const prevLog = prev.khatmah.dailyLog ?? {};
                const curCount = prevLog[todayKey] ?? 0;
                const nextLog = {
                  ...prevLog,
                  [todayKey]: exists ? Math.max(0, curCount - 1) : curCount + 1,
                };
                return {
                  ...prev,
                  khatmah: {
                    ...prev.khatmah,
                    active: true,
                    startedAt: prev.khatmah.startedAt || Date.now(),
                    completedPages: nextPages,
                    dailyLog: nextLog,
                  },
                };
              })
            }
            onUpdateKhatmahDays={(days) =>
              setState((prev) => ({
                ...prev,
                khatmah: { ...prev.khatmah, targetDays: days, active: true },
              }))
            }
            onRemoveHifzReview={(pg) =>
              setState((prev) => ({
                ...prev,
                hifzReviews: prev.hifzReviews.filter((r) => r.page !== pg),
              }))
            }
            onResetKhatmah={() =>
              setState((prev) => ({
                ...prev,
                khatmah: {
                  active: false,
                  targetDays: prev.khatmah.targetDays,
                  completedPages: [],
                  startedAt: Date.now(),
                  dailyLog: {},
                },
              }))
            }
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "today" && (
          <TodayModal
            atlas={atlasRef.current}
            engine={engineRef.current}
            repository={repositoryRef.current}
            isDark={isDark}
            oledBlack={oledActive}
            onOpenTafsir={(ayah) =>
              setActiveModal({
                type: "tafsir",
                surah: ayah.surah,
                ayah: ayah.ayah,
                surahName: ayah.surahName,
                text: ayah.text,
              })
            }
            onOpenShare={(ayah) => openShareModal(ayah)}
            onJumpToAyah={(p, ayah) =>
              void loadPage(p, { highlightAyah: ayah, recordJump: true })
            }
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "search" && (
          <SearchModal
            atlas={atlasRef.current}
            engine={engineRef.current}
            currentPage={pageRef.current}
            repository={repositoryRef.current}
            initialQuery={activeModal.initialQuery}
            isDark={isDark}
            oledBlack={oledActive}
            onSelectPage={(p, ayah) =>
              void loadPage(p, { highlightAyah: ayah, recordJump: true })
            }
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "reciters" && (
          <ReciterModal
            selectedReciterId={state.reciterId}
            favoriteReciters={state.favoriteReciters}
            currentPageNumber={pageNumber}
            currentPageAyahKeys={pageAyahKeys}
            currentSurahNumber={pageMeta.surahNumber}
            currentJuzNumber={pageMeta.juz}
            atlas={atlasRef.current}
            isDark={isDark}
            oledBlack={oledActive}
            onSelectReciter={(nextId) => {
              setState((prev) => ({ ...prev, reciterId: nextId }));
              const rec = RECITERS.find((r) => r.id === nextId);
              if (rec && audioPlaying && playingAyah && pageRef.current) {
                const keys = pageRef.current.ayahKeys();
                const idx = keys.findIndex(
                  ([s, a]) =>
                    s === playingAyah.surah && a === playingAyah.ayah
                );
                playAyahQueue(keys, idx >= 0 ? idx : 0, rec.folder);
              }
            }}
            onToggleFavoriteReciter={(reciterId) =>
              setState((prev) => {
                const exists = prev.favoriteReciters.includes(reciterId);
                return {
                  ...prev,
                  favoriteReciters: exists
                    ? prev.favoriteReciters.filter((id) => id !== reciterId)
                    : [...prev.favoriteReciters, reciterId],
                };
              })
            }
            onNotify={showMessage}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "tafsir" && (
          <TafsirModal
            surah={activeModal.surah}
            ayah={activeModal.ayah}
            surahName={activeModal.surahName}
            ayahText={activeModal.text}
            enabledTafsirs={state.enabledTafsirs}
            enabledTranslations={state.enabledTranslations}
            isDark={isDark}
            oledBlack={oledActive}
            onToggleTafsirSource={(id) =>
              setState((prev) => {
                const exists = prev.enabledTafsirs.includes(id);
                const next = exists
                  ? prev.enabledTafsirs.filter((x) => x !== id)
                  : [...prev.enabledTafsirs, id];
                return {
                  ...prev,
                  enabledTafsirs:
                    next.length > 0 ? next : prev.enabledTafsirs,
                };
              })
            }
            onToggleTranslationSource={(id) =>
              setState((prev) => {
                const exists = prev.enabledTranslations.includes(id);
                const next = exists
                  ? prev.enabledTranslations.filter((x) => x !== id)
                  : [...prev.enabledTranslations, id];
                return {
                  ...prev,
                  enabledTranslations:
                    next.length > 0 ? next : prev.enabledTranslations,
                };
              })
            }
            onNavigateAyah={(delta) => void handleNavigateTafsirAyah(delta)}
            onOpenShareCard={() => {
              const target = activeModal;
              const p =
                atlasRef.current?.pageOf(target.surah, target.ayah) ??
                pageNumber;
              openShareModal({
                surah: target.surah,
                ayah: target.ayah,
                page: p,
                surahName: target.surahName,
                text: target.text,
                qvpPage: p === pageNumber ? pageRef.current : null,
              });
            }}
            onNotify={showMessage}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "share" && (
          <ShareAyahModal
            surahNumber={activeModal.surah}
            surahName={activeModal.surahName}
            ayahNumber={activeModal.ayah}
            pageNumber={activeModal.page}
            textWithDiacritics={activeModal.textWithDiacritics}
            textWithoutDiacritics={activeModal.textWithoutDiacritics}
            includeDiacritics={state.shareIncludeDiacritics}
            cardTheme={state.shareCardTheme}
            cardRatio={state.shareCardRatio}
            includeTranslation={state.shareIncludeTranslation}
            locale={state.locale}
            isDark={isDark}
            oledBlack={oledActive}
            onToggleDiacritics={(include) =>
              setState((prev) => ({ ...prev, shareIncludeDiacritics: include }))
            }
            onChangeCardTheme={(theme) =>
              setState((prev) => ({ ...prev, shareCardTheme: theme }))
            }
            onChangeCardRatio={(shareCardRatio) =>
              setState((prev) => ({ ...prev, shareCardRatio }))
            }
            onToggleTranslation={(shareIncludeTranslation) =>
              setState((prev) => ({ ...prev, shareIncludeTranslation }))
            }
            onNotify={showMessage}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "settings" && (
          <SettingsModal
            state={state}
            isDark={isDark}
            repository={repositoryRef.current}
            onChangeTheme={(theme) =>
              setState((prev) => ({ ...prev, theme }))
            }
            onToggleOledBlack={() =>
              setState((prev) => ({ ...prev, oledBlack: !prev.oledBlack }))
            }
            onToggleThematic={() =>
              setState((prev) => ({
                ...prev,
                thematicBreakdown: !prev.thematicBreakdown,
              }))
            }
            onChangeOrnamentStyle={(ornamentStyle) =>
              setState((prev) => ({ ...prev, ornamentStyle }))
            }
            onChangeLocale={(locale) =>
              setState((prev) => ({ ...prev, locale }))
            }
            onChangeBrightness={(readingBrightness) =>
              setState((prev) => ({ ...prev, readingBrightness }))
            }
            onChangeWarmth={(readingWarmth) =>
              setState((prev) => ({ ...prev, readingWarmth }))
            }
            onChangeAutoTurn={(autoTurnSeconds) =>
              setState((prev) => ({ ...prev, autoTurnSeconds }))
            }
            onToggleLongTap={() =>
              setState((prev) => ({
                ...prev,
                longTapEnabled: !prev.longTapEnabled,
              }))
            }
            onToggleShortTap={() =>
              setState((prev) => ({
                ...prev,
                shortTapEnabled: !prev.shortTapEnabled,
              }))
            }
            onToggleReminder={() =>
              setState((prev) => ({
                ...prev,
                reminderEnabled: !prev.reminderEnabled,
              }))
            }
            onChangeReminderTime={(time) =>
              setState((prev) => ({ ...prev, reminderTime: time }))
            }
            onImportBackup={(imported) =>
              setState((prev) => ({
                ...prev,
                ...imported,
                lastPage: prev.lastPage,
              }))
            }
            onNotify={showMessage}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "shortcuts" && (
          <ShortcutsModal
            isDark={isDark}
            oledBlack={oledActive}
            onClose={() => setActiveModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Floating Snackbar */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: EASE_ARCHIVAL }}
            className="pointer-events-none fixed inset-x-4 bottom-32 z-50 flex justify-center"
          >
            <div
              className={`rounded-xl px-4 py-2.5 text-sm shadow-lg backdrop-blur-md ${
                isDark
                  ? "bg-[#ECE7DC]/95 text-[#20231F]"
                  : "bg-[#24201B]/95 text-[#F8F1E3]"
              }`}
            >
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
