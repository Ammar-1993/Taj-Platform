"use client";

import { useEffect, useState } from "react";
import { bookingService } from "@/services/api";

interface UseClassroomAccessOptions {
  bookingId: string;
  user: unknown;
  inCall: boolean;
  defaultWhiteboardRegion: string;
}

export function useClassroomAccess({
  bookingId,
  user,
  inCall,
  defaultWhiteboardRegion,
}: UseClassroomAccessOptions) {
  const [channelName, setChannelName] = useState("");
  const [agoraToken, setAgoraToken] = useState<string | null>(null);
  const [rtmToken, setRtmToken] = useState<string | null>(null);
  const [screenToken, setScreenToken] = useState<string | null>(null);
  const [whiteboardData, setWhiteboardData] = useState<{
    room_uuid: string;
    room_token: string;
  } | null>(null);
  const [whiteboardPending, setWhiteboardPending] = useState(false);
  const [whiteboardRegion, setWhiteboardRegion] = useState<string>(
    defaultWhiteboardRegion || "sg",
  );
  const [uid, setUid] = useState<number>(0);
  const [userRole, setUserRole] = useState<"host" | "audience">("audience");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAccess = async () => {
      try {
        const res = await bookingService.getClassroomAccess(Number(bookingId));
        const data = res.data;

        setChannelName(data.channel_name);
        setUid(data.uid);
        setUserRole(data.role === "host" ? "host" : "audience");

        if (data.token) {
          setAgoraToken(data.token);
        }

        if (data.rtm_token) {
          setRtmToken(data.rtm_token);
        }

        if (data.screen_token) {
          setScreenToken(data.screen_token);
        }

        if (data.whiteboard_region) {
          setWhiteboardRegion(data.whiteboard_region);
        }

        if (data.whiteboard?.room_uuid && data.whiteboard?.room_token) {
          setWhiteboardData(data.whiteboard);
          setWhiteboardPending(false);
        } else {
          setWhiteboardData(null);
          setWhiteboardPending(true);
        }

        setLoading(false);
      } catch {
        setError("فشل الاتصال بالغرفة الافتراضية أو غير مصرح لك.");
        setLoading(false);
      }
    };

    if (user && bookingId) {
      void fetchAccess();
    }
  }, [bookingId, user]);

  // 🔄 Polling for Whiteboard Data if pending
  // Uses the lightweight /whiteboard-status endpoint (no DB side effects,
  // no Agora token generation) instead of the full getClassroomAccess call.
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (whiteboardPending && !whiteboardData && !loading && !error && bookingId) {
      interval = setInterval(async () => {
        try {
          const res = await bookingService.getWhiteboardStatus(Number(bookingId));

          if (
            res.status === "ready" &&
            res.whiteboard?.room_uuid &&
            res.whiteboard?.room_token
          ) {
            setWhiteboardData(res.whiteboard);
            if (res.whiteboard_region) {
              setWhiteboardRegion(res.whiteboard_region);
            }
            setWhiteboardPending(false);
          }
          // 'pending' → keep polling; 'error' → also keep polling (transient server error)
        } catch (err) {
          console.error("Failed to poll whiteboard status:", err);
        }
      }, 3000); // 3s — safe since the endpoint is now side-effect-free
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [whiteboardPending, whiteboardData, loading, error, bookingId]);

  // ── Heartbeat: تُرسَل كل 30 ثانية أثناء الحصة لتفادي إغلاقها تلقائياً كـ"مهجورة" ──
  useEffect(() => {
    if (!inCall || !bookingId) return;

    const sendHeartbeat = () => {
      bookingService.sendHeartbeat(Number(bookingId)).catch(() => {
        // فشل صامت — انقطاع نبضة واحدة مقبول ضمن فترة السماح في الباك إند
      });
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 30000);

    return () => clearInterval(interval);
  }, [inCall, bookingId]);

  return {
    channelName,
    agoraToken,
    rtmToken,
    screenToken,
    whiteboardData,
    whiteboardPending,
    whiteboardRegion,
    uid,
    userRole,
    loading,
    error,
  };
}
