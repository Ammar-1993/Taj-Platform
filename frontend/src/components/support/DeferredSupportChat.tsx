"use client";

import dynamic from "next/dynamic";

/**
 * Loads the floating AI support widget as a separate, client-only chunk so its chat logic,
 * Markdown renderer and SSE client never compete with the landing page's critical path.
 * The widget is a `position: fixed` overlay, so mounting it after hydration cannot shift layout.
 */
export const DeferredSupportChat = dynamic(
  () =>
    import("@/components/support/TajSupportChatWidget").then(
      (mod) => mod.TajSupportChatWidget
    ),
  { ssr: false }
);
