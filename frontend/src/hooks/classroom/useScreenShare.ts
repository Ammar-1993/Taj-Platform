"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IAgoraRTCClient, ILocalVideoTrack } from "agora-rtc-sdk-ng";

const isDev = process.env.NODE_ENV === "development";

interface UseScreenShareOptions {
  appId: string;
  channelName: string;
  uid: number;
  screenToken: string | null;
  agoraToken: string | null;
}

export function useScreenShare({
  appId,
  channelName,
  uid,
  screenToken,
  agoraToken,
}: UseScreenShareOptions) {
  const [isSharing, setIsSharing] = useState(false);
  const [isRemoteSharing, setIsRemoteSharing] = useState(false);
  const [screenClient, setScreenClient] = useState<IAgoraRTCClient | null>(null);
  const [screenTrack, setScreenTrack] = useState<ILocalVideoTrack | null>(null);

  const screenClientRef = useRef<IAgoraRTCClient | null>(null);
  screenClientRef.current = screenClient;

  const screenTrackRef = useRef<ILocalVideoTrack | null>(null);
  screenTrackRef.current = screenTrack;

  // ── 4.5: Graceful Cleanup on Browser Close & Unmount ─────────────────────
  useEffect(() => {
    const handleUnload = () => {
      if (screenTrackRef.current) {
        screenTrackRef.current.close();
      }
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, []);

  useEffect(() => {
    return () => {
      if (screenTrackRef.current) {
        screenTrackRef.current.close();
        screenTrackRef.current = null;
      }
      if (screenClientRef.current) {
        void screenClientRef.current.leave().catch(() => {});
        screenClientRef.current = null;
      }
    };
  }, []);

  const stopScreenShare = useCallback(async () => {
    const track = screenTrackRef.current;
    const client = screenClientRef.current;
    if (track) {
      track.close();
      if (client) await client.leave();
    }
    setIsSharing(false);
    setScreenTrack(null);
    setScreenClient(null);
  }, []);

  // دالة مشاركة الشاشة (العميل المزدوج)
  const toggleScreenShare = useCallback(async () => {
    // استدعاء المكتبة داخلياً لتجنب مشاكل Vercel SSR
    const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;

    // حالة إيقاف المشاركة
    if (isSharing && screenTrackRef.current) {
      await stopScreenShare();
      return;
    }

    // حالة بدء المشاركة
    try {
      // 1. طلب إذن مشاركة الشاشة من المتصفح (نطلب الإذن أولاً لتجنب إنشاء عميل معلق إذا تراجع المستخدم)
      // 🚀 Network Resilience (Task 4): Use 5fps for screen sharing to save bandwidth while keeping text sharp.
      const track = await AgoraRTC.createScreenVideoTrack(
        {
          encoderConfig: {
            width: 1920,
            height: 1080,
            frameRate: 5,
            bitrateMax: 1500,
            bitrateMin: 600,
          },
          optimizationMode: "detail",
        },
        "disable",
      );

      // 2. إنشاء عميل (مستخدم) جديد مخصص للشاشة فقط
      // VP9: ضغط أفضل بـ 30% من VP8 بنفس الجودة البصرية
      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp9" });

      // Screen UID = uid + 1_000_000_000 (must match the backend's screen token issuer).
      // Agora UIDs are 32-bit unsigned integers (max 4,294,967,295).
      const AGORA_UID_MAX = 4_294_967_295;
      const SCREEN_UID_BASE = 1_000_000_000;
      const screenUid =
        uid + SCREEN_UID_BASE <= AGORA_UID_MAX
          ? uid + SCREEN_UID_BASE
          : 2_000_000_001;

      await client.join(
        appId,
        channelName,
        screenToken || agoraToken,
        screenUid,
      );

      // ── 3.6: Dual-stream for screen share ──────────────────────────────────
      try {
        await client.enableDualStream();
        client.setLowStreamParameter({
          width: 854,
          height: 480,
          framerate: 5,
          bitrate: 300,
        });
      } catch (err) {
        console.warn("[page] Failed to enable dual stream for screen share:", err);
      }

      // 3. البث للغرفة
      await client.publish(track);

      // 4. معالجة قيام المستخدم بالضغط على "إيقاف المشاركة" من شريط المتصفح الافتراضي
      track.on("track-ended", async () => {
        track.close();
        await client.leave();
        setIsSharing(false);
        setScreenTrack(null);
        setScreenClient(null);
      });

      setScreenClient(client);
      setScreenTrack(track);
      setIsSharing(true);
    } catch (error: unknown) {
      // نكتفي بتسجيل الخطأ في الكونسول للمطورين بدون إزعاج المعلم برسالة خطأ
      // لأن الإلغاء (Cancel) يعتبر خطأ في نظر المتصفح
      console.error("Screen share error:", error);
    }
  }, [isSharing, stopScreenShare, uid, appId, channelName, screenToken, agoraToken]);

  // ── 3.4: Screen-share token renewal callback ──────────────────────────────
  const handleTokenWillExpire = useCallback(
    (_freshToken: string, freshScreenToken: string | null) => {
      const client = screenClientRef.current;
      if (freshScreenToken && client) {
        client
          .renewToken(freshScreenToken)
          .then(() => {
            if (isDev) console.log("[page] Screen token renewed successfully.");
          })
          .catch((err: unknown) =>
            console.warn("[page] Screen token renewal failed:", err),
          );
      }
    },
    [],
  );

  return {
    isSharing,
    isRemoteSharing,
    setIsRemoteSharing,
    screenTrack,
    toggleScreenShare,
    stopScreenShare,
    handleTokenWillExpire,
  };
}
