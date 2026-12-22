import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { TajSupportChatWidget } from '../TajSupportChatWidget'
import { supportService } from '@/services/api/supportService'

// Mock the support service
jest.mock('@/services/api/supportService', () => ({
  supportService: {
    sendMessage: jest.fn(),
    streamMessage: jest.fn(),
  },
}))

describe('TajSupportChatWidget', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    sessionStorage.clear()
    // Mock scrollIntoView
    window.HTMLElement.prototype.scrollIntoView = jest.fn()
  })

  it('renders the floating action button (FAB)', () => {
    render(<TajSupportChatWidget />)

    const fab = screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i })
    expect(fab).toBeInTheDocument()
    // WCAG 2.5.3 Label in Name: accessible name includes visible text on both mobile & desktop
    expect(fab).toHaveAttribute(
      'aria-label',
      expect.stringContaining('مساعد تاج الذكي دعم فوري')
    )
    expect(screen.getByText('مساعد تاج الذكي')).toBeInTheDocument()
  })

  it('opens chat window on FAB click and displays initial welcome message', () => {
    render(<TajSupportChatWidget />)

    const fab = screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i })
    fireEvent.click(fab)

    expect(screen.getByText('متصل الآن • جاهز لمساعدتك')).toBeInTheDocument()
    const chatInput = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
    expect(chatInput).toBeInTheDocument()
    expect(chatInput).toHaveAttribute('id', 'taj-support-chat-input')
    expect(chatInput).toHaveAttribute('name', 'support_message')
    expect(chatInput).toHaveAttribute('autocomplete', 'off')
    expect(screen.getByText(/كيف أبدأ بحجز أول حصة؟/)).toBeInTheDocument()
  })

  it('sends user message and renders AI assistant reply via synchronous fallback', async () => {
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      ;(supportService.streamMessage as jest.Mock).mockRejectedValueOnce(new Error('Network error'))
      ;(supportService.sendMessage as jest.Mock).mockResolvedValueOnce({
        status: 'success',
        data: {
          reply: 'لحجز أول حصة، يمكنك اختيار المادة والمعلم وتحديد موعد مناسب.',
          needs_human_support: false,
          support_options: null,
          suggested_questions: ['ما هي وسائل الدفع؟'],
        },
      })

      render(<TajSupportChatWidget />)

      // Open chat
      fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

      const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
      fireEvent.change(input, { target: { value: 'كيف أحجز حصة؟' } })

      const sendBtn = screen.getByRole('button', { name: /إرسال السؤال/i })
      fireEvent.click(sendBtn)

      expect(screen.getByText('كيف أحجز حصة؟')).toBeInTheDocument()

      await waitFor(() => {
        expect(screen.getByText('لحجز أول حصة، يمكنك اختيار المادة والمعلم وتحديد موعد مناسب.')).toBeInTheDocument()
      })
    } finally {
      consoleWarnSpy.mockRestore()
    }
  })

  it('streams assistant response in real-time via streamMessage (SSE)', async () => {
    ;(supportService.streamMessage as jest.Mock).mockImplementationOnce((payload, callbacks) => {
      callbacks.onToken('أهلاً ')
      callbacks.onToken('بك في منصة تاج التعليمية!')
      callbacks.onDone({
        reply: 'أهلاً بك في منصة تاج التعليمية!',
        needs_human_support: false,
        support_options: null,
        suggested_questions: ['كيف أبدأ أول حصة؟'],
      })
      return Promise.resolve()
    })

    render(<TajSupportChatWidget />)

    // Open chat
    fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

    const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
    fireEvent.change(input, { target: { value: 'مرحبا' } })

    const sendBtn = screen.getByRole('button', { name: /إرسال السؤال/i })
    fireEvent.click(sendBtn)

    expect(screen.getByText('مرحبا')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('أهلاً بك في منصة تاج التعليمية!')).toBeInTheDocument()
      expect(screen.getByText(/كيف أبدأ أول حصة؟/)).toBeInTheDocument()
    })
  })

  it('displays both WhatsApp (+967774344625) and support ticket options when human assistance is needed', async () => {
    ;(supportService.streamMessage as jest.Mock).mockImplementationOnce((payload, callbacks) => {
      callbacks.onToken('نأسف لحدوث هذا الأمر. يرجى التواصل مع فريق الدعم للمتابعة.')
      callbacks.onDone({
        reply: 'نأسف لحدوث هذا الأمر. يرجى التواصل مع فريق الدعم للمتابعة.',
        needs_human_support: true,
        support_options: {
          whatsapp: {
            phone: '+967774344625',
            link: 'https://wa.me/967774344625?text=test',
            label: 'التحدث مع موظف الدعم عبر واتساب (+967774344625)',
          },
          ticket: {
            link: '/dashboard/support',
            label: 'فتح تذكرة دعم فني',
          },
        },
        suggested_questions: [],
      })
      return Promise.resolve()
    })

    render(<TajSupportChatWidget />)

    // Open chat
    fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

    const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
    fireEvent.change(input, { target: { value: 'أريد رفع شكوى رسمية واسترداد نقدي معقد' } })

    const sendBtn = screen.getByRole('button', { name: /إرسال السؤال/i })
    fireEvent.click(sendBtn)

    await waitFor(() => {
      // 1. WhatsApp Button & Phone
      expect(screen.getByText('التحدث مع الدعم عبر واتساب')).toBeInTheDocument()
      expect(screen.getByText('+967774344625')).toBeInTheDocument()

      // 2. Ticket Option
      expect(screen.getByText('فتح تذكرة دعم فني')).toBeInTheDocument()
    })
  })

  it('safely renders **bold** formatting while neutralizing HTML/XSS payloads without DOM injection', async () => {
    const maliciousReply =
      'مرحباً **طالب تاج**! <img src="x" data-testid="xss-img" onerror="alert(1)" /> <script data-testid="xss-script">alert(1)</script>'

    ;(supportService.streamMessage as jest.Mock).mockImplementationOnce((_payload, callbacks) => {
      callbacks.onToken(maliciousReply)
      callbacks.onDone({
        reply: maliciousReply,
        needs_human_support: false,
        support_options: null,
        suggested_questions: [],
      })
      return Promise.resolve()
    })

    const { container } = render(<TajSupportChatWidget />)

    fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

    const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
    fireEvent.change(input, { target: { value: 'اختبار أمان' } })
    fireEvent.click(screen.getByRole('button', { name: /إرسال السؤال/i }))

    await waitFor(() => {
      const boldEl = screen.getByText('طالب تاج')
      expect(boldEl.tagName).toBe('STRONG')
    })

    // Ensure no raw <img> or <script> elements were injected into the DOM
    expect(container.querySelector('img[data-testid="xss-img"]')).toBeNull()
    expect(container.querySelector('script[data-testid="xss-script"]')).toBeNull()
  })

  it('does not re-register the open-taj-support-chat window listener on keystrokes', () => {
    const addListenerSpy = jest.spyOn(window, 'addEventListener')

    try {
      render(<TajSupportChatWidget />)

      fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

      const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
      fireEvent.change(input, { target: { value: 'م' } })
      fireEvent.change(input, { target: { value: 'مر' } })
      fireEvent.change(input, { target: { value: 'مرح' } })
      fireEvent.change(input, { target: { value: 'مرحبا' } })

      const supportOpenRegistrations = addListenerSpy.mock.calls.filter(
        ([eventName]) => eventName === 'open-taj-support-chat'
      )
      expect(supportOpenRegistrations).toHaveLength(1)
    } finally {
      addListenerSpy.mockRestore()
    }
  })

  it('aborts an in-flight stream on clearChat without falling back to sendMessage', async () => {
    let capturedSignal: AbortSignal | undefined

    ;(supportService.streamMessage as jest.Mock).mockImplementationOnce(
      (_payload, _callbacks, signal?: AbortSignal) => {
        capturedSignal = signal
        return new Promise<void>((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            const abortErr = new Error('The operation was aborted.')
            abortErr.name = 'AbortError'
            reject(abortErr)
          })
        })
      }
    )

    render(<TajSupportChatWidget />)

    fireEvent.click(screen.getByRole('button', { name: /فتح المساعد الذكي للدعم الفني/i }))

    const input = screen.getByPlaceholderText(/اكتب سؤالك هنا/i)
    fireEvent.change(input, { target: { value: 'سؤال قيد البث' } })
    fireEvent.click(screen.getByRole('button', { name: /إرسال السؤال/i }))

    expect(capturedSignal).toBeDefined()
    expect(capturedSignal?.aborted).toBe(false)

    // Clear chat while the SSE stream is still in-flight
    fireEvent.click(screen.getByTitle('مسح المحادثة والبدء من جديد'))

    expect(capturedSignal?.aborted).toBe(true)

    await waitFor(() => {
      expect(screen.getByText(/تم مسح المحادثة السابقة/)).toBeInTheDocument()
    })
    expect(supportService.sendMessage).not.toHaveBeenCalled()
  })
})


