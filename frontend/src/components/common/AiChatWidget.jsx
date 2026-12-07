import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { cn } from '@/utils/formatDate';

const QUICK_PROMPTS = [
  'Event apa saja yang tersedia?',
  'Bagaimana cara memesan tiket?',
  'Bagaimana cara mengajukan event?',
];

function createWelcomeMessage() {
  return {
    id: 'welcome',
    role: 'assistant',
    content:
      'Halo! Saya Asisten Event AI. Tanyakan seputar rekomendasi event komunitas, cara memesan tiket, atau alur pengajuan event.',
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };
}

export function AiChatWidget({ onSendMessage }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const sendMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text || isLoading) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      time: nowTime,
    };

    const cleanHistory = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      let replyText;
      if (typeof onSendMessage === 'function') {
        replyText = await onSendMessage(text, cleanHistory);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
        replyText =
          'Mode pratinjau UI: pesan Anda berhasil diterima. Integrasi API AI belum dihubungkan dan siap disambungkan pada tahap berikutnya.';
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: err?.message || 'Maaf, terjadi kendala saat menghubungi layanan AI.',
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    if (isLoading) return;
    setMessages([createWelcomeMessage()]);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 no-print">
      {/* Floating Chat Panel (only rendered when open) */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Asisten Event AI"
          className="flex h-[500px] max-h-[75vh] w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold leading-tight">
                  Asisten Event AI
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  Siap membantu
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                disabled={isLoading}
                title="Mulai ulang percakapan"
                aria-label="Mulai ulang percakapan"
                className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup chat"
                aria-label="Tutup chat"
                className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3.5 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={cn('flex items-end gap-2', isUser ? 'justify-end' : 'justify-start')}
                >
                  {!isUser && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}

                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-2xs',
                      isUser
                        ? 'rounded-br-sm bg-indigo-700 text-white'
                        : msg.isError
                          ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-700'
                          : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-800',
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    <span
                      className={cn(
                        'mt-1 block text-[10px]',
                        isUser ? 'text-right text-indigo-200' : 'text-slate-400',
                      )}
                    >
                      {msg.time}
                    </span>
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !isLoading && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-slate-400">Pertanyaan cepat:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex items-end gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan Anda..."
              aria-label="Pesan ke Asisten Event AI"
              disabled={isLoading}
              className="h-10 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Kirim pesan"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-xs transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Tutup Asisten Event AI' : 'Buka Asisten Event AI'}
        className={cn(
          'inline-flex h-14 items-center justify-center gap-2 rounded-full bg-indigo-700 text-white shadow-lg transition-all hover:bg-indigo-800 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 active:scale-95',
          isOpen ? 'w-14 px-0' : 'px-5',
        )}
      >
        {isOpen ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <>
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span className="text-sm font-semibold">Tanya AI</span>
          </>
        )}
      </button>
    </div>
  );
}
