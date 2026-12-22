"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";

declare global {
  interface Window {
    __tajPendingSupportOpen?: { initialQuestion?: string };
  }
}

function SupportChatFabShell({
  onActivate,
  onPrefetch,
}: {
  onActivate: () => void;
  onPrefetch?: () => void;
}) {
  return (
    <div className="fixed bottom-6 start-6 z-40 print:hidden">
      <button
        type="button"
        onClick={onActivate}
        onPointerEnter={onPrefetch}
        onFocus={onPrefetch}
        aria-label="مساعد تاج الذكي دعم فوري - فتح المساعد الذكي للدعم الفني"
        className="group relative flex items-center gap-2.5 px-4 py-2.5 sm:py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 shadow-lg transition-colors duration-200 motion-reduce:transition-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
      >
        <div className="relative">
          <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
        </div>
        <div className="flex flex-col text-start leading-tight">
          <span className="text-xs sm:text-sm font-bold tracking-tight">
            مساعد تاج الذكي
          </span>
          <span className="text-[10px] text-slate-300 font-medium hidden sm:inline">
            دعم فوري
          </span>
        </div>
      </button>
    </div>
  );
}

const LazyTajSupportChatWidget = dynamic(
  () =>
    import("@/components/support/TajSupportChatWidget").then(
      (mod) => mod.TajSupportChatWidget
    ),
  {
    ssr: false,
    loading: () => <SupportChatFabShell onActivate={() => {}} />,
  }
);

/**
 * Renders a lightweight, pixel-identical static FAB button on initial mount and only
 * downloads/hydrates the full chat drawer, Markdown AST parser, and SSE client when
 * the user hovers, focuses, clicks the FAB, or triggers `open-taj-support-chat`.
 */
export function DeferredSupportChat() {
  const pathname = usePathname();
  const [activated, setActivated] = useState(false);

  const prefetchWidget = useCallback(() => {
    void import("@/components/support/TajSupportChatWidget");
  }, []);

  const handleShellClick = useCallback(() => {
    if (typeof window !== "undefined") {
      window.__tajPendingSupportOpen = {};
    }
    setActivated(true);
  }, []);

  useEffect(() => {
    if (activated) return;

    const handleCustomOpen = (e: Event) => {
      const customEvent = e as CustomEvent<{ initialQuestion?: string }>;
      window.__tajPendingSupportOpen = {
        initialQuestion: customEvent.detail?.initialQuestion,
      };
      setActivated(true);
    };

    window.addEventListener("open-taj-support-chat", handleCustomOpen);
    return () => {
      window.removeEventListener("open-taj-support-chat", handleCustomOpen);
    };
  }, [activated]);

  if (pathname?.startsWith("/classroom")) {
    return null;
  }

  if (!activated) {
    return (
      <SupportChatFabShell
        onActivate={handleShellClick}
        onPrefetch={prefetchWidget}
      />
    );
  }

  return <LazyTajSupportChatWidget />;
}
