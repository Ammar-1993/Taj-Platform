"use client";

import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { bookingService } from "@/services/api";
import { queryKeys } from "@/lib/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import FloatingVideoWidget from "@/components/classroom/FloatingVideoWidget";
import LobbyPreview from "@/components/classroom/LobbyPreview";
import ClassroomControlDock from "@/components/classroom/ClassroomControlDock";
import { showApiError } from "@/hooks/useApiError";
import { useClassroomAccess } from "@/hooks/classroom/useClassroomAccess";
import { useMediaDevices } from "@/hooks/classroom/useMediaDevices";
import { useScreenShare } from "@/hooks/classroom/useScreenShare";
import { useClassroomIdleUi } from "@/hooks/classroom/useClassroomIdleUi";
import {
  Video,
  Lock,
  AlertTriangle,
  Loader2,
  Coins,
  X,
} from "lucide-react";

const AGORA_APP_ID = (process.env.NEXT_PUBLIC_AGORA_APP_ID || "").trim();
const WHITEBOARD_APP_ID = (
  process.env.NEXT_PUBLIC_WHITEBOARD_APP_IDENTIFIER || ""
).trim();
const WHITEBOARD_REGION = (
  process.env.NEXT_PUBLIC_WHITEBOARD_REGION || "sg"
).trim();

// استدعاء مكون الكاميرا الآمن من SSR
const AgoraCall = dynamic(() => import("@/components/classroom/AgoraCall"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full space-y-4">
      <Loader2 className="w-12 h-12 text-blue-500 animate-spin motion-reduce:animate-none" />
      <p className="text-white font-bold animate-pulse motion-reduce:animate-none flex items-center gap-2">
        جاري تشغيل الكاميرا وإعداد الاتصال... <Video className="w-5 h-5" />
      </p>
    </div>
  ),
});

// استدعاء السبورة التفاعلية من SSR
const Whiteboard = dynamic(() => import("@/components/classroom/Whiteboard"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full space-y-4 bg-white/5 backdrop-blur-md rounded-xl">
      <Loader2 className="w-10 h-10 text-blue-400 animate-spin motion-reduce:animate-none" />
      <p className="text-blue-100 font-medium">
        جاري إعداد السبورة التفاعلية...
      </p>
    </div>
  ),
});

interface ClassroomPageProps {
  params: Promise<{ id: string }>;
}

export default function ClassroomPage({ params: _params }: ClassroomPageProps) {
  void _params;
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const routeParams = useParams();
  const queryClient = useQueryClient();

  const bookingId = (routeParams?.id as string) || "";
  const isTeacher = user?.roles?.some((r) => r.name === "teacher");

  const [inCall, setInCall] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Ref for the full-screen screen-share background div (used by AgoraCall via externalScreenRef)
  const screenBgRef = useRef<HTMLDivElement>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const enterCallOnDenied = useCallback(() => {
    setInCall(true);
  }, []);

  const {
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
  } = useClassroomAccess({
    bookingId,
    user,
    inCall,
    defaultWhiteboardRegion: WHITEBOARD_REGION || "sg",
  });

  const {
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
  } = useMediaDevices({
    inCall,
    onEnterCallOnDenied: enterCallOnDenied,
  });

  const {
    isSharing,
    isRemoteSharing,
    setIsRemoteSharing,
    screenTrack,
    toggleScreenShare,
    stopScreenShare,
    handleTokenWillExpire,
  } = useScreenShare({
    appId: AGORA_APP_ID,
    channelName,
    uid,
    screenToken,
    agoraToken,
  });

  const {
    isUiHidden,
    absoluteFocusMode,
    setAbsoluteFocusMode,
    forceHideUi,
  } = useClassroomIdleUi({ inCall });

  // 🚪 دالة المغادرة المؤقتة / العادية
  const handleLeave = useCallback(async () => {
    stopMediaStream();
    await stopScreenShare();
    setInCall(false);
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => router.replace("/dashboard"), 1000);
  }, [stopMediaStream, stopScreenShare, router]);

  // 🔴 دالة إنهاء الحصة
  const handleCompleteClass = useCallback(async () => {
    setShowEndConfirm(false);
    setIsEnding(true);
    try {
      await bookingService.complete(Number(bookingId));

      // Invalidate queries to refresh dashboard and wallet data
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.wallet.all });

      toast.success(
        <div className="flex items-center gap-2">
          تم إنهاء الحصة بنجاح! وتم إيداع الأرباح. <Coins className="w-4 h-4" />
        </div>,
      );
      await handleLeave();
    } catch (err: unknown) {
      showApiError(err, "حدث خطأ أثناء إنهاء الحصة");
      setIsEnding(false);
    }
  }, [bookingId, queryClient, handleLeave]);

  // 🔐 طلب الصلاحيات
  const handleJoinRequest = useCallback(() => {
    if (cameraStatus === "granted" && micStatus === "granted") {
      // 🚀 Hardware Track Reusability (Task 4):
      // We DON'T stop the tracks here anymore. We pass them to AgoraCall.
      setInCall(true);
      return;
    }
    void requestMediaPermissions();
  }, [cameraStatus, micStatus, requestMediaPermissions]);

  // 🛡️ Memoized callbacks so Whiteboard & ClassroomControlDock keep React.memo stability across isIdle toggles
  const handleToggleFocusMode = useCallback((targetState?: boolean) => {
    setAbsoluteFocusMode((prev) => {
      const next = typeof targetState === "boolean" ? targetState : !prev;
      if (next) {
        setShowWhiteboard(true);
      }
      return next;
    });
  }, [setAbsoluteFocusMode]);

  const handleRemoteFocusModeToggle = useCallback((isFocus: boolean) => {
    setAbsoluteFocusMode(isFocus);
    if (isFocus) {
      setShowWhiteboard(true);
      toast.success("قام المعلم بتفعيل وضع التركيز المطلق 🎯", {
        id: "focus-mode-toggle",
        duration: 3500,
        icon: "🎯",
      });
    } else {
      toast("تم إنهاء وضع التركيز المطلق", {
        id: "focus-mode-toggle",
        duration: 2500,
      });
    }
  }, [setAbsoluteFocusMode]);

  const handleRemoteWhiteboardToggle = useCallback((isOpen: boolean) => {
    setShowWhiteboard(isOpen);
    if (isOpen) {
      toast.success("قام المعلم بفتح السبورة التفاعلية (وضع المتابعة)", {
        id: "whiteboard-toggle",
        duration: 3500,
        icon: "📋",
      });
    } else {
      toast("أغلق المعلم السبورة التفاعلية", {
        id: "whiteboard-toggle",
        duration: 2500,
      });
    }
  }, []);

  const handleToggleWhiteboard = useCallback(() => {
    setShowWhiteboard((prev) => !prev);
  }, []);

  const handleOpenEndConfirm = useCallback(() => {
    setShowEndConfirm(true);
  }, []);

  // 🛡️ Memoize rtcProps to prevent AgoraCall from re-rendering on every parent state change (like isIdle)
  const rtcProps = useMemo(() => ({
    appId: AGORA_APP_ID,
    channel: channelName,
    token: agoraToken,
    uid: uid,
    role: userRole,
  }), [channelName, agoraToken, uid, userRole]);

  if (authLoading || loading)
    return (
      <div
        className="h-[100dvh] flex items-center justify-center font-bold text-xl animate-pulse motion-reduce:animate-none bg-gray-900 text-white gap-3"
        dir="rtl"
      >
        جاري تجهيز الفصل الافتراضي... <Lock className="w-6 h-6" />
      </div>
    );

  if (error)
    return (
      <div
        className="h-[100dvh] flex flex-col items-center justify-center bg-gray-900 text-white"
        dir="rtl"
      >
        <AlertTriangle className="text-red-500 w-16 h-16 mb-4" />
        <h2 className="font-bold text-2xl mb-2">عذراً، حدث خطأ</h2>
        <p className="text-gray-400 mb-6">{error}</p>
        <button
          type="button"
          onClick={() => router.replace("/dashboard")}
          className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
        >
          العودة للوحة التحكم
        </button>
      </div>
    );

  return (
    <div
      className="h-[100dvh] w-full bg-slate-950 text-white flex flex-col overflow-hidden relative"
      dir="rtl"
    >
      {/* 1. Floating Header — Room Info Badge Only */}
      <div
        className={`absolute top-0 left-0 w-full p-4 md:p-5 z-40 pointer-events-none transition-all duration-300 ease-in-out ${
          isUiHidden && inCall ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="inline-flex items-center gap-3 pointer-events-auto bg-black/30 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/5 shadow-lg">
          <div
            className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${inCall ? "bg-emerald-500 animate-pulse motion-reduce:animate-none" : "bg-amber-500"}`}
          />
          <div className="text-right">
            <h1 className="font-bold text-sm md:text-base leading-tight drop-shadow-lg">
              {isTeacher ? "لوحة تحكم المعلم" : "الفصل الافتراضي"}
            </h1>
            <p className="text-[10px] md:text-xs text-slate-300 font-medium opacity-80 mt-0.5">
              حصة رقم #{bookingId}
            </p>
          </div>
        </div>
      </div>

      {/* ⚠️ Permission Denied Banner — floats below header when mic/cam are blocked */}
      {inCall &&
        (cameraStatus === "denied" || micStatus === "denied") &&
        !permBannerDismissed && (
          <div className="absolute top-14 md:top-[68px] left-0 right-0 flex justify-center px-4 z-[45] pointer-events-none">
            <div
              className={`pointer-events-auto flex items-start gap-3 w-full max-w-lg bg-amber-950/90 backdrop-blur-xl border border-amber-500/20 rounded-2xl px-4 py-3 shadow-2xl shadow-black/40 transition-transform motion-reduce:transition-none ${
                bannerShake ? "animate-[shake_0.5s_ease-in-out] motion-reduce:animate-none" : ""
              }`}
              dir="rtl"
              role="alert"
            >
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-amber-200 font-bold text-sm leading-snug">
                  متصفحك يمنع الوصول للكاميرا والمايكروفون
                </p>
                <p className="text-amber-300/75 text-xs mt-1 leading-relaxed">
                  انقر على الأيقونة الموجودة بجوار رابط الموقع في شريط العنوان
                  أعلاه، وقم بتفعيل خيار{" "}
                  <strong className="text-amber-200 font-bold">«سماح»</strong>،
                  ثم أعد تحميل الصفحة.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissPermBanner}
                aria-label="إغلاق التنبيه"
                className="flex-shrink-0 p-1 rounded-lg text-amber-500/50 hover:text-amber-200 hover:bg-amber-500/10 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      {/* 2. Main Content Area */}
      <div className={`flex-1 relative overflow-hidden transition-all duration-300 ${showWhiteboard ? "p-0 rounded-none" : "p-2 md:p-4"}`}>
        {!inCall ? (
          <LobbyPreview
            cameraStatus={cameraStatus}
            isCameraEnabled={isCameraEnabled}
            isMicEnabled={isMicEnabled}
            mediaStream={mediaStream}
            onToggleCamera={handleToggleCamera}
            onToggleMic={handleToggleMic}
            onRequestPermissions={requestMediaPermissions}
            onJoinClass={handleJoinRequest}
          />
        ) : (
          <div className="w-full h-full relative">
            {/* ── Background 1: Interactive Whiteboard ── */}
            <div
              className={`absolute inset-0 transition-opacity duration-300 ${
                showWhiteboard && whiteboardData
                  ? "opacity-100 pointer-events-auto z-0"
                  : "opacity-0 pointer-events-none -z-10"
              }`}
              aria-hidden={!showWhiteboard}
            >
              {whiteboardData && (
                <Whiteboard
                  appIdentifier={WHITEBOARD_APP_ID}
                  roomUuid={whiteboardData.room_uuid}
                  roomToken={whiteboardData.room_token}
                  uid={uid.toString()}
                  isTeacher={!!isTeacher}
                  bookingId={bookingId}
                  region={whiteboardRegion || WHITEBOARD_REGION || "sg"}
                  agoraChannel={channelName}
                  rtmToken={rtmToken}
                  isAbsoluteFocusMode={absoluteFocusMode}
                  onToggleFocusMode={handleToggleFocusMode}
                  onRemoteFocusModeToggle={handleRemoteFocusModeToggle}
                  showWhiteboard={showWhiteboard}
                  onRemoteToggle={handleRemoteWhiteboardToggle}
                  onInteract={forceHideUi}
                />
              )}
            </div>

            {/* ── Background 2: Screen Share (local or remote) ──
             *  Always mounted so AgoraCall can portal content into it.
             *  Visible only when screen sharing is active and whiteboard is hidden. */}
            <div
              ref={screenBgRef}
              className={`absolute inset-0 bg-black transition-opacity duration-300 ${
                (isSharing || isRemoteSharing) && !showWhiteboard
                  ? 'opacity-100 pointer-events-auto z-0'
                  : 'opacity-0 pointer-events-none -z-10'
              }`}
            />

            {/* ── AgoraCall inside FloatingVideoWidget ──
             *  isFocusMode = whiteboard OR screen share active
             *  • false → fills entire content area (normal call view)
             *  • true  → draggable floating widget (camera feeds only) */}
            <FloatingVideoWidget focusMode={showWhiteboard || isSharing || isRemoteSharing} hidden={showWhiteboard}>
              <AgoraCall
                bookingId={bookingId}
                rtcProps={rtcProps}
                isCameraEnabled={isCameraEnabled}
                isMicEnabled={isMicEnabled}
                isSharing={isSharing}
                localScreenTrack={screenTrack}
                lobbyMediaStream={mediaStream}
                externalScreenRef={screenBgRef}
                onScreenShareActive={setIsRemoteSharing}
                onTokenWillExpire={handleTokenWillExpire}
              />
            </FloatingVideoWidget>
          </div>
        )}
      </div>

      {/* 3. Unified Floating Bottom Control Dock — all roles, all controls */}
      {inCall && (
        <ClassroomControlDock
          isUiHidden={isUiHidden}
          userRole={userRole}
          isTeacher={Boolean(isTeacher)}
          micStatus={micStatus}
          cameraStatus={cameraStatus}
          isMicEnabled={isMicEnabled}
          isCameraEnabled={isCameraEnabled}
          hasWhiteboardData={Boolean(whiteboardData)}
          whiteboardPending={whiteboardPending}
          showWhiteboard={showWhiteboard}
          isSharing={isSharing}
          onToggleMic={handleToggleMic}
          onToggleCamera={handleToggleCamera}
          onDeniedClick={handleDeniedClick}
          onToggleWhiteboard={handleToggleWhiteboard}
          onToggleScreenShare={toggleScreenShare}
          onEndOrLeave={isTeacher ? handleOpenEndConfirm : handleLeave}
        />
      )}

      <ConfirmDialog
        isOpen={showEndConfirm}
        title="إنهاء الحصة"
        message="هل أنت متأكد من إنهاء الحصة؟ سيتم إغلاق الغرفة وإيداع الأرباح في محفظتك."
        confirmText="إنهاء وتحصيل"
        variant="danger"
        isLoading={isEnding}
        onConfirm={handleCompleteClass}
        onCancel={() => setShowEndConfirm(false)}
      />
    </div>
  );
}
