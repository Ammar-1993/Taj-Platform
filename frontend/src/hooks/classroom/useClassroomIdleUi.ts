"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseClassroomIdleUiOptions {
  inCall: boolean;
}

export function useClassroomIdleUi({ inCall }: UseClassroomIdleUiOptions) {
  const [isIdle, setIsIdle] = useState(false);
  const [absoluteFocusMode, setAbsoluteFocusMode] = useState(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Auto-hide UI Logic (Task 4 & Focus Mode) ──
  useEffect(() => {
    if (!inCall) return;

    const resetIdleTimer = () => {
      if (absoluteFocusMode) return;
      setIsIdle(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      // Auto-hide after 3 seconds of inactivity
      idleTimerRef.current = setTimeout(() => setIsIdle(true), 3000);
    };

    const handlePointerMove = (e: Event) => {
      // 1. If absolute focus mode is active, keep UI hidden
      if (absoluteFocusMode) return;

      let clientY = 0;
      if (e instanceof MouseEvent) {
        clientY = e.clientY;
      } else if (typeof window !== "undefined" && window.TouchEvent && e instanceof TouchEvent) {
        clientY = e.touches?.[0]?.clientY ?? 0;
      }

      // 2. Smart auto-show: If mouse/touch is near the top (80px) or bottom (120px) edges, show UI immediately
      if (clientY < 80 || clientY > window.innerHeight - 120) {
        setIsIdle(false);
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        return;
      }

      resetIdleTimer();
    };

    // Initial timer start
    resetIdleTimer();

    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mousedown", resetIdleTimer);
    window.addEventListener("touchstart", handlePointerMove, { passive: true });
    window.addEventListener("keydown", resetIdleTimer);

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mousedown", resetIdleTimer);
      window.removeEventListener("touchstart", handlePointerMove);
      window.removeEventListener("keydown", resetIdleTimer);
    };
  }, [inCall, absoluteFocusMode]);

  const forceHideUi = useCallback(() => {
    if (!absoluteFocusMode) {
      setIsIdle(true);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    }
  }, [absoluteFocusMode]);

  return {
    isIdle,
    isUiHidden: isIdle || absoluteFocusMode,
    absoluteFocusMode,
    setAbsoluteFocusMode,
    forceHideUi,
  };
}
