"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ChevronDown,
  Bot,
  ShieldCheck,
} from "lucide-react";
import { useSupportChat } from "./useSupportChat";
import { SupportMessageBubble } from "./SupportMessageBubble";

export const TajSupportChatWidget: React.FC = () => {
  const pathname = usePathname();
  const {
    isOpen,
    setIsOpen,
    messages,
    inputValue,
    setInputValue,
    isLoading,
    hasUnread,
    messagesEndRef,
    inputRef,
    handleSendMessage,
    handleClearChat,
  } = useSupportChat();

  // Do not show the floating widget inside active classroom session to avoid overlapping Agora controls
  if (pathname?.startsWith("/classroom")) {
    return null;
  }

  return (
    <>
      {/* ─── Floating Action Button (FAB) ─────────────────────────────────── */}
      <div className="fixed bottom-6 start-6 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="فتح المساعد الذكي للدعم الفني"
          className={`group relative flex items-center gap-2.5 px-4 py-3 sm:py-3.5 rounded-full shadow-2xl transition-all duration-300 motion-reduce:transition-none transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
            isOpen
              ? "bg-slate-900 text-white hover:bg-slate-800"
              : "bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 text-white hover:shadow-brand-500/40 hover:-translate-y-1"
          }`}
        >
          {/* Animated Glow on Idle */}
          {!isOpen && (
            <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-brand-500 to-purple-500 opacity-60 blur-xs group-hover:opacity-100 transition duration-300 motion-reduce:transition-none animate-pulse motion-reduce:animate-none -z-10" />
          )}

          {isOpen ? (
            <>
              <ChevronDown className="w-5 h-5 transition-transform duration-300 motion-reduce:transition-none" />
              <span className="text-xs sm:text-sm font-bold">إغلاق المساعد</span>
            </>
          ) : (
            <>
              <div className="relative">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-amber-300 animate-spin-slow motion-reduce:animate-none" />
                </div>
                {hasUnread && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white animate-ping motion-reduce:animate-none" />
                )}
              </div>
              <div className="flex flex-col text-start leading-tight">
                <span className="text-xs sm:text-sm font-black tracking-wide flex items-center gap-1">
                  مساعد تاج الذكي
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none" />
                </span>
                <span className="text-[10px] text-white/80 font-medium hidden sm:inline">
                  إجابات فورية 24/7
                </span>
              </div>
            </>
          )}
        </button>
      </div>

      {/* ─── Expandable Chat Modal / Drawer ──────────────────────────────── */}
      {isOpen && (
        <div
          dir="rtl"
          className="fixed bottom-[88px] sm:bottom-24 start-4 sm:start-6 z-[60] w-[calc(100vw-32px)] sm:w-[420px] h-[580px] max-h-[calc(100vh-120px)] bg-white/95 backdrop-blur-2xl rounded-3xl border border-white/80 shadow-2xl shadow-brand-900/20 flex flex-col overflow-hidden ring-1 ring-slate-900/10 animate-fade-in-up motion-reduce:animate-none"
          style={{ bottom: "88px" }}
        >
          {/* Top Decorative Gradient Line */}
          <div className="h-1.5 bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 shrink-0" />

          {/* Header */}
          <div className="p-3.5 sm:p-4 bg-gradient-to-b from-slate-50 to-white/90 border-b border-slate-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-brand-500/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-slate-900">مساعد تاج الذكي</h3>
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-brand-50 text-brand-700 rounded-md border border-brand-100 flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                    AI
                  </span>
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
                  متصل الآن • جاهز لمساعدتك
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                title="مسح المحادثة والبدء من جديد"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="إغلاق النافذة"
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
            {messages.map((msg) => (
              <SupportMessageBubble
                key={msg.id}
                message={msg}
                isLoading={isLoading}
                onSelectSuggestion={handleSendMessage}
              />
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex items-center gap-2 text-slate-400 text-xs ps-9 pt-1 animate-pulse motion-reduce:animate-none">
                <div className="flex items-center gap-1 bg-white border border-slate-200/80 px-2.5 py-1.5 rounded-xl shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce motion-reduce:animate-none" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce motion-reduce:animate-none [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce motion-reduce:animate-none [animation-delay:0.4s]" />
                  <span className="text-[11px] text-slate-500 font-medium ms-1.5">المساعد يفكر...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-white border-t border-slate-100 shrink-0 space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="اكتب سؤالك هنا (مثال: كيف أضمن حقي المالي؟)..."
                disabled={isLoading}
                maxLength={1000}
                className="flex-1 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                aria-label="إرسال السؤال"
                className="p-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white rounded-xl shadow-md shadow-brand-500/20 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-brand-500/30 transition-all motion-reduce:transition-none shrink-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <Send className="w-4 h-4 rtl:-rotate-90" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                خصوصية تامة وحماية لبياناتك
              </span>
              <span>مدعوم بذكاء منصة تاج</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
