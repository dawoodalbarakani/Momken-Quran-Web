"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { EASE_ARCHIVAL } from "@/src/utils/motion";

export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.22, ease: EASE_ARCHIVAL }}
    >
      {children}
    </MotionConfig>
  );
}
