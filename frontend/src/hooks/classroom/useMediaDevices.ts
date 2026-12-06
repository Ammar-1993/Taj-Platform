"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

interface UseMediaDevicesOptions {
  inCall: boolean;
  onEnterCallOnDenied: () => void;
}

export function useMediaDevices({
  inCall,
  onEnterCallOnDenied,
}: UseMediaDevicesOptions) {
  const [cameraStatus, setCameraStatus] = useState<
    "pending" | "granted" | "denied"
  >("pending");
  const [micStatus, setMicStatus] = useState<"pending" | "granted" | "denied">(
    "pending",
  );
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [permBannerDismissed, setPermBannerDismissed] = useState(false);
  const [bannerShake, setBannerShake] = useState(false);

  const mediaStreamRef = useRef<MediaStream | null>(null);
  mediaStreamRef.current = mediaStream;

  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopMediaStream = useCallback(() => {
    const stream = mediaStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setMediaStream(null);
    }
  }, []);

  // CRITICAL Lobby→Call Track Handoff Rule:
  // Do NOT stop mediaStream tracks when `inCall` flips false → true (AgoraCall reuses lobbyMediaStream).
  // Stop tracks ONLY inside stopMediaStream() (on leave) AND on true component unmount so navigating
  // Back out of the Lobby turns off the hardware camera LED cleanly.
  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    };
  }, []);

  const requestMediaPermissions = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      });

      setCameraStatus("granted");
      setMicStatus("granted");
      setMediaStream(stream);
      setIsCameraEnabled(true);
      setIsMicEnabled(true);

      // Note: We DON'T set inCall(true) yet. We let them see the preview first.
    } catch (err: unknown) {
      console.error("Permission request failed:", err);
      const errorName = err instanceof Error ? err.name : "";

      if (
        errorName === "NotAllowedError" ||
        errorName === "PermissionDeniedError"
      ) {
        setCameraStatus("denied");
        setMicStatus("denied");
        setIsCameraEnabled(false);
        setIsMicEnabled(false);

        // Allow entering even if denied. Banner will surface automatically — no toast needed.
        setPermBannerDismissed(false);
        onEnterCallOnDenied();
      } else {
        toast.error("حدث خطأ أثناء محاولة الوصول للكاميرا والميكروفون.");
      }
    }
  }, [onEnterCallOnDenied]);

  const handleToggleCamera = useCallback(async () => {
    if (!inCall) {
      if (isCameraEnabled) {
        // Turn OFF camera hardware (stop track and remove from stream)
        const currentStream = mediaStreamRef.current;
        if (currentStream) {
          currentStream.getVideoTracks().forEach((track) => {
            track.stop();
            currentStream.removeTrack(track);
          });
        }
        setIsCameraEnabled(false);
      } else {
        // Turn ON camera hardware (fetch new video track and add to existing stream)
        try {
          const newStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 },
          });
          const newVideoTrack = newStream.getVideoTracks()[0];

          const currentStream = mediaStreamRef.current;
          if (currentStream) {
            currentStream.addTrack(newVideoTrack);
          } else {
            setMediaStream(newStream);
          }
          setIsCameraEnabled(true);
        } catch (err) {
          console.error("Failed to re-enable camera:", err);
          toast.error("حدث خطأ أثناء محاولة تشغيل الكاميرا.");
        }
      }
      return;
    }

    // In-call: we don't stop the hardware track to avoid renegotiation delays.
    // The AgoraCall component will simply mute the track (setEnabled(false)).
    setIsCameraEnabled((prev) => !prev);
  }, [inCall, isCameraEnabled]);

  const handleToggleMic = useCallback(() => {
    setIsMicEnabled((prev) => !prev);
  }, []);

  // 🛠 التعامل مع النقر على الأزرار المحظورة
  const handleDeniedClick = useCallback((type: "camera" | "mic") => {
    // Suppress all toasts — the banner is the sole notification surface for permission errors.
    // If it was dismissed, bring it back; always shake it as tactile feedback.
    void type; // consumed only for future extensibility
    setPermBannerDismissed(false);
    setBannerShake(true);
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setBannerShake(false), 600);
  }, []);

  const dismissPermBanner = useCallback(() => {
    setPermBannerDismissed(true);
  }, []);

  return {
    cameraStatus,
    micStatus,
    isCameraEnabled,
    isMicEnabled,
    mediaStream,
    permBannerDismissed,
    bannerShake,
    requestMediaPermissions,
    handleToggleCamera,
    handleToggleMic,
    handleDeniedClick,
    dismissPermBanner,
    stopMediaStream,
  };
}
