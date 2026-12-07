"use client";

import { useEffect } from "react";
import type { Room } from "white-web-sdk";
import { TOOL_HOTKEYS } from "./utils";

interface UseWhiteboardHotkeysOptions {
    isTeacher: boolean;
    roomRef: React.RefObject<Room | null>;
    undoSteps: number;
    redoSteps: number;
    setTool: (tool: string) => void;
    undo: () => void;
    redo: () => void;
    clearCanvas: () => void;
}

export function useWhiteboardHotkeys({
    isTeacher,
    roomRef,
    undoSteps,
    redoSteps,
    setTool,
    undo,
    redo,
    clearCanvas,
}: UseWhiteboardHotkeysOptions) {
    useEffect(() => {
        if (!isTeacher) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
            const key = e.key.toLowerCase();

            if (!e.ctrlKey && !e.metaKey && TOOL_HOTKEYS[key]) {
                e.preventDefault();
                setTool(TOOL_HOTKEYS[key]);
                return;
            }
            if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
                e.preventDefault();
                if (undoSteps > 0) undo();
                return;
            }
            if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
                e.preventDefault();
                if (redoSteps > 0) redo();
                return;
            }
            if (key === 'delete' && e.ctrlKey) {
                e.preventDefault();
                clearCanvas();
                return;
            }
            if (key === 'arrowright' && !e.ctrlKey) {
                e.preventDefault();
                const room = roomRef.current;
                if (room) {
                    const idx = room.state.sceneState.index;
                    if (idx < room.state.sceneState.scenes.length - 1) {
                        room.setSceneIndex(idx + 1);
                    }
                }
                return;
            }
            if (key === 'arrowleft' && !e.ctrlKey) {
                e.preventDefault();
                const room = roomRef.current;
                if (room && room.state.sceneState.index > 0) {
                    room.setSceneIndex(room.state.sceneState.index - 1);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isTeacher, roomRef, clearCanvas, setTool, undo, redo, undoSteps, redoSteps]);
}
