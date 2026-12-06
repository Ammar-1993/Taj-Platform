"use client";

import React, { useEffect, useRef } from 'react';
import type { IAgoraRTCRemoteUser } from 'agora-rtc-sdk-ng';
import { User } from 'lucide-react';
import { StatusOverlay } from './StatusOverlay';

interface RemotePlayerProps {
    user: IAgoraRTCRemoteUser;
    isPrimary?: boolean;
    networkQuality?: number;
    isForceDisabled?: boolean;
}

export const RemotePlayer: React.FC<RemotePlayerProps> = React.memo(({
    user,
    isPrimary,
    networkQuality = 0,
    isForceDisabled = false,
}) => {
    const videoRef = useRef<HTMLDivElement>(null);

    // ── 3.2: RemotePlayer play guard ──────────────────────────────────────────
    // `audioTrack.play()` called on an already-playing track opens a second
    // Web Audio output node, doubling the volume and causing an echo.
    // Guard both video and audio so re-renders never call play() redundantly.
    useEffect(() => {
        if (user.videoTrack && videoRef.current && !isForceDisabled) {
            if (!user.videoTrack.isPlaying) {
                const fitMode = isPrimary ? 'contain' : 'cover';
                user.videoTrack.play(videoRef.current, { fit: fitMode });
            }
        } else if (isForceDisabled && user.videoTrack?.isPlaying) {
            user.videoTrack.stop();
        }
        // Only call play() if the audio track exists but is not yet playing.
        if (user.audioTrack && !user.audioTrack.isPlaying) {
            user.audioTrack.play();
        }
    }, [user.videoTrack, user.audioTrack, isPrimary, isForceDisabled]);

    return (
        <div ref={videoRef} className="w-full h-full relative transition-opacity duration-500">
            {!isPrimary && <StatusOverlay isMuted={!user.hasAudio} networkQuality={networkQuality} />}
            {(!user.hasVideo || isForceDisabled) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-500 p-4 text-center">
                    <User className="w-16 h-16 opacity-10 mb-4" />
                    {isForceDisabled && (
                        <div className="animate-pulse">
                            <p className="text-xs font-bold text-amber-500">اتصال ضعيف جداً</p>
                            <p className="text-[10px] text-slate-400 mt-1 max-w-[150px] mx-auto">تم إيقاف استقبال الفيديو مؤقتاً للحفاظ على استقرار الصوت</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
});

RemotePlayer.displayName = 'RemotePlayer';
