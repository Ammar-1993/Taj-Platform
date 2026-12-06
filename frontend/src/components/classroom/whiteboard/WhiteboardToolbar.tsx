"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    Circle,
    Eraser,
    MousePointer2,
    Pencil,
    Redo2,
    Square,
    Trash2,
    Type,
    Undo2,
} from "lucide-react";
import { ToolButtonProps } from "./types";
import { STROKE_COLORS, STROKE_WIDTHS } from "./utils";

interface WhiteboardToolbarProps {
    isTeacher: boolean;
    loading: boolean;
    error: string | null;
    isTouchDevice: boolean;
    toolbarVisible: boolean;
    activeTool: string;
    strokeColor: string;
    strokeWidth: number;
    undoSteps: number;
    redoSteps: number;
    onShowToolbar: () => void;
    onScheduleHideToolbar: () => void;
    onSetTool: (tool: string) => void;
    onSetColor: (color: string) => void;
    onSetWidth: (width: number) => void;
    onUndo: () => void;
    onRedo: () => void;
    onClearCanvas: () => void;
}

export const WhiteboardToolbar: React.FC<WhiteboardToolbarProps> = React.memo(({
    isTeacher,
    loading,
    error,
    isTouchDevice,
    toolbarVisible,
    activeTool,
    strokeColor,
    strokeWidth,
    undoSteps,
    redoSteps,
    onShowToolbar,
    onScheduleHideToolbar,
    onSetTool,
    onSetColor,
    onSetWidth,
    onUndo,
    onRedo,
    onClearCanvas,
}) => {
    if (!isTeacher || loading || error) return null;

    return (
        <>
            {/* ── Teacher: invisible hover target to reveal toolbar ── */}
            <div
                className={`absolute top-0 left-0 right-0 h-6 z-50 flex items-center justify-center cursor-pointer transition-colors ${
                    isTouchDevice ? 'bg-black/5 hover:bg-black/10' : ''
                }`}
                onMouseEnter={onShowToolbar}
                onClick={onShowToolbar}
                onTouchStart={onShowToolbar}
            >
                <div className={`transition-opacity duration-300 flex items-center justify-center ${toolbarVisible ? 'opacity-0' : 'opacity-100'}`}>
                    {isTouchDevice ? (
                        <ChevronDown className="w-4 h-4 text-slate-400 opacity-70" />
                    ) : (
                        <div className="w-12 h-1 rounded-full bg-black/20 animate-pulse motion-reduce:animate-none" />
                    )}
                </div>
            </div>

            {/* ── Teacher: Drawing toolbar ── */}
            <div
                className={`absolute top-3 left-1/2 -translate-x-1/2 z-40 w-max transition-all duration-300 ease-in-out ${
                    toolbarVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
                }`}
                onMouseEnter={onShowToolbar}
                onMouseLeave={onScheduleHideToolbar}
            >
                <div className="flex items-center gap-0.5 px-2 py-1.5 sm:px-4 sm:py-2 bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 max-w-[92vw] overflow-x-auto scrollbar-hide">
                    <ToolButton icon={<MousePointer2 size={16} />} active={activeTool === 'selector'}  onClick={() => { onSetTool('selector');  onShowToolbar(); }} label="تحديد (S)" />
                    <ToolButton icon={<Pencil size={16} />}        active={activeTool === 'pencil'}    onClick={() => { onSetTool('pencil');    onShowToolbar(); }} label="قلم (P)" />
                    <ToolButton icon={<Square size={16} />}        active={activeTool === 'rectangle'} onClick={() => { onSetTool('rectangle'); onShowToolbar(); }} label="مستطيل (R)" />
                    <ToolButton icon={<Circle size={16} />}        active={activeTool === 'ellipse'}   onClick={() => { onSetTool('ellipse');   onShowToolbar(); }} label="دائرة (C)" />
                    <ToolButton icon={<Type size={16} />}          active={activeTool === 'text'}      onClick={() => { onSetTool('text');      onShowToolbar(); }} label="نص (T)" />
                    <ToolButton icon={<Eraser size={16} />}        active={activeTool === 'eraser'}    onClick={() => { onSetTool('eraser');    onShowToolbar(); }} label="ممحاة (E)" />

                    <div className="w-px h-6 bg-white/10 mx-1.5 shrink-0" />

                    {/* Color swatches */}
                    <div className="flex items-center gap-1 shrink-0">
                        {STROKE_COLORS.map(({ hex, label }) => (
                            <button
                                type="button"
                                key={hex} title={label}
                                onClick={() => { onSetColor(hex); onShowToolbar(); }}
                                className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 transition-all motion-reduce:transition-none hover:scale-110 active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                                    strokeColor === hex ? 'border-blue-400 scale-110 ring-2 ring-blue-400/40' : 'border-white/20'
                                }`}
                                style={{ backgroundColor: hex }}
                            />
                        ))}
                    </div>

                    <div className="w-px h-6 bg-white/10 mx-1.5 shrink-0" />

                    {/* Stroke width */}
                    <div className="flex items-center gap-0.5 shrink-0">
                        {STROKE_WIDTHS.map((w) => (
                            <button
                                type="button"
                                key={w} title={`سُمك ${w}`}
                                onClick={() => { onSetWidth(w); onShowToolbar(); }}
                                disabled={activeTool === 'text'}
                                className={`w-8 h-7 sm:w-9 sm:h-8 rounded-lg flex items-center justify-center transition-all motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                                    strokeWidth === w ? 'bg-blue-600/20 ring-1 ring-blue-500' : 'hover:bg-white/5'
                                } ${activeTool === 'text' ? 'opacity-30 cursor-not-allowed' : ''}`}
                            >
                                <div className="rounded-full bg-white/80" style={{ width: 22, height: Math.max(1, Math.round(w * 0.55)) }} />
                            </button>
                        ))}
                    </div>

                    <div className="w-px h-6 bg-white/10 mx-1.5 shrink-0" />

                    <ToolButton icon={<Undo2 size={16} />}  disabled={undoSteps === 0} onClick={() => { onUndo(); onShowToolbar(); }} label="تراجع (Ctrl+Z)" />
                    <ToolButton icon={<Redo2 size={16} />}  disabled={redoSteps === 0} onClick={() => { onRedo(); onShowToolbar(); }} label="إعادة (Ctrl+Y)" />

                    <div className="w-px h-6 bg-white/10 mx-1.5 shrink-0" />

                    <ToolButton icon={<Trash2 size={16} />} onClick={() => { onClearCanvas(); onShowToolbar(); }} label="مسح الكل (Ctrl+Del)" variant="danger" />
                </div>
            </div>
        </>
    );
});

WhiteboardToolbar.displayName = 'WhiteboardToolbar';

// ─── ToolButton ───────────────────────────────────────────────────────────────

const ToolButton: React.FC<ToolButtonProps> = React.memo(({ icon, active, onClick, label, variant = 'primary', disabled }) => {
    const [showTooltip, setShowTooltip] = useState(false);
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleTouchStart = () => {
        setShowTooltip(true);
        if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = setTimeout(() => setShowTooltip(false), 1500);
    };

    useEffect(() => {
        return () => {
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        };
    }, []);

    const handleClick = () => {
        setShowTooltip(false);
        if (onClick) onClick();
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            title={label}
            disabled={disabled}
            className={`p-2 rounded-xl transition-all duration-150 motion-reduce:transition-none group relative disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                active
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : variant === 'danger'
                        ? 'text-red-400 hover:bg-red-500/10'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
        >
            {icon}
            <span className={`absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-800 text-white text-[10px] rounded pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg border border-white/10 ${showTooltip ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                {label}
            </span>
        </button>
    );
});

ToolButton.displayName = 'ToolButton';
