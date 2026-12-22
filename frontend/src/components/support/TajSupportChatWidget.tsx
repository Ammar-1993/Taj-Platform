"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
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
          aria-label={
            isOpen
              ? "إغلاق المساعد"
              : "مساعد تاج الذكي دعم فوري - فتح المساعد الذكي للدعم الفني"
          }
          className="group relative flex items-center gap-2.5 px-4 py-2.5 sm:py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white border border-slate-800 shadow-lg transition-colors duration-200 motion-reduce:transition-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        >
          {isOpen ? (
            <>
              <ChevronDown
                aria-hidden="true"
                className="w-4 h-4 text-slate-300 transition-transform duration-200 motion-reduce:transition-none"
              />
              <span className="text-xs sm:text-sm font-bold">إغلاق المساعد</span>
            </>
          ) : (
            <>
              <div className="relative">
                <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" aria-hidden="true" />
                </div>
                {hasUnread && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-slate-900" />
                )}
              </div>
              <div className="flex flex-col text-start leading-tight">
                <span className="text-xs sm:text-sm font-bold tracking-tight">
                  مساعد تاج الذكي
                </span>
                <span className="text-[10px] text-slate-300 font-medium hidden sm:inline">
                  دعم فوري
                </span>
              </div>
            </>
          )}
        </button>
      </div>

      {/* ─── Expandable Chat Drawer ───────────────────────────────────────── */}
      {isOpen && (
        <div
          dir="rtl"
          className="fixed bottom-24 start-4 sm:start-6 z-[60] w-[calc(100vw-32px)] sm:w-[420px] h-[580px] max-h-[calc(100vh-120px)] bg-white rounded-2xl border border-slate-200 shadow-2xl shadow-slate-900/10 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-3.5 sm:p-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-slate-900">مساعد تاج الذكي</h3>
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 rounded-lg">
                    AI
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  متصل الآن • جاهز لمساعدتك
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                title="مسح المحادثة والبدء من جديد"
                aria-label="مسح المحادثة والبدء من جديد"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="إغلاق النافذة"
                aria-label="إغلاق النافذة"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-3.5 bg-slate-50">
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
              <div className="flex items-center gap-2 text-slate-500 text-xs ps-9 pt-1">
                <div className="inline-flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-600 animate-pulse motion-reduce:animate-none" />
                  <span className="text-[11px] text-slate-600 font-medium">المساعد يفكر...</span>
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
                id="taj-support-chat-input"
                name="support_message"
                type="text"
                autoComplete="off"
                aria-label="اكتب سؤالك لمساعد تاج الذكي"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="اكتب سؤالك هنا (مثال: كيف أضمن حقي المالي؟)..."
                disabled={isLoading}
                maxLength={1000}
                className="flex-1 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors motion-reduce:transition-none text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                aria-label="إرسال السؤال"
                className="p-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <Send className="w-4 h-4 rtl:-rotate-90" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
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
