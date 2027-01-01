"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  ChevronDown,
  CloudOff,
  FileEdit,
  List,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  Undo2,
} from "lucide-react";
import AyahSheet, { type PlayUntilMode } from "@/components/AyahSheet";
import DrawerModal, { type DrawerTab } from "@/components/DrawerModal";
import ReciterModal from "@/components/ReciterModal";
import SearchModal from "@/components/SearchModal";
import SettingsModal from "@/components/SettingsModal";
import TafsirModal from "@/components/TafsirModal";
import TodayModal from "@/components/TodayModal";
import { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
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
  type ReaderPersistedState,
} from "@/src/storage/reader-store";
import { juzLabel, toArabicDigits } from "@/src/utils/arabic";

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
  | { type: "search" }
  | { type: "settings" }
  | { type: "reciters" }
  | {
      type: "tafsir";
      surah: number;
      ayah: number;
      surahName: string;
      text: string;
    }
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
  const viewRef = useRef<QvpView>({ ...IDENTITY_VIEW });
  const selectionHighlightRef = useRef<number>(0);
  const audioHighlightRef = useRef<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const drawFrameRef = useRef<() => void>(() => {});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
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

  const [systemDark, setSystemDark] = useState(false);
  const [state, setState] = useState<ReaderPersistedState>(DEFAULT_STATE);
  const [stateHydrated, setStateHydrated] = useState(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [selectedAyah, setSelectedAyah] = useState<SelectedAyah | null>(null);

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioBuffering, setAudioBuffering] = useState(false);
  const [playingAyah, setPlayingAyah] = useState<{
    surah: number;
    ayah: number;
  } | null>(null);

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

  const pageNumberRef = useRef(pageNumber);
  pageNumberRef.current = pageNumber;
  const loadingPageRef = useRef(loadingPage);
  loadingPageRef.current = loadingPage;
  const reciterIdRef = useRef(state.reciterId);
  reciterIdRef.current = state.reciterId;
  const audioPlayingRef = useRef(audioPlaying);
  audioPlayingRef.current = audioPlaying;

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
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!stateHydrated) return;
    saveReaderState({ ...state, lastPage: pageNumber });
  }, [pageNumber, state, stateHydrated]);

  const pageMeta = useMemo(() => {
    const atlas = atlasRef.current;
    if (!atlas)
      return {
        surahNumber: null as number | null,
        surahName: "",
        juz: null as number | null,
      };
    const range = atlas.pageRange(pageNumber);
    if (!range)
      return {
        surahNumber: null as number | null,
        surahName: "",
        juz: null as number | null,
      };
    const [surahNumber, ayahNum] = range.first;
    const surahName = atlas.surah(surahNumber)?.arabic ?? "";
    const juz = atlas.juzOf(surahNumber, ayahNum);
    return { surahNumber, surahName, juz };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageRevision, initializing]);

  const drawFrame = useCallback(() => {
    const page = pageRef.current;
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!page || !renderer || !canvas) return;

    const anim = page.tick(performance.now());
    const dpr = window.devicePixelRatio || 1;
    renderer.draw(page, viewRef.current, dpr);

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

  const clearSelection = useCallback(() => {
    const page = pageRef.current;
    if (page && selectionHighlightRef.current !== 0) {
      page.removeHighlight(selectionHighlightRef.current);
      selectionHighlightRef.current = 0;
      drawFrame();
    }
    setSelectedAyah(null);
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

    page.setDefaultColor(isDark ? "#ECE7DC" : "#24201B");
    const layout = page.layout({
      viewportW,
      viewportH,
      padTop: 0,
      padBottom: 0,
      padLeft: 0,
      padRight: 0,
    });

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
  }, [drawFrame, isDark]);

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
      audioRef.current?.pause();
      audioRef.current = null;
      preloadAudioRef.current = null;
      pageRef.current?.free();
      atlasRef.current?.free();
      engineRef.current?.free();
      repositoryRef.current?.dispose();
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

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
    }
    setAudioPlaying(false);
    setAudioBuffering(false);
    setPlayingAyah(null);
    playLimitRef.current = { mode: "continuous" };
    clearAudioHighlight();
  }, [clearAudioHighlight]);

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
      selectionHighlightRef.current = 0;
      audioHighlightRef.current = 0;

      try {
        const next = await repository.loadPage(engine, target);
        const previous = pageRef.current;
        pageRef.current = next;
        viewRef.current = { ...IDENTITY_VIEW };

        setPageNumber(target);
        setSliderDraft(null);
        setLoadingPage(false);
        setError(null);
        recordPageVisit(target, atlasRef.current);
        setPageRevision((r) => r + 1);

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
    [highlightAyahOnPage, recordPageVisit, stopAudio]
  );

  const playAyahQueue = useCallback(
    (
      queue: [number, number][],
      index: number,
      reciterFolderOverride?: string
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

      const folder =
        reciterFolderOverride ??
        (RECITERS.find((r) => r.id === reciterIdRef.current) ?? RECITERS[0])
          .folder;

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

      if (index + 1 < queue.length) {
        const [ns, na] = queue[index + 1];
        if (!preloadAudioRef.current) {
          preloadAudioRef.current = new Audio();
        }
        preloadAudioRef.current.src = ayahAudioUrl(folder, ns, na);
        preloadAudioRef.current.preload = "auto";
      }

      audio.src = ayahAudioUrl(folder, surah, ayah);
      audio.onplaying = () => setAudioBuffering(false);
      audio.onended = () => {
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
        } else if (curLimit.mode === "page") {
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
      audio.onerror = () => {
        setAudioBuffering(false);
        setAudioPlaying(false);
        showMessage("تعذر تشغيل التلاوة الصوتية، تحقق من الاتصال");
      };

      void audio.play().catch(() => {
        setAudioBuffering(false);
        setAudioPlaying(false);
        showMessage("تعذر بدء التلاوة الصوتية");
      });
    },
    [highlightAyahOnPage, loadPage, showMessage, stopAudio]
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
      if (activeModal !== null || selectedAyah !== null || initializing)
        return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        void loadPage(pageNumberRef.current + 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void loadPage(pageNumberRef.current - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, initializing, loadPage, selectedAyah]);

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

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      if (activePointersRef.current.size === 1) {
        gestureRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          startTime: performance.now(),
          lastX: e.clientX,
          lastY: e.clientY,
          moved: false,
          pinching: false,
          lastPinchDist: 0,
        };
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
    []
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
    [applyZoom, drawFrame]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      activePointersRef.current.delete(e.pointerId);
      const gesture = gestureRef.current;
      if (activePointersRef.current.size === 0) {
        gestureRef.current = null;
      }

      const page = pageRef.current;
      const qvp = qvpRef.current;
      if (!gesture || !page || !qvp || loadingPageRef.current) return;
      if (gesture.pinching) return;

      const totalDx = e.clientX - gesture.startX;
      const totalDy = e.clientY - gesture.startY;

      if (!gesture.moved && Math.hypot(totalDx, totalDy) < 6) {
        const rect = e.currentTarget.getBoundingClientRect();
        const vx = e.clientX - rect.left;
        const vy = e.clientY - rect.top;
        const layoutPt = page.viewToLayout(viewRef.current, vx, vy);
        const hit = page.hitTest(layoutPt.x, layoutPt.y);

        if (hit && hit.word >= 0 && hit.isExact) {
          const key = hit.ayahKey || page.wordKey(hit.word);
          const [sStr, aStr] = key.split(":");
          const surah = Number(sStr);
          const ayah = Number(aStr);
          if (Number.isInteger(surah) && Number.isInteger(ayah)) {
            highlightAyahOnPage("selection", surah, ayah);
            const surahName =
              atlasRef.current?.surah(surah)?.arabic ??
              `سورة ${toArabicDigits(surah)}`;
            const text = page.text(`${surah}:${ayah}`, {
              form: "rasm_uthmani",
            });
            setSelectedAyah({ surah, ayah, surahName, text });
            return;
          }
        }

        // Tapping outside words toggles clean reading mode vs overlay controls.
        if (selectedAyah) {
          clearSelection();
        } else {
          setControlsVisible((v) => !v);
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
          void loadPage(pageNumberRef.current + delta);
        }
      }
    },
    [clearSelection, highlightAyahOnPage, loadPage, selectedAyah]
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

  const handleShareSelectedAyah = useCallback(async () => {
    if (!selectedAyah) return;
    const formatted = `«${selectedAyah.text}»\n[سورة ${selectedAyah.surahName}: ${toArabicDigits(selectedAyah.ayah)}]`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `سورة ${selectedAyah.surahName} - آية ${toArabicDigits(selectedAyah.ayah)}`,
          text: formatted,
        });
        return;
      } catch {
        // Fallback to copy.
      }
    }
    await handleCopySelectedAyah();
  }, [handleCopySelectedAyah, selectedAyah]);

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
      {/* Subtle Mushaf Running Header (always visible, matches Screenshot 6) */}
      {!initializing && !error && (
        <div
          className={`flex shrink-0 items-center justify-between px-6 pb-1 pt-2.5 text-xs font-medium ${headerMuted}`}
        >
          <span>{juzLabel(pageMeta.juz)}</span>
          <span>{pageMeta.surahName}</span>
        </div>
      )}

      {/* Mushaf Page Stage */}
      <main
        ref={stageRef}
        className="relative flex-1 overflow-hidden touch-none"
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
          <>
            <canvas
              ref={canvasRef}
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="block h-full w-full cursor-pointer touch-none"
            />
            {loadingPage && (
              <div
                className={`absolute inset-x-0 top-0 h-0.5 overflow-hidden ${
                  isDark ? "bg-white/10" : "bg-[#E4D9C9]"
                }`}
              >
                <div className="h-full w-1/3 animate-pulse bg-[#176B45]" />
              </div>
            )}
          </>
        )}
      </main>

      {/* Clean Page Footer Number when overlay hidden (matches Screenshot 6) */}
      {!initializing && !error && !controlsVisible && (
        <div className="flex shrink-0 justify-center pb-2.5 pt-0.5">
          <span
            className={`rounded-full border px-3.5 py-0.5 text-xs ${
              isDark
                ? "border-[#ECE7DC]/20 text-[#ECE7DC]/65"
                : "border-[#8B7B65]/35 text-[#8B7B65]"
            }`}
          >
            {toArabicDigits(pageNumber)}
          </span>
        </div>
      )}

      {/* Floating Overlay Chrome (matches Screenshot 7) */}
      <AnimatePresence>
        {controlsVisible && !initializing && !error && (
          <>
            {/* Top Overlay Toolbar */}
            <motion.header
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.16 }}
              className={`absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-between px-4 backdrop-blur-sm ${overlayBg}`}
            >
              <div className={`flex items-center gap-2 ${accent}`}>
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
                  title="اليوم"
                  aria-label="اليوم"
                  onClick={() => setActiveModal({ type: "today" })}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Calendar className="h-6 w-6" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  title="بحث"
                  aria-label="بحث"
                  onClick={() => setActiveModal({ type: "search" })}
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Search className="h-6 w-6" strokeWidth={1.85} />
                </button>
              </div>

              <button
                type="button"
                title="الفهرس"
                aria-label="الفهرس"
                onClick={() =>
                  setActiveModal({ type: "drawer", tab: "surahs" })
                }
                className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
              >
                <List className="h-6 w-6" strokeWidth={1.85} />
              </button>
            </motion.header>

            {/* Bottom Floating Reciter Pill */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-none absolute inset-x-0 bottom-[66px] z-20 flex justify-center px-4"
            >
              <div
                className={`pointer-events-auto flex h-12 items-center gap-4 rounded-2xl px-4 shadow-md ring-1 ${
                  oledActive
                    ? "bg-[#151515] text-[#ECE7DC] ring-white/10"
                    : isDark
                      ? "bg-[#2A2E29] text-[#ECE7DC] ring-white/10"
                      : "bg-[#F2EDE4] text-[#176B45] ring-black/5"
                }`}
              >
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={audioPlaying ? "إيقاف التلاوة" : "تشغيل التلاوة"}
                  className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                >
                  {audioBuffering ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : audioPlaying ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="h-6 w-6 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModal({ type: "reciters" })}
                  className={`flex items-center gap-1.5 rounded-xl px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                >
                  <ChevronDown className="h-4 w-4" />
                  <span className="text-sm font-semibold">
                    {activeReciter.name}
                  </span>
                  {playingAyah && (
                    <span className="mr-1 rounded-full bg-black/10 px-1.5 py-0.5 text-[11px] dark:bg-white/15">
                      {toArabicDigits(playingAyah.ayah)}
                    </span>
                  )}
                </button>
              </div>
            </motion.div>

            {/* Bottom Scrubber Footer */}
            <motion.footer
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.16 }}
              className={`absolute inset-x-0 bottom-0 z-20 flex h-14 items-center gap-3 px-4 backdrop-blur-sm ${overlayBg}`}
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

      {/* Ayah Tap Bottom Sheet */}
      <AnimatePresence>
        {selectedAyah && (
          <AyahSheet
            ayah={selectedAyah.ayah}
            page={pageNumber}
            surahName={selectedAyah.surahName}
            ayahText={selectedAyah.text}
            isStarred={isSelectedAyahStarred}
            greenBookmark={state.greenBookmark}
            existingNote={selectedAyahNote}
            isDark={isDark}
            oledBlack={oledActive}
            onToggleStar={handleToggleStar}
            onCopy={() => void handleCopySelectedAyah()}
            onShare={() => void handleShareSelectedAyah()}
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
            khatmah={state.khatmah}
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
                return {
                  ...prev,
                  khatmah: {
                    ...prev.khatmah,
                    active: true,
                    startedAt: prev.khatmah.startedAt || Date.now(),
                    completedPages: nextPages,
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
            onResetKhatmah={() =>
              setState((prev) => ({
                ...prev,
                khatmah: {
                  active: false,
                  targetDays: prev.khatmah.targetDays,
                  completedPages: [],
                  startedAt: Date.now(),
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
            onJumpToAyah={(p, ayah) =>
              void loadPage(p, { highlightAyah: ayah, recordJump: true })
            }
            onNotify={showMessage}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.type === "search" && (
          <SearchModal
            atlas={atlasRef.current}
            engine={engineRef.current}
            currentPage={pageRef.current}
            repository={repositoryRef.current}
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
            onNavigateAyah={(delta) => void handleNavigateTafsirAyah(delta)}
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
      </AnimatePresence>

      {/* Floating Snackbar */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="pointer-events-none fixed inset-x-4 bottom-32 z-50 flex justify-center"
          >
            <div
              className={`rounded-xl px-4 py-2.5 text-sm shadow-lg ${
                isDark
                  ? "bg-[#ECE7DC] text-[#20231F]"
                  : "bg-[#24201B] text-[#F8F1E3]"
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
