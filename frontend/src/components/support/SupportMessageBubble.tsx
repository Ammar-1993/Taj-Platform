"use client";

import React from "react";
import Link from "next/link";
import {
  Headphones,
  Ticket,
  ExternalLink,
  Bot,
  User as UserIcon,
} from "lucide-react";
import { SupportChatMessage } from "@/types";
import { ChatMarkdown } from "./ChatMarkdown";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.213 8.213 0 012.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24zm4.52 11.64c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.57.12.17 1.75 2.67 4.24 3.75.59.26 1.05.41 1.41.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.07-.12-.23-.19-.48-.31z" />
    </svg>
  );
}

interface SupportMessageBubbleProps {
  message: SupportChatMessage;
  isLoading: boolean;
  onSelectSuggestion: (question: string) => void;
}

export const SupportMessageBubble: React.FC<SupportMessageBubbleProps> = ({
  message,
  isLoading,
  onSelectSuggestion,
}) => {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Avatar */}
      <div
        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
          isUser
            ? "bg-slate-800 text-white shadow-xs"
            : "bg-gradient-to-tr from-brand-600 to-indigo-600 text-white shadow-xs"
        }`}
      >
        {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
      </div>

      {/* Message Bubble Content */}
      <div className="max-w-[82%] sm:max-w-[85%] space-y-2">
        <div
          className={`p-3 rounded-2xl text-xs sm:text-sm shadow-xs ${
            isUser
              ? "bg-gradient-to-r from-brand-600 to-indigo-600 text-white rounded-te-none"
              : "bg-white border border-slate-200/80 text-slate-800 rounded-ts-none"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          ) : (
            <ChatMarkdown content={message.content} />
          )}
        </div>

        {/* 🚨 بطاقة التحويل البشري المزدوجة (واتساب + تذكرة الدعم) ──────────────── */}
        {message.needs_human_support && message.support_options && (
          <div className="p-3 bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/60 border border-amber-200/90 rounded-2xl shadow-xs space-y-2.5 animate-fade-in motion-reduce:animate-none">
            <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs">
              <Headphones className="w-3.5 h-3.5 text-amber-600" />
              <span>يتطلب هذا استجابة مباشرة من فريق الدعم</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-normal">
              نظراً لحساسية طلبك وحرصنا على حقوقك، يمكنك التواصل فوراً عبر أي من الخيارين المتاحين:
            </p>

            <div className="flex flex-col gap-2 pt-1">
              {/* الخيار الأول: واتساب الرسمي */}
              {message.support_options.whatsapp && (
                <a
                  href={message.support_options.whatsapp.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <WhatsAppIcon className="w-4 h-4 text-emerald-100 group-hover:scale-110 transition-transform" />
                    <span>التحدث مع الدعم عبر واتساب</span>
                  </div>
                  <span className="text-[10px] bg-emerald-700/80 px-1.5 py-0.5 rounded-md font-mono" dir="ltr">
                    {message.support_options.whatsapp.phone}
                  </span>
                </a>
              )}

              {/* الخيار الثاني: تذكرة دعم فني عبر المنصة */}
              {message.support_options.ticket && (
                <Link
                  href={message.support_options.ticket.link}
                  className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-slate-700 hover:text-brand-700 font-bold text-xs rounded-xl shadow-2xs transition-all"
                >
                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-brand-600" />
                    <span>{message.support_options.ticket.label}</span>
                  </div>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Suggested follow-up questions */}
        {message.suggested_questions && message.suggested_questions.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {message.suggested_questions.map((q, qIdx) => (
              <button
                type="button"
                key={qIdx}
                onClick={() => onSelectSuggestion(q)}
                disabled={isLoading}
                className="text-[11px] font-semibold bg-white border border-slate-200/80 hover:border-brand-300 hover:bg-brand-50/50 text-slate-600 hover:text-brand-700 px-2.5 py-1 rounded-lg shadow-2xs transition-all motion-reduce:transition-none text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                💡 {q}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
