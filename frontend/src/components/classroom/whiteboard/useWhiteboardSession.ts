"use client";

import "@/lib/react19-legacy-compat";
import { useEffect, useRef, useState, useCallback } from 'react';
import { WhiteWebSdk, Room, DeviceType, ViewMode, ApplianceNames, RoomPhase } from "white-web-sdk";
import { bookingService } from '@/services/api';
import { useAgoraRTM, RTMMessage } from '@/hooks/useAgoraRTM';
import * as Sentry from "@sentry/nextjs";
import { WhiteboardProps, WhiteboardRegion, WhiteboardRoomState } from './types';
import {
    JOIN_ROOM_TIMEOUT_MS,
    hexToRgb,
    detectDeviceType,
    lockLandscapeOrientation,
    unlockScreenOrientation,
} from './utils';

function buildJoinRoomParams(uuid: string, roomToken: string, uid: string, isTeacher: boolean) {
    return {
        uuid,
        roomToken,
        uid,
        isWritable: isTeacher,
        useMultiViews: false,
        // Fix 1: Disable floatBar so pointerup events aren't intercepted between strokes
        floatBar: false,
        // Fix 2: Disable Magix event dispatch throttling (60/s cap adds 16-50ms lag)
        disableMagixEventDispatchLimit: true,
        // Fix 3: Disable pencil writing frequency limit for instant stroke rendering
        disablePencilWrittingLimitFrequency: true,
        // Fix 4: Keep tuned pencil mode setting
        disableNewPencil: true,
        // Fix 5: Disable image-erase scanning on every pointer event
        disableEraseImage: true,
    };
}

function applyToolStateToRoom(room: Room, tool: string, color: string, width: number) {
    switch (tool) {
        case 'selector':
            room.setMemberState({ currentApplianceName: ApplianceNames.selector });
            break;
        case 'pencil':
            room.setMemberState({
                currentApplianceName: ApplianceNames.pencil,
                strokeColor: hexToRgb(color),
                strokeWidth: width,
            });
            break;
        case 'rectangle':
            room.setMemberState({
                currentApplianceName: ApplianceNames.rectangle,
                strokeColor: hexToRgb(color),
                strokeWidth: width,
            });
            break;
        case 'ellipse':
            room.setMemberState({
                currentApplianceName: ApplianceNames.ellipse,
                strokeColor: hexToRgb(color),
                strokeWidth: width,
            });
            break;
        case 'eraser':
            room.setMemberState({ currentApplianceName: ApplianceNames.eraser });
            break;
        case 'text':
            room.setMemberState({
                currentApplianceName: ApplianceNames.text,
                strokeColor: hexToRgb(color),
            });
            break;
    }
}

export function useWhiteboardSession({
    appIdentifier,
    roomUuid,
    roomToken,
    uid,
    isTeacher,
    bookingId,
    region = 'sg',
    agoraChannel,
    rtmToken,
    isAbsoluteFocusMode,
    onToggleFocusMode,
    onRemoteFocusModeToggle,
    showWhiteboard,
    onRemoteToggle,
}: WhiteboardProps) {
    const whiteboardRef = useRef<HTMLDivElement>(null);
    const roomRef = useRef<Room | null>(null);
    const sdkRef = useRef<WhiteWebSdk | null>(null);

    const initProps = useRef({
        appIdentifier,
        roomUuid,
        roomToken,
        uid,
        isTeacher,
        region,
        bookingId,
        showWhiteboard,
        isAbsoluteFocusMode,
        onRemoteToggle,
        onRemoteFocusModeToggle,
    });
    initProps.current = {
        appIdentifier,
        roomUuid,
        roomToken,
        uid,
        isTeacher,
        region,
        bookingId,
        showWhiteboard,
        isAbsoluteFocusMode,
        onRemoteToggle,
        onRemoteFocusModeToggle,
    };

    // ── UI State ──────────────────────────────────────────────────────────────
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [retryTrigger, setRetryTrigger] = useState(0);
    const [activeTool, setActiveTool] = useState('pencil');
    const [strokeColor, setStrokeColor] = useState('#000000');
    const [strokeWidth, setStrokeWidth] = useState(4);
    const [pageState, setPageState] = useState({ current: 0, total: 1 });
    const [toolbarVisible, setToolbarVisible] = useState(true);
    const [pageFlash, setPageFlash] = useState(false);
    const [undoSteps, setUndoSteps] = useState(0);
    const [redoSteps, setRedoSteps] = useState(0);

    // Preserve active teacher tool/color/width across token-refresh reconnects
    const toolStateRef = useRef({ activeTool: 'pencil', strokeColor: '#000000', strokeWidth: 4 });
    toolStateRef.current = { activeTool, strokeColor, strokeWidth };

    // ── Connection phase state & timer refs ───────────────────────────────────
    const [phase, setPhase] = useState<RoomPhase>(RoomPhase.Connecting);
    const [isReconnecting, setIsReconnecting] = useState(false);
    const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pageFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const initialRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isRefreshingTokenRef = useRef(false);
    const reconnectFnRef = useRef<() => Promise<void>>(async () => {});

    const [deviceTypeState, setDeviceTypeState] = useState<DeviceType>(DeviceType.Desktop);

    // ── RTM Cursor State ─────────────────────────────────────────────────────
    const [remoteCursors, setRemoteCursors] = useState<Record<string, { x: number; y: number }>>({});
    const lastCursorRef = useRef<number>(0);

    const handleRetryJoin = useCallback(() => {
        setError(null);
        setLoading(true);
        setRetryTrigger(prev => prev + 1);
    }, []);

    const handleMessageReceived = useCallback((senderUid: string, msg: RTMMessage) => {
        if (msg.type === "cursor") {
            setRemoteCursors(prev => ({
                ...prev,
                [senderUid]: { x: msg.x, y: msg.y }
            }));
        } else if (msg.type === "whiteboard_toggle" && !isTeacher) {
            if (onRemoteToggle) {
                onRemoteToggle(msg.show);
            }
            if (roomRef.current && msg.show) {
                try {
                    roomRef.current.refreshViewSize();
                    roomRef.current.setViewMode(ViewMode.Follower);
                    roomRef.current.disableDeviceInputs = true;
                } catch (e) {
                    console.error("[Whiteboard] Error setting follower mode on RTM toggle:", e);
                }
            }
        } else if (msg.type === "focus_mode_toggle" && !isTeacher) {
            if (onRemoteFocusModeToggle) {
                onRemoteFocusModeToggle(msg.focus);
            }
            if (msg.focus && onRemoteToggle) {
                onRemoteToggle(true);
            }
            if (msg.focus) {
                void lockLandscapeOrientation();
                if (roomRef.current) {
                    try {
                        roomRef.current.refreshViewSize();
                        roomRef.current.setViewMode(ViewMode.Follower);
                        roomRef.current.disableDeviceInputs = true;
                    } catch (e) {
                        console.error("[Whiteboard] Error setting follower mode on focus mode toggle:", e);
                    }
                }
            } else {
                void unlockScreenOrientation();
            }
        }
    }, [isTeacher, onRemoteToggle, onRemoteFocusModeToggle]);

    const handleMemberLeft = useCallback((senderUid: string) => {
        setRemoteCursors(prev => {
            const next = { ...prev };
            delete next[senderUid];
            return next;
        });
    }, []);

    const agoraAppId = (process.env.NEXT_PUBLIC_AGORA_APP_ID || "").trim();

    const { sendCursorPosition, sendCustomMessage } = useAgoraRTM({
        appId: agoraAppId,
        channel: agoraChannel || "",
        uid,
        token: rtmToken || null,
        onMessageReceived: handleMessageReceived,
        onMemberLeft: handleMemberLeft,
        enabled: !!agoraChannel && !!rtmToken,
    });

    // ── Shared room attachment helper (used by BOTH initial join & reconnect) ──
    const attachRoomInstance = useCallback((roomInstance: Room, rIsTeacher: boolean) => {
        if (!whiteboardRef.current) return;

        roomRef.current = roomInstance;
        roomInstance.bindHtmlElement(whiteboardRef.current);
        roomInstance.disableDeviceInputs = !rIsTeacher;

        if (rIsTeacher) {
            const { activeTool: t, strokeColor: c, strokeWidth: w } = toolStateRef.current;
            applyToolStateToRoom(roomInstance, t, c, w);

            // Fix: Enable serialization ONLY for teachers. Doing this for students crashes the SDK!
            roomInstance.disableSerialization = false;
            roomInstance.callbacks.on('onCanUndoStepsUpdate', (steps: number) => setUndoSteps(steps));
            roomInstance.callbacks.on('onCanRedoStepsUpdate', (steps: number) => setRedoSteps(steps));

            const {
                showWhiteboard: currentShowWhiteboard,
                isAbsoluteFocusMode: currentIsAbsoluteFocusMode,
            } = initProps.current;

            if (currentShowWhiteboard !== undefined || currentIsAbsoluteFocusMode !== undefined) {
                try {
                    roomInstance.setGlobalState({
                        isWhiteboardOpen: (currentIsAbsoluteFocusMode ? true : currentShowWhiteboard) ?? false,
                        isAbsoluteFocusMode: currentIsAbsoluteFocusMode ?? false,
                    });
                } catch (e) {
                    console.error("[Whiteboard] Error syncing globalState:", e);
                }
            }
        } else {
            roomInstance.setViewMode(ViewMode.Follower);
            const currentGlobalState = roomInstance.state.globalState as Record<string, unknown> | undefined;
            if (currentGlobalState) {
                const {
                    onRemoteToggle: cbOnRemoteToggle,
                    onRemoteFocusModeToggle: cbOnRemoteFocusModeToggle,
                    showWhiteboard: cbShowWhiteboard,
                    isAbsoluteFocusMode: cbIsAbsoluteFocusMode,
                } = initProps.current;

                if (typeof currentGlobalState.isWhiteboardOpen === 'boolean') {
                    if (cbOnRemoteToggle && currentGlobalState.isWhiteboardOpen !== cbShowWhiteboard) {
                        cbOnRemoteToggle(currentGlobalState.isWhiteboardOpen);
                    }
                }
                if (typeof currentGlobalState.isAbsoluteFocusMode === 'boolean') {
                    if (cbOnRemoteFocusModeToggle && currentGlobalState.isAbsoluteFocusMode !== cbIsAbsoluteFocusMode) {
                        cbOnRemoteFocusModeToggle(currentGlobalState.isAbsoluteFocusMode);
                    }
                    if (currentGlobalState.isAbsoluteFocusMode && cbOnRemoteToggle) {
                        cbOnRemoteToggle(true);
                    }
                }
            }
        }

        // Room state listener (page sync & global whiteboard open/focus sync)
        roomInstance.callbacks.on('onRoomStateChanged', (state: WhiteboardRoomState) => {
            if (!rIsTeacher && state.globalState) {
                const globalState = state.globalState as Record<string, unknown>;
                const {
                    onRemoteToggle: cbOnRemoteToggle,
                    onRemoteFocusModeToggle: cbOnRemoteFocusModeToggle,
                } = initProps.current;

                if (typeof globalState.isWhiteboardOpen === 'boolean') {
                    const isOpen = globalState.isWhiteboardOpen;
                    if (cbOnRemoteToggle) {
                        cbOnRemoteToggle(isOpen);
                    }
                    if (isOpen && roomRef.current) {
                        try {
                            roomRef.current.refreshViewSize();
                            roomRef.current.setViewMode(ViewMode.Follower);
                            roomRef.current.disableDeviceInputs = true;
                        } catch (e) {
                            console.error("[Whiteboard] Error updating follower mode on roomStateChanged:", e);
                        }
                    }
                }

                if (typeof globalState.isAbsoluteFocusMode === 'boolean') {
                    const isFocus = globalState.isAbsoluteFocusMode;
                    if (cbOnRemoteFocusModeToggle) {
                        cbOnRemoteFocusModeToggle(isFocus);
                    }
                    if (isFocus) {
                        if (cbOnRemoteToggle) cbOnRemoteToggle(true);
                        void lockLandscapeOrientation();
                        if (roomRef.current) {
                            try {
                                roomRef.current.refreshViewSize();
                                roomRef.current.setViewMode(ViewMode.Follower);
                                roomRef.current.disableDeviceInputs = true;
                            } catch {}
                        }
                    } else {
                        void unlockScreenOrientation();
                    }
                }
            }

            if (state.sceneState) {
                setPageState(prev => {
                    const next = {
                        current: state.sceneState!.index,
                        total: state.sceneState!.scenes.length,
                    };
                    if (!rIsTeacher && prev.current !== next.current) {
                        setPageFlash(true);
                        if (pageFlashTimerRef.current) clearTimeout(pageFlashTimerRef.current);
                        pageFlashTimerRef.current = setTimeout(() => setPageFlash(false), 800);
                    }
                    return next;
                });
            }
        });

        // Phase listener — debounced reconnect on EVERY disconnect (including after reconnects)
        roomInstance.callbacks.on('onPhaseChanged', (newPhase: RoomPhase) => {
            setPhase(newPhase);

            if (
                newPhase === RoomPhase.Disconnected ||
                newPhase === RoomPhase.Reconnecting
            ) {
                Sentry.addBreadcrumb({
                    category: "whiteboard",
                    message: "whiteboard_disconnected",
                    level: "warning",
                    data: {
                        phase: newPhase,
                        booking_id: initProps.current.bookingId,
                        room_uuid: initProps.current.roomUuid,
                    },
                });
                if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
                reconnectTimerRef.current = setTimeout(() => {
                    const currentPhase = roomRef.current?.phase;
                    if (
                        currentPhase === RoomPhase.Disconnected ||
                        currentPhase === RoomPhase.Reconnecting
                    ) {
                        void reconnectFnRef.current();
                    }
                }, 800);
            } else if (newPhase === RoomPhase.Connected) {
                Sentry.addBreadcrumb({
                    category: "whiteboard",
                    message: "whiteboard_reconnected",
                    level: "info",
                    data: {
                        booking_id: initProps.current.bookingId,
                        room_uuid: initProps.current.roomUuid,
                    },
                });
                if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
                setIsReconnecting(false);
            }
        });

        const sceneState = roomInstance.state.sceneState;
        setPageState({ current: sceneState.index, total: sceneState.scenes.length });
        setPhase(roomInstance.phase);
    }, []);

    // ── Token refresh + reconnect helper ─────────────────────────────────────
    const reconnectWithFreshToken = useCallback(async () => {
        if (isRefreshingTokenRef.current) return;
        isRefreshingTokenRef.current = true;
        setIsReconnecting(true);

        try {
            const { bookingId: bId, roomUuid: rUuid, isTeacher: rIsTeacher, uid: rUid } = initProps.current;

            const res = await bookingService.refreshWhiteboardToken(Number(bId));
            const freshToken = res.room_token;
            initProps.current.roomToken = freshToken;

            Sentry.addBreadcrumb({
                category: "whiteboard",
                message: "whiteboard_token_refreshed",
                level: "info",
                data: {
                    booking_id: initProps.current.bookingId,
                    room_uuid: initProps.current.roomUuid,
                    is_teacher: initProps.current.isTeacher,
                },
            });

            if (roomRef.current) {
                try {
                    roomRef.current.bindHtmlElement(null);
                    await roomRef.current.disconnect();
                } catch { /* already disconnected */ }
                roomRef.current = null;
            }

            if (sdkRef.current && whiteboardRef.current) {
                const cleanRoomUuid = String(rUuid).split('#')[0].trim();
                const cleanFreshToken = String(freshToken).split('#')[0].trim();

                let rejoinTimeoutId: ReturnType<typeof setTimeout>;
                const rejoinTimeoutPromise = new Promise<never>((_, reject) => {
                    rejoinTimeoutId = setTimeout(() => {
                        reject(new Error('استغرق تجديد الاتصال بالسبورة وقتاً أطول من المتوقع.'));
                    }, JOIN_ROOM_TIMEOUT_MS);
                });

                const joinPromise = sdkRef.current.joinRoom(
                    buildJoinRoomParams(cleanRoomUuid, cleanFreshToken, rUid, rIsTeacher)
                );

                const roomInstance = await Promise.race([joinPromise, rejoinTimeoutPromise]).finally(() => {
                    clearTimeout(rejoinTimeoutId);
                });

                attachRoomInstance(roomInstance, rIsTeacher);
                setError(null);
            }
        } catch (err) {
            Sentry.captureException(err, {
                tags: { component: "Whiteboard", action: "reconnect_failed" },
                extra: {
                    booking_id: initProps.current.bookingId,
                    room_uuid: initProps.current.roomUuid,
                },
            });
            console.error('[Whiteboard] Reconnect failed:', err);
            setError('انقطع الاتصال بالسبورة. حاولنا إعادة الاتصال لكن فشل الأمر. يُرجى إعادة تحميل الصفحة.');
        } finally {
            isRefreshingTokenRef.current = false;
            setIsReconnecting(false);
        }
    }, [attachRoomInstance]);

    reconnectFnRef.current = reconnectWithFreshToken;

    // ── Sync whiteboard visibility with student follower mode & RTM ──────────
    const lastLocalShowRef = useRef(showWhiteboard);
    useEffect(() => {
        if (showWhiteboard === undefined) return;

        if (showWhiteboard && roomRef.current) {
            try {
                roomRef.current.refreshViewSize();
            } catch (e) {
                console.error("[Whiteboard] Error refreshing view size:", e);
            }

            if (!isTeacher) {
                try {
                    roomRef.current.setViewMode(ViewMode.Follower);
                    roomRef.current.disableDeviceInputs = true;
                } catch (e) {
                    console.error("[Whiteboard] Error setting Follower view mode:", e);
                }
            }
        }

        if (isTeacher && showWhiteboard !== lastLocalShowRef.current) {
            lastLocalShowRef.current = showWhiteboard;

            if (roomRef.current && roomRef.current.isWritable) {
                try {
                    roomRef.current.setGlobalState({ isWhiteboardOpen: showWhiteboard });
                } catch (e) {
                    console.error("[Whiteboard] Failed to sync globalState:", e);
                }
            }

            sendCustomMessage({ type: 'whiteboard_toggle', show: showWhiteboard });
        }
    }, [showWhiteboard, isTeacher, sendCustomMessage]);

    // ── Main join effect ──────────────────────────────────────────────────────
    useEffect(() => {
        if (!whiteboardRef.current) return;

        const detected = detectDeviceType();
        setDeviceTypeState(detected);

        const {
            appIdentifier: appId, roomUuid: rUuid, roomToken: rToken,
            uid: rUid, isTeacher: rIsTeacher, region: rRegion,
        } = initProps.current;

        const cleanAppId = String(appId).split('#')[0].trim();
        const cleanRoomUuid = String(rUuid).split('#')[0].trim();
        const cleanRoomToken = String(rToken).split('#')[0].trim();
        const supportedRegions = ['sg', 'us-sv', 'eu', 'cn-hz', 'in-mum'];
        const safeRegion = (rRegion || 'sg').toLowerCase();
        const finalRegion = supportedRegions.includes(safeRegion) ? safeRegion : 'sg';

        if (!cleanAppId || !cleanRoomUuid || !cleanRoomToken) {
            setError('بيانات الغرفة غير مكتملة.');
            setLoading(false);
            return;
        }

        let sdk: WhiteWebSdk | null = null;
        try {
            sdk = new WhiteWebSdk({
                appIdentifier: cleanAppId,
                deviceType: detected,
                region: finalRegion as WhiteboardRegion,
            });
            sdkRef.current = sdk;
        } catch (e: unknown) {
            setError(`فشل تهيئة SDK السبورة: ${e instanceof Error ? e.message : 'خطأ غير معروف'}`);
            setLoading(false);
            return;
        }

        let unmounted = false;
        let attempt = 0;

        const joinRoom = async () => {
            try {
                if (!sdk || !whiteboardRef.current || unmounted) return;

                let joinTimeoutId: ReturnType<typeof setTimeout>;
                const joinTimeoutPromise = new Promise<never>((_, reject) => {
                    joinTimeoutId = setTimeout(() => {
                        reject(new Error('استغرق الاتصال بالسبورة وقتاً أطول من المتوقع، يرجى التحقق من اتصال الإنترنت وإعادة المحاولة.'));
                    }, JOIN_ROOM_TIMEOUT_MS);
                });

                const joinPromise = sdk.joinRoom(
                    buildJoinRoomParams(cleanRoomUuid, cleanRoomToken, rUid, rIsTeacher)
                );

                const roomInstance = await Promise.race([joinPromise, joinTimeoutPromise]).finally(() => {
                    clearTimeout(joinTimeoutId);
                });

                if (unmounted) {
                    try { roomInstance.bindHtmlElement(null); } catch {}
                    roomInstance.disconnect().catch(() => {});
                    return;
                }

                attachRoomInstance(roomInstance, rIsTeacher);
                setLoading(false);
                setError(null);
            } catch (joinError: unknown) {
                if (unmounted) return;

                if (attempt < 1) {
                    attempt++;
                    console.warn(`[Whiteboard] Join attempt ${attempt} failed, retrying automatically in 1.5s...`, joinError);
                    if (initialRetryTimerRef.current) clearTimeout(initialRetryTimerRef.current);
                    initialRetryTimerRef.current = setTimeout(() => {
                        if (!unmounted) {
                            void joinRoom();
                        }
                    }, 1500);
                    return;
                }

                Sentry.captureException(joinError, {
                    tags: { component: "Whiteboard", action: "join_failed" },
                    extra: {
                        booking_id: initProps.current.bookingId,
                        room_uuid: initProps.current.roomUuid,
                        region: initProps.current.region,
                    },
                });
                setError(`فشل الانضمام للغرفة: ${joinError instanceof Error ? joinError.message : 'خطأ غير معروف'}`);
                setLoading(false);
            }
        };

        void joinRoom();

        return () => {
            unmounted = true;
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            if (pageFlashTimerRef.current) clearTimeout(pageFlashTimerRef.current);
            if (initialRetryTimerRef.current) clearTimeout(initialRetryTimerRef.current);
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
            if (roomRef.current) {
                const room = roomRef.current;
                roomRef.current = null;
                try {
                    room.bindHtmlElement(null);
                } catch { /* ignore — room may already be disconnecting */ }
                room.disconnect().catch(() => { /* expected during unmount */ });
            }
            sdkRef.current = null;
        };
    }, [retryTrigger, attachRoomInstance]);

    // ── Tool & canvas helpers ────────────────────────────────────────────────
    const applyTool = useCallback((tool: string, color?: string, width?: number) => {
        const room = roomRef.current;
        if (!room || !isTeacher) return;
        applyToolStateToRoom(room, tool, color ?? strokeColor, width ?? strokeWidth);
    }, [isTeacher, strokeColor, strokeWidth]);

    const setTool = useCallback((tool: string) => {
        setActiveTool(tool);
        applyTool(tool);
    }, [applyTool]);

    const setColor = useCallback((color: string) => {
        setStrokeColor(color);
        if (activeTool !== 'selector' && activeTool !== 'eraser') {
            applyTool(activeTool, color, strokeWidth);
        }
    }, [activeTool, strokeWidth, applyTool]);

    const setWidth = useCallback((width: number) => {
        setStrokeWidth(width);
        if (activeTool !== 'selector' && activeTool !== 'eraser') {
            applyTool(activeTool, strokeColor, width);
        }
    }, [activeTool, strokeColor, applyTool]);

    const undo = useCallback(() => { roomRef.current?.undo(); }, []);
    const redo = useCallback(() => { roomRef.current?.redo(); }, []);

    const clearCanvas = useCallback(() => {
        if (!roomRef.current || !isTeacher) return;
        roomRef.current.cleanCurrentScene();
    }, [isTeacher]);

    const showToolbar = useCallback(() => {
        setToolbarVisible(true);
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => setToolbarVisible(false), 3000);
    }, []);

    const scheduleToolbarHide = useCallback(() => {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => setToolbarVisible(false), 3000);
    }, []);

    // Auto-hide toolbar after load
    useEffect(() => {
        if (isTeacher && !loading && !error) {
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
            hideTimerRef.current = setTimeout(() => setToolbarVisible(false), 3000);
        }
        return () => {
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        };
    }, [loading, error, isTeacher]);

    const addPage = useCallback(() => {
        const room = roomRef.current;
        if (!room) return;
        const dir = room.state.sceneState.scenePath.substring(0, room.state.sceneState.scenePath.lastIndexOf('/')) || '/';
        const newIndex = pageState.total;
        room.putScenes(dir, [{}], newIndex);
        room.setSceneIndex(newIndex);
    }, [pageState.total]);

    const goToPage = useCallback((index: number) => {
        const room = roomRef.current;
        if (!room || index < 0 || index >= pageState.total) return;
        room.setSceneIndex(index);
    }, [pageState.total]);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if (!whiteboardRef.current) return;
        const now = Date.now();
        if (now - lastCursorRef.current < 100) return;
        lastCursorRef.current = now;

        const rect = whiteboardRef.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        sendCursorPosition({ x, y });
    }, [sendCursorPosition]);

    const handleToggleFocusMode = useCallback(() => {
        if (!onToggleFocusMode) return;

        const willBeAbsolute = !isAbsoluteFocusMode;
        onToggleFocusMode(willBeAbsolute);

        if (isTeacher && willBeAbsolute && onRemoteToggle && !showWhiteboard) {
            onRemoteToggle(true);
        }

        if (willBeAbsolute) {
            void lockLandscapeOrientation();
        } else {
            void unlockScreenOrientation();
        }

        if (isTeacher) {
            if (roomRef.current && roomRef.current.isWritable) {
                try {
                    roomRef.current.setGlobalState({
                        isWhiteboardOpen: willBeAbsolute ? true : (showWhiteboard ?? false),
                        isAbsoluteFocusMode: willBeAbsolute,
                    });
                } catch (e) {
                    console.error("[Whiteboard] Failed to sync focus mode in globalState:", e);
                }
            }

            if (willBeAbsolute && !showWhiteboard) {
                sendCustomMessage({ type: 'whiteboard_toggle', show: true });
            }
            sendCustomMessage({ type: 'focus_mode_toggle', focus: willBeAbsolute });
        }
    }, [isAbsoluteFocusMode, onToggleFocusMode, isTeacher, onRemoteToggle, showWhiteboard, sendCustomMessage]);

    return {
        whiteboardRef,
        roomRef,
        loading,
        error,
        isReconnecting,
        isConnected: phase === RoomPhase.Connected,
        isDisconnected: phase === RoomPhase.Disconnected,
        isTouchDevice: deviceTypeState === DeviceType.Touch,
        activeTool,
        strokeColor,
        strokeWidth,
        pageState,
        pageFlash,
        toolbarVisible,
        undoSteps,
        redoSteps,
        remoteCursors,
        handleRetryJoin,
        setTool,
        setColor,
        setWidth,
        undo,
        redo,
        clearCanvas,
        showToolbar,
        scheduleToolbarHide,
        addPage,
        goToPage,
        handleMouseMove,
        handleToggleFocusMode,
    };
}
