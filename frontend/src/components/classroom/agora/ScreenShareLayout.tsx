"use client";

import React from 'react';
import type { IAgoraRTCRemoteUser, ILocalVideoTrack } from 'agora-rtc-sdk-ng';
import { User } from 'lucide-react';
import { RemotePlayer } from './RemotePlayer';
import { StatusOverlay } from './StatusOverlay';

interface ScreenShareLayoutProps {
    isSharing?: boolean;
    localScreenTrack?: ILocalVideoTrack | null;
    localScreenRef: React.RefObject<HTMLDivElement | null>;
    localVideoRef: React.RefObject<HTMLDivElement | null>;
    remoteScreenUser?: IAgoraRTCRemoteUser;
    visibleRemoteUsers: IAgoraRTCRemoteUser[];
    role: 'host' | 'audience';
    isMicEnabled: boolean;
    isCameraEnabled: boolean;
    networkQuality: number;
    remoteNetworkStats: Record<string, number>;
    forceDisabledVideos: Set<number | string>;
}

export const ScreenShareLayout: React.FC<ScreenShareLayoutProps> = React.memo(({
    isSharing,
    localScreenTrack,
    localScreenRef,
    localVideoRef,
    remoteScreenUser,
    visibleRemoteUsers,
    role,
    isMicEnabled,
    isCameraEnabled,
    networkQuality,
    remoteNetworkStats,
    forceDisabledVideos,
}) => {
    return (
        <div className="w-full h-full flex flex-col relative">
            {/* Primary Content (Screen) */}
            <div className="flex-1 bg-black relative">
                {isSharing && localScreenTrack ? (
                    <div ref={localScreenRef} className="w-full h-full [&>video]:object-contain" />
                ) : remoteScreenUser ? (
                    <RemotePlayer
                        user={remoteScreenUser}
                        isPrimary
                        isForceDisabled={forceDisabledVideos.has(remoteScreenUser.uid)}
                    />
                ) : null}
            </div>

            {/* Participant Thumbnails (floating bottom-right) */}
            <div className="absolute bottom-4 right-4 flex flex-row md:flex-col gap-3 z-10">
                {/* Local Camera Thumbnail (Only for Host) */}
                {role === 'host' && (
                    <div className="w-24 h-32 rounded-lg shadow-xl border border-slate-700 bg-slate-900 overflow-hidden relative transition-all hover:scale-105">
                        <div ref={localVideoRef} className="w-full h-full [&>video]:object-cover relative">
                            <StatusOverlay isMuted={!isMicEnabled} networkQuality={networkQuality} />
                            {!isCameraEnabled && (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
                                    <User className="w-8 h-8 opacity-10" />
                                </div>
                            )}
                        </div>
                        <div className="absolute bottom-1 right-1 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-white border border-white/5">أنت</div>
                    </div>
                )}

                {/* Remote Participant Thumbnails */}
                {visibleRemoteUsers.map(user => (
                    <div key={user.uid} className="w-24 h-32 rounded-lg shadow-xl border border-slate-700 bg-slate-900 overflow-hidden relative transition-all hover:scale-105">
                        <RemotePlayer
                            user={user}
                            networkQuality={remoteNetworkStats[user.uid] || 0}
                            isForceDisabled={forceDisabledVideos.has(user.uid)}
                        />
                        <div className="absolute bottom-1 right-1 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-white border border-white/5">مشارك</div>
                    </div>
                ))}
            </div>
        </div>
    );
});

ScreenShareLayout.displayName = 'ScreenShareLayout';
