"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import * as Sentry from '@sentry/nextjs';
import AgoraRTC, {
    AREAS,
    IAgoraRTCClient,
    IAgoraRTCRemoteUser,
    ILocalAudioTrack,
    ILocalVideoTrack,
} from 'agora-rtc-sdk-ng';
import { bookingService } from '@/services/api';

const isDev = process.env.NODE_ENV === 'development';

export type AgoraCallProps = {
    bookingId: number | string;
    rtcProps: {
        appId: string;
        channel: string;
        token: string | null;
        uid: number;
        role: 'host' | 'audience';
    };
    isCameraEnabled: boolean;
    isMicEnabled: boolean;
    isSharing?: boolean;
    localScreenTrack?: ILocalVideoTrack | null;
    /** Pass the stream already acquired in the lobby to avoid device-busy errors. */
    lobbyMediaStream?: MediaStream | null;
    /** When provided, screen content is rendered into this external div instead of
     *  AgoraCall's internal screen-share layout, enabling Focus Mode in page.tsx. */
    externalScreenRef?: React.RefObject<HTMLDivElement | null>;
    /** Fires true when a remote screen-share starts, false when it stops. */
    onScreenShareActive?: (active: boolean) => void;
    /**
     * 3.4: Called when the Agora SDK fires token-privilege-will-expire.
     * The main token is renewed internally; this callback lets the parent
     * (page.tsx) renew any additional client tokens (e.g. the screen-share
     * client) using the fresh tokens it already has.
     */
    onTokenWillExpire?: (freshToken: string, freshScreenToken: string | null) => void;
};

export function useAgoraSession({
    bookingId,
    rtcProps,
    isCameraEnabled,
    isMicEnabled,
    localScreenTrack,
    lobbyMediaStream,
    externalScreenRef,
    onScreenShareActive,
    onTokenWillExpire,
}: AgoraCallProps) {
    const clientRef = useRef<IAgoraRTCClient | null>(null);
    const [localVideoTrack, setLocalVideoTrack] = useState<ILocalVideoTrack | null>(null);
    const [localAudioTrack, setLocalAudioTrack] = useState<ILocalAudioTrack | null>(null);
    const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);
    const [isJoined, setIsJoined] = useState(false);
    const [networkQuality, setNetworkQuality] = useState(0);
    const [remoteNetworkStats, setRemoteNetworkStats] = useState<Record<string, number>>({});
    const [forceDisabledVideos, setForceDisabledVideos] = useState<Set<number | string>>(new Set());
    const [isReconnecting, setIsReconnecting] = useState(false);
    const [joinFailed, setJoinFailed] = useState(false);
    const [retryKey, setRetryKey] = useState(0);

    const localVideoRef = useRef<HTMLDivElement>(null);
    const localScreenRef = useRef<HTMLDivElement>(null);

    // Latest refs to avoid stale closures inside async SDK callbacks
    const propsRef = useRef(rtcProps);
    propsRef.current = rtcProps;

    const bookingIdRef = useRef(bookingId);
    bookingIdRef.current = bookingId;

    const lobbyStreamRef = useRef(lobbyMediaStream);
    lobbyStreamRef.current = lobbyMediaStream;

    const onTokenWillExpireRef = useRef(onTokenWillExpire);
    onTokenWillExpireRef.current = onTokenWillExpire;

    const isCameraEnabledRef = useRef(isCameraEnabled);
    isCameraEnabledRef.current = isCameraEnabled;

    const isMicEnabledRef = useRef(isMicEnabled);
    isMicEnabledRef.current = isMicEnabled;

    const localVideoTrackRef = useRef<ILocalVideoTrack | null>(null);
    localVideoTrackRef.current = localVideoTrack;

    const localAudioTrackRef = useRef<ILocalAudioTrack | null>(null);
    localAudioTrackRef.current = localAudioTrack;

    // ── Phase 1.2: Quality smoothing history ──────────────────────────
    // Stores the last 5 uplink quality readings (~5 seconds of history).
    const qualityHistoryRef = useRef<number[]>([]);
    const networkQualityRef = useRef(0);

    // Tracks whether WE auto-disabled the camera for bandwidth (vs. user choice)
    const autoDisabledCameraRef = useRef(false);

    const handleRetryJoin = useCallback(() => {
        setJoinFailed(false);
        setRetryKey((k) => k + 1);
    }, []);

    // ── 3.1: createAndPublishAudioTrack / createAndPublishVideoTrack ─────────
    const createAndPublishAudioTrack = useCallback(async () => {
        const client = clientRef.current;
        if (!client || !isJoined || client.connectionState !== "CONNECTED") return null;

        let aTrack: ILocalAudioTrack | null = null;
        try {
            aTrack = await AgoraRTC.createMicrophoneAudioTrack({
                encoderConfig: "music_standard",
                AEC: true,
                ANS: true,
                AGC: true,
            });
            await client.publish([aTrack]);
            setLocalAudioTrack(aTrack);
            return aTrack;
        } catch (err) {
            console.error("[AgoraCall] Failed to create/publish audio track:", err);
            Sentry.captureException(err, { extra: { context: "[AgoraCall] Failed to create/publish audio track" } });
            if (aTrack) aTrack.close();
            return null;
        }
    }, [isJoined]);

    const createAndPublishVideoTrack = useCallback(async () => {
        const client = clientRef.current;
        if (!client || !isJoined || client.connectionState !== "CONNECTED") return null;

        let vTrack: ILocalVideoTrack | null = null;
        try {
            vTrack = await AgoraRTC.createCameraVideoTrack({
                encoderConfig: "360p_1",
                optimizationMode: "motion",
            });

            await client.publish([vTrack]);
            setLocalVideoTrack(vTrack);
            return vTrack;
        } catch (err) {
            console.error("[AgoraCall] Failed to create/publish video track:", err);
            Sentry.captureException(err, { extra: { context: "[AgoraCall] Failed to create/publish video track" } });
            if (vTrack) vTrack.close();
            return null;
        }
    }, [isJoined]);

    // ── Main WebRTC Client Lifecycle (React 19 StrictMode Safe) ──────────────
    useEffect(() => {
        let isMounted = true;
        let vTrack: ILocalVideoTrack | null = null;
        let aTrack: ILocalAudioTrack | null = null;
        let qualityInterval: ReturnType<typeof setInterval> | undefined;

        // ── Phase 1.3: Geofencing + VP9 client creation inside effect ────────
        // EUROPE covers the nearest cluster for Arab-region users (Saudi Arabia,
        // UAE, Egypt). ASIA covers the Gulf subregion as secondary fallback.
        AgoraRTC.setArea({ areaCode: [AREAS.EUROPE, AREAS.ASIA] });
        const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp9" });
        clientRef.current = client;

        const init = async () => {
            if (isMounted) setJoinFailed(false);
            try {
                // ── 3.4: Token renewal ────────────────────────────────────────
                client.on("token-privilege-will-expire", async () => {
                    if (isDev) console.log("[Agora] Token is about to expire, refreshing...");
                    try {
                        const res = await bookingService.refreshClassroomToken(Number(bookingIdRef.current));
                        const freshToken = res.data?.token ?? null;
                        const freshScreenToken = res.data?.screen_token ?? null;

                        if (freshToken) {
                            await client.renewToken(freshToken);
                            if (isDev) console.log("[Agora] Main token renewed successfully.");
                        }
                        onTokenWillExpireRef.current?.(freshToken ?? '', freshScreenToken);
                    } catch (err) {
                        console.error("[Agora] Failed to refresh token:", err);
                        Sentry.captureException(err, { extra: { context: "[Agora] Failed to refresh token" } });
                    }
                });

                client.on("user-published", async (user, mediaType) => {
                    await client.subscribe(user, mediaType);
                    if (isMounted) {
                        setRemoteUsers(prev => {
                            const filtered = prev.filter(u => u.uid !== user.uid);
                            return [...filtered, user];
                        });
                    }
                });

                client.on("user-unpublished", (user) => {
                    if (isMounted) {
                        setRemoteUsers(prev => {
                            const existing = prev.find(u => u.uid === user.uid);
                            if (!existing) return prev;

                            if (user.hasVideo || user.hasAudio) {
                                return [...prev.filter(u => u.uid !== user.uid), user];
                            }

                            return prev.filter(u => u.uid !== user.uid);
                        });
                    }
                });

                client.on("user-left", (user) => {
                    if (isMounted) {
                        setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
                        setForceDisabledVideos(prev => {
                            const next = new Set(prev);
                            next.delete(user.uid);
                            return next;
                        });
                    }
                });

                client.on("network-quality", (stats) => {
                    if (isMounted) {
                        // ── 3.3: Use UPLINK quality for the local publisher tile ──
                        const up = stats.uplinkNetworkQuality;
                        const down = stats.downlinkNetworkQuality;

                        // ── Phase 1.2: Smoothing with a 5-reading moving average ──
                        const history = qualityHistoryRef.current;
                        qualityHistoryRef.current = [...history.slice(-4), up];
                        const smoothedQuality = Math.round(
                            qualityHistoryRef.current.reduce((a, b) => a + b, 0) /
                            qualityHistoryRef.current.length
                        );
                        networkQualityRef.current = smoothedQuality;
                        setNetworkQuality(smoothedQuality);

                        // 🚫 Strict Bandwidth Profiles (Task 4): If quality is 5 (Very Bad) or 6 (Down)
                        // automatically stop receiving video to preserve audio.
                        setForceDisabledVideos(prev => {
                            const next = new Set(prev);
                            let changed = false;

                            client.remoteUsers.forEach(user => {
                                if (user.hasVideo) {
                                    if (down >= 5) {
                                        if (!next.has(user.uid)) {
                                            next.add(user.uid);
                                            changed = true;
                                        }
                                    } else {
                                        if (next.has(user.uid)) {
                                            next.delete(user.uid);
                                            changed = true;
                                        }

                                        // ── Phase 1.2: Activate Low Stream earlier (down >= 2) ──
                                        if (down >= 2) {
                                            client.setRemoteVideoStreamType(user.uid, 1); // 1: Low stream
                                        } else {
                                            client.setRemoteVideoStreamType(user.uid, 0); // 0: High stream
                                        }
                                    }
                                }
                            });

                            return changed ? next : prev;
                        });
                    }
                });

                // ── 4.2: Handle network disconnects ──────────────────────────
                client.on("connection-state-change", (curState, revState, reason) => {
                    if (isDev) console.log(`[Agora] Connection state changed: ${revState} -> ${curState} (${reason})`);
                    if (isMounted) {
                        if (curState === "RECONNECTING" || curState === "DISCONNECTED") {
                            setIsReconnecting(true);
                        } else if (curState === "CONNECTED") {
                            setIsReconnecting(false);
                        }
                    }
                });

                // Poll remote network qualities every 2s
                qualityInterval = setInterval(() => {
                    if (isMounted && client.connectionState === "CONNECTED") {
                        const stats = client.getRemoteNetworkQuality();
                        const newStats: Record<string, number> = {};
                        Object.keys(stats).forEach(uid => {
                            newStats[uid] = stats[uid].downlinkNetworkQuality;
                        });
                        setRemoteNetworkStats(newStats);
                    }
                }, 2000);

                const { appId, channel, token, uid } = propsRef.current;

                const MAX_JOIN_ATTEMPTS = 3;
                const attemptJoin = async (attempt = 1): Promise<void> => {
                    try {
                        await client.join(appId, channel, token, uid);
                    } catch (joinErr) {
                        const je = joinErr as { message?: string; code?: string };
                        const isAbort =
                            je?.message?.includes("OPERATION_ABORTED") || je?.code === "OPERATION_ABORTED" ||
                            je?.message?.includes("WS_ABORT") || je?.code === "WS_ABORT" ||
                            je?.message?.includes("Client already left");

                        if (isAbort || !isMounted) throw joinErr;

                        if (attempt < MAX_JOIN_ATTEMPTS) {
                            console.warn(`[AgoraCall] Join attempt ${attempt} failed, retrying in ${attempt}s...`, joinErr);
                            await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
                            if (!isMounted) throw joinErr;
                            return attemptJoin(attempt + 1);
                        }

                        throw joinErr;
                    }
                };

                await attemptJoin();
                if (!isMounted) return;

                // ✅ Dual-stream & Performance: Drastically reduce bandwidth and handle poor connections.
                try {
                    await client.enableDualStream();
                    client.setLowStreamParameter({
                        width: 320,
                        height: 240,
                        framerate: 15,
                        bitrate: 150, // Highly optimized for weak student connections
                    });
                } catch (dualStreamErr) {
                    console.warn('[AgoraCall] Performance optimizations skipped:', dualStreamErr);
                }

                // ✅ Subscribe to users already present in the room
                for (const remoteUser of client.remoteUsers) {
                    if (remoteUser.hasVideo) {
                        await client.subscribe(remoteUser, 'video');
                        if (networkQualityRef.current >= 3) {
                            client.setRemoteVideoStreamType(remoteUser.uid, 1);
                        }
                    }
                    if (remoteUser.hasAudio) await client.subscribe(remoteUser, 'audio');
                    if (isMounted) {
                        setRemoteUsers(prev => [...prev.filter(u => u.uid !== remoteUser.uid), remoteUser]);
                    }
                }

                try {
                    if (propsRef.current.role === 'host') {
                        const lobbyStream = lobbyStreamRef.current;

                        if (lobbyStream) {
                            // 🚀 Hardware Track Reusability (Task 4): Use tracks from lobby directly
                            const videoTrackObj = lobbyStream.getVideoTracks()[0];
                            const audioTrackObj = lobbyStream.getAudioTracks()[0];

                            if (videoTrackObj) {
                                vTrack = await AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: videoTrackObj });
                            }
                            if (audioTrackObj) {
                                aTrack = await AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: audioTrackObj });
                            }
                        }

                        // Fallback if lobby stream was missing or partial
                        if (isMicEnabledRef.current && !aTrack) {
                            aTrack = await AgoraRTC.createMicrophoneAudioTrack({
                                encoderConfig: "music_standard",
                                AEC: true,
                                ANS: true,
                                AGC: true,
                            });
                        }
                        if (isCameraEnabledRef.current && !vTrack) {
                            vTrack = await AgoraRTC.createCameraVideoTrack({
                                encoderConfig: "360p_1",
                                optimizationMode: "motion",
                            });
                        }

                        if (isMounted) {
                            setLocalAudioTrack(aTrack);
                            setLocalVideoTrack(vTrack);

                            const tracksToPublish = [];
                            if (aTrack) tracksToPublish.push(aTrack);
                            if (vTrack) tracksToPublish.push(vTrack);

                            if (tracksToPublish.length > 0) {
                                await client.publish(tracksToPublish);
                            }
                            setIsJoined(true);
                        } else {
                            if (aTrack) aTrack.close();
                            if (vTrack) vTrack.close();
                        }
                    } else {
                        if (isMounted) setIsJoined(true);
                    }
                } catch (e) {
                    console.error("Error creating tracks:", e);
                    Sentry.captureException(e, { extra: { context: "Error creating tracks" } });
                    if (isMounted) setIsJoined(true);
                }
            } catch (err) {
                const e = err as { message?: string; code?: string };
                if (
                    e?.message?.includes("OPERATION_ABORTED") || e?.code === "OPERATION_ABORTED" ||
                    e?.message?.includes("WS_ABORT") || e?.code === "WS_ABORT" ||
                    e?.message?.includes("Client already left")
                ) {
                    console.warn("[AgoraCall] Join aborted — component unmounted or client left during connection.");
                } else {
                    console.error("Agora Init Error:", err);
                    Sentry.captureException(err, { extra: { context: "Agora Init Error" } });
                    if (isMounted) setJoinFailed(true);
                }
            }
        };

        void init();

        return () => {
            isMounted = false;
            if (qualityInterval) clearInterval(qualityInterval);
            if (vTrack) vTrack.close();
            if (aTrack) aTrack.close();
            if (localVideoTrackRef.current && localVideoTrackRef.current !== vTrack) {
                localVideoTrackRef.current.close();
            }
            if (localAudioTrackRef.current && localAudioTrackRef.current !== aTrack) {
                localAudioTrackRef.current.close();
            }
            void client.leave().catch(() => {});
            client.removeAllListeners();
            if (clientRef.current === client) {
                clientRef.current = null;
            }
        };
    }, [retryKey]);

    // ── 3.1: Camera toggle — hardware release ────────────────────────────────
    useEffect(() => {
        if (!isJoined) return;

        const toggleCamera = async () => {
            const client = clientRef.current;
            if (!client) return;

            if (isCameraEnabled) {
                if (!localVideoTrack) {
                    await createAndPublishVideoTrack();
                }
            } else {
                if (localVideoTrack) {
                    try {
                        await client.unpublish(localVideoTrack);
                        localVideoTrack.close();
                    } catch (e) {
                        console.error("Failed to close camera track", e);
                        Sentry.captureException(e, { extra: { context: "Failed to close camera track" } });
                    }
                    setLocalVideoTrack(null);
                }
            }
        };
        void toggleCamera();
    }, [isCameraEnabled, isJoined]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── 3.2: Mic toggle — hardware release ───────────────────────────────────
    useEffect(() => {
        if (!isJoined) return;

        const toggleMic = async () => {
            const client = clientRef.current;
            if (!client) return;

            if (isMicEnabled) {
                if (!localAudioTrack) {
                    await createAndPublishAudioTrack();
                }
            } else {
                if (localAudioTrack) {
                    try {
                        if (client.connectionState !== "CONNECTED") {
                            console.warn("[AgoraCall] toggleMic: skipping unpublish — client not yet CONNECTED (state:", client.connectionState, ")");
                            return;
                        }
                        await client.unpublish(localAudioTrack);
                        localAudioTrack.close();
                    } catch (e) {
                        const err = e as { message?: string; code?: string };
                        if (err?.message?.includes("haven't joined") || err?.code === "NOT_IN_CHANNEL") {
                            console.warn("[AgoraCall] toggleMic: unpublish skipped (client not fully joined yet)");
                            return;
                        }
                        console.error("Failed to close audio track", e);
                        Sentry.captureException(e, { extra: { context: "Failed to close audio track" } });
                    }
                    setLocalAudioTrack(null);
                }
            }
        };
        void toggleMic();
    }, [isMicEnabled, isJoined]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Phase 2.1: Adaptive Encoder Configuration ────────────────────────────
    useEffect(() => {
        if (!localVideoTrack || !isJoined || !isCameraEnabled || autoDisabledCameraRef.current) return;

        const getEncoderConfig = (q: number) => {
            if (q <= 2) return "720p_2";   // Excellent / Good  → ~1 Mbps
            if (q === 3) return "360p_7";  // Poor              → ~500 Kbps
            if (q === 4) return "240p_4";  // Bad               → ~200 Kbps
            return "120p_1";               // Very Bad / Down   → ~80 Kbps
        };

        const config = getEncoderConfig(networkQuality);
        localVideoTrack.setEncoderConfiguration(config).catch((err) => {
            console.warn("[AgoraCall] Adaptive encoder update failed:", err);

            if (err?.code !== 'TRACK_IS_DISABLED' && !err?.message?.includes('TRACK_IS_DISABLED')) {
                Sentry.captureException(err, { level: 'warning', extra: { context: "[AgoraCall] Adaptive encoder update failed" } });
            }
        });
    }, [networkQuality, localVideoTrack, isJoined, isCameraEnabled]);

    // ── Phase 2.2: Audio-First Strategy ──────────────────────────────────────
    useEffect(() => {
        if (!localVideoTrack || !isJoined) return;

        if (networkQuality >= 5 && isCameraEnabled && !autoDisabledCameraRef.current) {
            autoDisabledCameraRef.current = true;
            localVideoTrack.setEnabled(false);
            if (isDev) console.info("[AgoraCall] Audio-First: camera muted automatically (quality=", networkQuality, ")");
        } else if (networkQuality <= 2 && autoDisabledCameraRef.current) {
            autoDisabledCameraRef.current = false;
            localVideoTrack.setEnabled(true);
            if (isDev) console.info("[AgoraCall] Audio-First: camera restored (quality=", networkQuality, ")");
        }
    }, [networkQuality, localVideoTrack, isJoined, isCameraEnabled]);

    // ── Local video & screen track playback ──────────────────────────────────
    useEffect(() => {
        if (localVideoTrack && localVideoRef.current) {
            localVideoTrack.play(localVideoRef.current, { fit: 'cover' });
        }
    }, [localVideoTrack]);

    useEffect(() => {
        if (!localScreenTrack) return;
        const target = externalScreenRef?.current ?? localScreenRef.current;
        if (target) localScreenTrack.play(target, { fit: 'contain' });
    }, [localScreenTrack, externalScreenRef]);

    // Notify parent when a remote screen-share starts or stops
    useEffect(() => {
        const hasRemoteScreen = remoteUsers.some(u => Number(u.uid) >= 1000000000);
        onScreenShareActive?.(hasRemoteScreen);
    }, [remoteUsers, onScreenShareActive]);

    return {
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
    };
}
