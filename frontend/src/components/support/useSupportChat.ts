"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { supportService } from "@/services/api/supportService";
import { SupportChatMessage } from "@/types";

const SESSION_STORAGE_KEY = "taj_support_chat_history";

const DEFAULT_SUGGESTIONS = [
  "كيف أبدأ بحجز أول حصة؟",
  "كيف يضمن نظام Escrow حقي المالي؟",
  "ماذا لو انقطع الإنترنت أثناء الحصة؟",
  "كيف يتم احتساب أرباح المعلم وسحبها؟",
];

function getFallbackWhatsAppConfig() {
  const phone = (
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_NUMBER || "+967774344625"
  ).trim();
  const digits = phone.replace(/[^\d]/g, "") || "967774344625";

  return {
    phone,
    link:
      `https://wa.me/${digits}?text=` +
      encodeURIComponent("مرحباً فريق دعم منصة تاج التعليمية، أحتاج لمساعدتكم."),
    label: `التحدث مع موظف الدعم عبر واتساب (${phone})`,
  };
}

function createWelcomeMessage(id: string, content: string): SupportChatMessage {
  return {
    id,
    role: "assistant",
    content,
    timestamp: new Date().toISOString(),
    suggested_questions: DEFAULT_SUGGESTIONS,
  };
}

export function useSupportChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Synchronized refs keep handleSendMessage stable ([] deps) so the global window
  // listener registers strictly once on mount instead of re-binding on every keystroke.
  const inputValueRef = useRef(inputValue);
  const messagesRef = useRef(messages);
  const isLoadingRef = useRef(isLoading);
  const isOpenRef = useRef(isOpen);

  inputValueRef.current = inputValue;
  messagesRef.current = messages;
  isLoadingRef.current = isLoading;
  isOpenRef.current = isOpen;

  // Restore messages from sessionStorage on initial mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // Ignore session storage errors
    }

    setMessages([
      createWelcomeMessage(
        "welcome-1",
        "مرحباً بك في منصة **تاج التعليمية**! 👋\n\nأنا مساعدك الذكي للإجابة الفورية عن الحجوزات، الأمان المالي، سياسات المنصة، وأي استفسار تريده على مدار الساعة.\n\nكيف يمكنني مساعدتك اليوم؟"
      ),
    ]);
  }, []);

  // Save messages to sessionStorage when updated
  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages));
      } catch {
        // Ignore session storage quota errors
      }
    }
  }, [messages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (!isOpen) return;
    setHasUnread(false);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  // Abort any in-flight SSE stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  const handleSendMessage = useCallback(async (textToSend?: string) => {
    const text = (textToSend ?? inputValueRef.current).trim();
    if (!text || isLoadingRef.current) return;

    const userMessage: SupportChatMessage = {
      id: "msg-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const updatedMessages = [...messagesRef.current, userMessage];
    messagesRef.current = updatedMessages;
    setMessages(updatedMessages);
    inputValueRef.current = "";
    setInputValue("");
    isLoadingRef.current = true;
    setIsLoading(true);

    const payload = updatedMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const botMessageId = "msg-" + (Date.now() + 1) + "-reply";

    // 1. Try Streaming via SSE first if available
    if (typeof supportService.streamMessage === "function") {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      let streamTokensReceived = false;

      try {
        await supportService.streamMessage(
          payload,
          {
            onToken: (token: string) => {
              if (controller.signal.aborted) return;

              if (!streamTokensReceived) {
                streamTokensReceived = true;
                isLoadingRef.current = false;
                setIsLoading(false);
                setMessages((prev) => [
                  ...prev,
                  {
                    id: botMessageId,
                    role: "assistant",
                    content: token,
                    timestamp: new Date().toISOString(),
                  },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === botMessageId
                      ? { ...msg, content: msg.content + token }
                      : msg
                  )
                );
              }
            },
            onDone: (data) => {
              if (controller.signal.aborted) return;

              isLoadingRef.current = false;
              setIsLoading(false);
              setMessages((prev) => {
                const exists = prev.some((msg) => msg.id === botMessageId);
                if (exists) {
                  return prev.map((msg) =>
                    msg.id === botMessageId
                      ? {
                          ...msg,
                          content: data.reply || msg.content,
                          needs_human_support: data.needs_human_support,
                          support_options: data.support_options,
                          suggested_questions: data.suggested_questions,
                        }
                      : msg
                  );
                }
                return [
                  ...prev,
                  {
                    id: botMessageId,
                    role: "assistant",
                    content: data.reply,
                    timestamp: new Date().toISOString(),
                    needs_human_support: data.needs_human_support,
                    support_options: data.support_options,
                    suggested_questions: data.suggested_questions,
                  },
                ];
              });

              if (!isOpenRef.current) {
                setHasUnread(true);
              }
            },
            onError: (err) => {
              if (controller.signal.aborted) return;
              console.warn("Support streaming error event:", err);
            },
          },
          controller.signal
        );

        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        return;
      } catch (streamError) {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }

        // Never fall back to synchronous sendMessage when the stream was intentionally aborted
        if (
          controller.signal.aborted ||
          (streamError instanceof Error && streamError.name === "AbortError")
        ) {
          isLoadingRef.current = false;
          setIsLoading(false);
          return;
        }

        if (streamTokensReceived) {
          console.warn("Streaming interrupted after tokens received:", streamError);
          isLoadingRef.current = false;
          setIsLoading(false);
          return;
        }
        console.warn("Stream unavailable, falling back to synchronous chat:", streamError);
      }
    }

    // 2. Synchronous fallback (or if streamMessage failed before first token)
    try {
      const res = await supportService.sendMessage(payload);

      const botMessage: SupportChatMessage = {
        id: botMessageId,
        role: "assistant",
        content: res.data.reply,
        timestamp: new Date().toISOString(),
        needs_human_support: res.data.needs_human_support,
        support_options: res.data.support_options,
        suggested_questions: res.data.suggested_questions,
      };

      setMessages((prev) => [...prev, botMessage]);

      if (!isOpenRef.current) {
        setHasUnread(true);
      }
    } catch {
      const fallbackErrorMessage: SupportChatMessage = {
        id: "msg-" + Date.now() + "-err",
        role: "assistant",
        content:
          "تعذر الاتصال بالمساعد حالياً. أعد المحاولة بعد لحظات، أو تواصل مباشرة مع فريق الدعم عبر أحد الخيارين أدناه.",
        timestamp: new Date().toISOString(),
        needs_human_support: true,
        support_options: {
          whatsapp: getFallbackWhatsAppConfig(),
          ticket: {
            link: "/dashboard/support",
            label: "فتح تذكرة دعم فني",
          },
        },
      };

      setMessages((prev) => [...prev, fallbackErrorMessage]);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  // Listen for global custom event to open chat (registered strictly once on mount)
  useEffect(() => {
    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent<{ initialQuestion?: string }>;
      setIsOpen(true);
      if (customEvent.detail?.initialQuestion) {
        handleSendMessage(customEvent.detail.initialQuestion);
      }
    };

    if (typeof window !== "undefined" && window.__tajPendingSupportOpen) {
      const pending = window.__tajPendingSupportOpen;
      delete window.__tajPendingSupportOpen;
      setIsOpen(true);
      if (pending.initialQuestion) {
        const question = pending.initialQuestion;
        setTimeout(() => {
          void handleSendMessage(question);
        }, 0);
      }
    }

    window.addEventListener("open-taj-support-chat", handleOpen);
    return () => window.removeEventListener("open-taj-support-chat", handleOpen);
  }, [handleSendMessage]);

  const handleClearChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    isLoadingRef.current = false;
    setIsLoading(false);

    const defaultWelcome = createWelcomeMessage(
      "welcome-reset",
      "تم مسح المحادثة السابقة. مرحباً بك مجدداً في **مساعد تاج الذكي**! كيف يمكنني مساعدتك؟"
    );
    messagesRef.current = [defaultWelcome];
    setMessages([defaultWelcome]);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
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
  };
}
