import type { Transition } from "motion/react";

/**
 * Calm, dignified motion presets tailored for reading the Mushaf.
 * Smooth deceleration without distracting overshoot.
 */
export const EASE_ARCHIVAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SPRING_SHEET: Transition = {
  type: "spring",
  damping: 32,
  stiffness: 340,
  mass: 0.9,
};

export const SPRING_PILL: Transition = {
  type: "spring",
  damping: 28,
  stiffness: 420,
  mass: 0.75,
};

export const SPRING_TAB: Transition = {
  type: "spring",
  damping: 30,
  stiffness: 400,
};

export const FADE_BACKDROP: Transition = {
  duration: 0.2,
  ease: EASE_ARCHIVAL,
};

export const TRANSITION_CHROME: Transition = {
  duration: 0.22,
  ease: EASE_ARCHIVAL,
};

export const TRANSITION_PAGE_TURN: Transition = {
  duration: 0.28,
  ease: EASE_ARCHIVAL,
};

export const MODAL_SURFACE_INITIAL = {
  y: 28,
  opacity: 0,
  scale: 0.985,
};

export const MODAL_SURFACE_ANIMATE = {
  y: 0,
  opacity: 1,
  scale: 1,
};

export const MODAL_SURFACE_EXIT = {
  y: 24,
  opacity: 0,
  scale: 0.985,
};
