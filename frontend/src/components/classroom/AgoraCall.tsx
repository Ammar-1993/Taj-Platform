"use client";

import React from 'react';
import { createPortal } from 'react-dom';
import { Loader2, User, WifiOff } from 'lucide-react';
import { NetworkBar } from './LobbyPreview';
import { AgoraCallProps, useAgoraSession } from './agora/useAgoraSession';
import { RemotePlayer } from './agora/RemotePlayer';
import { StatusOverlay } from './agora/StatusOverlay';
import { ScreenShareLayout } from './agora/ScreenShareLayout';

export type { AgoraCallProps } from './agora/useAgoraSession';

const AgoraCall = React.memo(({
    bookingId,
    rtcProps,
    isCameraEnabled,
    isMicEnabled,
    isSharing,
    localScreenTrack,
    lobbyMediaStream,
    externalScreenRef,
    onScreenShareActive,
    onTokenWillExpire,
}: AgoraCallProps) => {
    const {
        localVideoRef,
        localScreenRef,
        remoteUsers,
        isJoined,
        joinFailed,
        isReconnecting,
        networkQuality,
        remoteNetworkStats,
        forceDisabledVideos,
        handleRetryJoin,
    } = useAgoraSession({
        bookingId,
        rtcProps,
        isCameraEnabled,
        isMicEnabled,
        isSharing,
        localScreenTrack,
        lobbyMediaStream,
        externalScreenRef,
        onScreenShareActive,
        onTokenWillExpire,
    });

    if (!isJoined) {
        if (joinFailed) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-white space-y-4 px-6 text-center">
                    <WifiOff className="w-10 h-10 text-red-400" />
                    <p className="font-bold">تعذر الاتصال بالغرفة</p>
                    <p className="text-sm text-slate-400">يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى</p>
                    <button
                        type="button"
                        onClick={handleRetryJoin}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold text-sm transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    >
                        إعادة المحاولة
                    </button>
                </div>
            );
        }
        return (
            <div className="flex flex-col items-center justify-center h-full text-white space-y-4">
                <Loader2 className="w-10 h-10 animate-spin motion-reduce:animate-none text-blue-500" />
                <p className="animate-pulse motion-reduce:animate-none">جاري تهيئة الاتصال...</p>
            </div>
        );
    }

    // الكشف عن مشاركة الشاشة (الـ UID الضخم)
    const remoteScreenUser = remoteUsers.find(u => Number(u.uid) >= 1000000000);
    const isScreenSharingActive = isSharing || !!remoteScreenUser;
    // المستخدمون البعيدون الحقيقيون (بدون شاشة المعلم)
    const visibleRemoteUsers = remoteUsers.filter(u => Number(u.uid) < 1000000000);

    return (
        <div className="w-full h-full relative bg-slate-950 overflow-hidden">
            {/* ── 4.2: Reconnecting Overlay ── */}
            {isReconnecting && (
                <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-md">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin motion-reduce:animate-none mb-4" />
                    <p className="text-white font-bold text-lg">انقطع الاتصال بالإنترنت</p>
                    <p className="text-slate-300 text-sm mt-1">جاري محاولة إعادة الاتصال تلقائياً...</p>
                </div>
            )}

            {/* ── Phase 3.2: Network quality indicator (non-intrusive) ── */}
            {networkQuality >= 4 && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[60] backdrop-blur-md bg-slate-900/80 px-3 py-2 rounded-full border border-white/10 shadow-lg flex items-center gap-2">
                    <NetworkBar
                        quality={networkQuality >= 5 ? "weak" : "fair"}
                    />
                    {networkQuality >= 5 && (
                        <span className="text-[11px] text-red-300 font-semibold flex items-center gap-1">
                            <WifiOff className="w-3 h-3" />
                            قد يتأثر الصوت
                        </span>
                    )}
                </div>
            )}

            {/* Portal: render remote screen share into external container (Focus Mode) */}
            {externalScreenRef?.current && remoteScreenUser && (
                createPortal(
                    <RemotePlayer user={remoteScreenUser} isPrimary />,
                    externalScreenRef.current
                )
            )}

            {isScreenSharingActive && !externalScreenRef ? (
                <ScreenShareLayout
                    isSharing={isSharing}
                    localScreenTrack={localScreenTrack}
                    localScreenRef={localScreenRef}
                    localVideoRef={localVideoRef}
                    remoteScreenUser={remoteScreenUser}
                    visibleRemoteUsers={visibleRemoteUsers}
                    role={rtcProps.role}
                    isMicEnabled={isMicEnabled}
                    isCameraEnabled={isCameraEnabled}
                    networkQuality={networkQuality}
                    remoteNetworkStats={remoteNetworkStats}
                    forceDisabledVideos={forceDisabledVideos}
                />
            ) : (
                /* 🎯 Smart PiP Layout
                 * The local video div is ALWAYS mounted so the Agora track never
                 * needs to re-attach. CSS transition moves it from full-screen
                 * (solo) to a bottom-right PiP window (speaker mode).
                 */
                <div className="relative w-full h-full">
                    {/* ── Remote user: fills the main view when present ── */}
                    {visibleRemoteUsers.length > 0 && (
                        <>
                            <div className="absolute inset-0">
                                <RemotePlayer
                                    user={visibleRemoteUsers[0]}
                                    networkQuality={remoteNetworkStats[visibleRemoteUsers[0].uid] || 0}
                                    isForceDisabled={forceDisabledVideos.has(visibleRemoteUsers[0].uid)}
                                />
                            </div>
                            <div className="absolute bottom-4 left-4 z-10 bg-black/50 backdrop-blur-lg px-3 py-1.5 rounded-xl text-xs font-bold border border-white/10 flex items-center gap-1.5 shadow-xl text-white">
                                مشارك
                            </div>
                        </>
                    )}

                    {/* ── Audience waiting state (no local track, no remote yet) ── */}
                    {visibleRemoteUsers.length === 0 && rtcProps.role !== 'host' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-600">
                            <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-5">
                                <Loader2 className="w-10 h-10 animate-spin motion-reduce:animate-none opacity-20" />
                            </div>
                            <p className="text-sm md:text-base font-medium tracking-wide">بانتظار انضمام المعلم...</p>
                        </div>
                    )}

                    {/* ── Local camera: always mounted, CSS-only position change ── */}
                    {rtcProps.role === 'host' && (
                        <div className={`absolute overflow-hidden transition-all duration-500 ease-in-out ${
                            isScreenSharingActive
                                ? 'opacity-0 pointer-events-none scale-95' // 👁️ Hide PiP completely when sharing screen
                                : visibleRemoteUsers.length > 0
                                    // 📱 PiP mode
                                    ? 'bottom-4 right-4 w-36 h-48 md:w-44 md:h-60 rounded-2xl border-2 border-slate-700 shadow-2xl shadow-black/70 z-20 ring-1 ring-white/10 opacity-100 scale-100'
                                    // 🖥️ Solo mode
                                    : 'inset-0 z-0 opacity-100 scale-100'
                        }`}>
                            {/* Video track container — track is played into this ref */}
                            <div ref={localVideoRef} className="w-full h-full [&>video]:object-cover relative">
                                <StatusOverlay isMuted={!isMicEnabled} networkQuality={networkQuality} />
                            </div>

                            {/* Camera-off overlay */}
                            {!isCameraEnabled && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-500">
                                    <User className={`${visibleRemoteUsers.length > 0 ? 'w-10 h-10' : 'w-20 h-20'} opacity-10`} />
                                    {visibleRemoteUsers.length === 0 && (
                                        <span className="text-sm font-medium mt-2 tracking-wide">الكاميرا متوقفة</span>
                                    )}
                                </div>
                            )}

                            {/* “أنت” label: compact in PiP, full-size in solo */}
                            {visibleRemoteUsers.length > 0 ? (
                                <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-lg text-[10px] font-bold text-white flex items-center gap-1">
                                    أنت
                                </div>
                            ) : (
                                <div className="absolute bottom-4 right-4 bg-black/40 backdrop-blur-lg px-4 py-2 rounded-xl text-sm font-bold border border-white/10 flex items-center gap-2 shadow-xl text-white">
                                    أنت
                                </div>
                            )}

                            {/* Waiting pulse (solo mode only) */}
                            {visibleRemoteUsers.length === 0 && (
                                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full text-xs text-slate-300 border border-white/5">
                                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse motion-reduce:animate-none" />
                                    بانتظار انضمام الطرف الآخر...
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
});

AgoraCall.displayName = 'AgoraCall';

export default AgoraCall;
