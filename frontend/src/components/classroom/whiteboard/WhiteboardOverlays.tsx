"use client";

import React from "react";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Loader2,
    Maximize,
    Minimize,
    Plus,
    RefreshCw,
    Trash2,
    WifiOff,
} from "lucide-react";

interface WhiteboardOverlaysProps {
    loading: boolean;
    error: string | null;
    isReconnecting: boolean;
    isConnected: boolean;
    isDisconnected: boolean;
    isTeacher: boolean;
    isAbsoluteFocusMode: boolean;
    hasFocusModeToggle: boolean;
    pageState: { current: number; total: number };
    pageFlash: boolean;
    onRetryJoin: () => void;
    onToggleFocusMode: () => void;
    onGoToPage: (index: number) => void;
    onAddPage: () => void;
}

export const WhiteboardOverlays: React.FC<WhiteboardOverlaysProps> = React.memo(({
    loading,
    error,
    isReconnecting,
    isConnected,
    isDisconnected,
    isTeacher,
    isAbsoluteFocusMode,
    hasFocusModeToggle,
    pageState,
    pageFlash,
    onRetryJoin,
    onToggleFocusMode,
    onGoToPage,
    onAddPage,
}) => {
    return (
        <>
            {/* ── Loading overlay ── */}
            {loading && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm">
                    <Loader2 className="w-10 h-10 animate-spin motion-reduce:animate-none text-blue-600 mb-3" />
                    <p className="text-slate-600 font-bold">جاري تحميل السبورة...</p>
                </div>
            )}

            {/* ── Error overlay (hard failure) ── */}
            {error && !isReconnecting && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-red-50 p-6 text-center">
                    <div className="bg-red-100 p-3 rounded-full mb-4"><Trash2 className="w-8 h-8 text-red-600" /></div>
                    <h3 className="text-red-800 font-bold text-lg mb-2">حدث خطأ في السبورة</h3>
                    <p className="text-red-600 mb-4 max-w-xs">{error}</p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                            type="button"
                            onClick={onRetryJoin}
                            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-bold hover:bg-blue-700 transition motion-reduce:transition-none flex items-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            إعادة محاولة الاتصال بالسبورة
                        </button>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg font-semibold hover:bg-slate-300 transition motion-reduce:transition-none text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
                        >
                            تحديث الصفحة بالكامل
                        </button>
                    </div>
                </div>
            )}

            {/* ── 2.2f / 2.3: Reconnecting overlay ── */}
            {isReconnecting && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-sm">
                    <RefreshCw className="w-10 h-10 text-blue-400 animate-spin motion-reduce:animate-none mb-3" />
                    <p className="text-white font-bold text-base">جاري إعادة الاتصال بالسبورة...</p>
                    <p className="text-slate-300 text-xs mt-1">انتظر قليلاً، يتم تجديد الجلسة تلقائياً</p>
                </div>
            )}

            {/* ── 2.3: Disconnected banner (non-blocking — user can see board but can't draw) ── */}
            {!loading && !isReconnecting && isDisconnected && !error && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-red-900/90 backdrop-blur-md px-4 py-2 rounded-full border border-red-500/30 shadow-xl pointer-events-none">
                    <WifiOff className="w-4 h-4 text-red-300 shrink-0" />
                    <span className="text-red-200 text-xs font-bold">السبورة غير متصلة</span>
                </div>
            )}

            {/* ── Top Left Controls (Focus Mode & Status) ── */}
            {!loading && !error && (
                <div className="absolute top-3 left-3 md:left-5 z-50 flex items-center gap-2">
                    {/* Focus Mode Toggle (Available for everyone) */}
                    {hasFocusModeToggle && (
                        <button
                            type="button"
                            onClick={onToggleFocusMode}
                            className="p-2 bg-slate-900/60 hover:bg-slate-900/90 text-white rounded-xl backdrop-blur-md transition motion-reduce:transition-none border border-white/10 shadow-lg pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                            title={isAbsoluteFocusMode ? "إنهاء وضع التركيز" : "وضع التركيز المطلق"}
                        >
                            {isAbsoluteFocusMode ? <Minimize size={18} /> : <Maximize size={18} />}
                        </button>
                    )}

                    {/* Follower mode & Status badge for students */}
                    {!isTeacher && (
                        <div className="flex items-center gap-2 pointer-events-none">
                            <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-white/10 shadow-lg">
                                {isConnected ? (
                                    <>
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
                                        <span className="text-emerald-400 text-[10px] font-bold">متصل</span>
                                    </>
                                ) : isReconnecting ? (
                                    <>
                                        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse motion-reduce:animate-none" />
                                        <span className="text-amber-400 text-[10px] font-bold">جاري الاتصال</span>
                                    </>
                                ) : (
                                    <>
                                        <div className="w-2 h-2 rounded-full bg-red-500" />
                                        <span className="text-red-400 text-[10px] font-bold">غير متصل</span>
                                    </>
                                )}
                            </div>
                            {isConnected && (
                                <div className="hidden sm:flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-white/10 shadow-lg">
                                    <Eye className="w-3 h-3 text-blue-400 shrink-0" />
                                    <span className="text-slate-300 text-[10px] font-bold">وضع المتابعة</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ── 2.5: Page counter — visible ONLY in focus mode ── */}
            {!loading && !error && isAbsoluteFocusMode && (
                <div className="absolute bottom-4 right-4 z-40 flex items-center gap-2 bg-slate-900/40 hover:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-white/10 transition-colors duration-300 motion-reduce:transition-none">
                    <button
                        type="button"
                        onClick={() => onGoToPage(pageState.current - 1)}
                        disabled={pageState.current === 0}
                        className="p-1 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition motion-reduce:transition-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    >
                        <ChevronRight size={14} />
                    </button>

                    {/* Page indicator — animated flash for students on teacher navigation */}
                    <span
                        className={`text-slate-200 text-xs font-bold min-w-[50px] text-center transition-all duration-300 motion-reduce:transition-none ${
                            pageFlash && !isTeacher ? 'scale-125 text-blue-300' : 'scale-100'
                        }`}
                    >
                        {pageState.current + 1} / {pageState.total}
                    </span>

                    <button
                        type="button"
                        onClick={() => onGoToPage(pageState.current + 1)}
                        disabled={pageState.current >= pageState.total - 1}
                        className="p-1 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition motion-reduce:transition-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    >
                        <ChevronLeft size={14} />
                    </button>

                    {isTeacher && (
                        <>
                            <div className="w-px h-4 bg-white/10" />
                            <button type="button" onClick={onAddPage} title="صفحة جديدة" className="p-1 text-slate-300 hover:text-emerald-400 transition motion-reduce:transition-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                                <Plus size={14} />
                            </button>
                        </>
                    )}
                </div>
            )}
        </>
    );
});

WhiteboardOverlays.displayName = 'WhiteboardOverlays';

// ─── RemoteCursors ────────────────────────────────────────────────────────────

interface RemoteCursorsProps {
    remoteCursors: Record<string, { x: number; y: number }>;
    uid: string;
}

export const RemoteCursors: React.FC<RemoteCursorsProps> = React.memo(({ remoteCursors, uid }) => {
    return (
        <>
            {Object.entries(remoteCursors).map(([cursorUid, pos]) => (
                String(cursorUid) !== String(uid) && (
                    <div
                        key={cursorUid}
                        className="absolute pointer-events-none z-50 transition-all duration-75 ease-linear"
                        style={{
                            left: `${pos.x * 100}%`,
                            top: `${pos.y * 100}%`,
                            // Offset so the tip of the cursor is at the exact x,y
                            transform: 'translate(-2px, -2px)',
                        }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
                            <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.45 0 .67-.54.35-.85L5.85 3.21a.5.5 0 0 0-.85.35Z" fill="#3B82F6" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
                        </svg>
                        <span className="absolute top-5 left-3 bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap">
                            مشارك
                        </span>
                    </div>
                )
            ))}
        </>
    );
});

RemoteCursors.displayName = 'RemoteCursors';
