"use client";

import "@/lib/react19-legacy-compat";
import React from "react";
import { WhiteboardProps } from "./whiteboard/types";
import { useWhiteboardSession } from "./whiteboard/useWhiteboardSession";
import { useWhiteboardHotkeys } from "./whiteboard/useWhiteboardHotkeys";
import { WhiteboardToolbar } from "./whiteboard/WhiteboardToolbar";
import { RemoteCursors, WhiteboardOverlays } from "./whiteboard/WhiteboardOverlays";

export type { WhiteboardProps } from "./whiteboard/types";

const Whiteboard: React.FC<WhiteboardProps> = React.memo(({
    appIdentifier,
    roomUuid,
    roomToken,
    uid,
    isTeacher,
    bookingId,
    region = "sg",
    agoraChannel,
    rtmToken,
    isAbsoluteFocusMode = false,
    onToggleFocusMode,
    onRemoteFocusModeToggle,
    onInteract,
    showWhiteboard = false,
    onRemoteToggle,
}) => {
    const session = useWhiteboardSession({
        appIdentifier,
        roomUuid,
        roomToken,
        uid,
        isTeacher,
        bookingId,
        region,
        agoraChannel,
        rtmToken,
        isAbsoluteFocusMode,
        onToggleFocusMode,
        onRemoteFocusModeToggle,
        showWhiteboard,
        onRemoteToggle,
    });

    useWhiteboardHotkeys({
        isTeacher,
        roomRef: session.roomRef,
        undoSteps: session.undoSteps,
        redoSteps: session.redoSteps,
        setTool: session.setTool,
        undo: session.undo,
        redo: session.redo,
        clearCanvas: session.clearCanvas,
    });

    return (
        <div
            className="w-full h-full flex flex-col bg-white overflow-hidden relative"
            onPointerDownCapture={onInteract}
        >
            <WhiteboardOverlays
                loading={session.loading}
                error={session.error}
                isReconnecting={session.isReconnecting}
                isConnected={session.isConnected}
                isDisconnected={session.isDisconnected}
                isTeacher={isTeacher}
                isAbsoluteFocusMode={isAbsoluteFocusMode}
                hasFocusModeToggle={Boolean(onToggleFocusMode)}
                pageState={session.pageState}
                pageFlash={session.pageFlash}
                onRetryJoin={session.handleRetryJoin}
                onToggleFocusMode={session.handleToggleFocusMode}
                onGoToPage={session.goToPage}
                onAddPage={session.addPage}
            />

            <WhiteboardToolbar
                isTeacher={isTeacher}
                loading={session.loading}
                error={session.error}
                isTouchDevice={session.isTouchDevice}
                toolbarVisible={session.toolbarVisible}
                activeTool={session.activeTool}
                strokeColor={session.strokeColor}
                strokeWidth={session.strokeWidth}
                undoSteps={session.undoSteps}
                redoSteps={session.redoSteps}
                onShowToolbar={session.showToolbar}
                onScheduleHideToolbar={session.scheduleToolbarHide}
                onSetTool={session.setTool}
                onSetColor={session.setColor}
                onSetWidth={session.setWidth}
                onUndo={session.undo}
                onRedo={session.redo}
                onClearCanvas={session.clearCanvas}
            />

            {/* ── Whiteboard canvas ──
             *  2.4: touch-none is only applied on non-touch devices.
             *       On touch devices Netless registers its own touch listeners
             *       internally, so we must NOT suppress the events with CSS.
             */}
            <div
                ref={session.whiteboardRef}
                className={`flex-1 w-full h-full relative z-10 pointer-events-auto overflow-hidden ${session.isTouchDevice ? '' : 'touch-none'}`}
                style={{ minHeight: '400px' }}
                onMouseMove={session.handleMouseMove}
                dir="ltr"
            >
                <RemoteCursors remoteCursors={session.remoteCursors} uid={uid} />
            </div>
        </div>
    );
});

Whiteboard.displayName = 'Whiteboard';
export default Whiteboard;
