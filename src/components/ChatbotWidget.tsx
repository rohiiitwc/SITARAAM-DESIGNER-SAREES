import { useEffect, useRef, useState } from 'react';
import { MessageSquareHeart, X, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Suggest a wedding saree',
  'Shipping & delivery time?',
  'Silk saree care tips',
];

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Namaste! Welcome to SITARAAM DESIGNER SAREES. I am your Saree Concierge—how may I assist you with weaves, occasions, or your order today?',
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: Message[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch<{ reply: string }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-6),
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Namaste! I am unable to connect right now. Please browse our Sarees collection or reach us via WhatsApp Concierge.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-30 flex flex-col items-start gap-3">
      {open && (
        <section
          aria-label="Sitaraam Saree Concierge Chat"
          className="w-[330px] sm:w-[370px] rounded-2xl bg-[#FFF8EA] border border-[#C6A15B]/70 shadow-2xl overflow-hidden flex flex-col animate-fade-in"
        >
          {/* Header */}
          <div className="bg-[#641B2E] text-[#FFF8EA] px-4 py-3.5 flex items-center justify-between border-b border-[#C6A15B]/40">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#FFF8EA] p-1 flex items-center justify-center shrink-0">
                <img
                  src="/images/logo-transparent.svg"
                  alt="SITARAAM"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-serif text-sm font-semibold tracking-wide">Sitaraam Saree Concierge</h2>
                <p className="text-[10px] text-[#F8F1E5]/75">Supportive Heritage Assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="p-4 h-72 overflow-y-auto space-y-3 bg-[#FFF8EA]">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#641B2E] text-[#FFF8EA] rounded-br-sm'
                      : 'bg-[#F8F1E5] text-[#38251D] border border-[#C6A15B]/35 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-2xl bg-[#F8F1E5] border border-[#C6A15B]/35 text-xs text-[#641B2E] italic">
                  Typing...
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-[#F8F1E5] border-t border-[#C6A15B]/25 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[10px] px-2.5 py-1 rounded-full bg-[#FFF8EA] border border-[#C6A15B]/50 text-[#641B2E] hover:bg-[#641B2E] hover:text-[#FFF8EA] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-[#C6A15B]/30 flex items-center gap-2"
          >
            <label htmlFor="concierge-input" className="sr-only">
              Ask our Saree Concierge
            </label>
            <input
              id="concierge-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about sarees, fabric, or orders..."
              className="flex-1 px-3 py-2 text-xs text-[#38251D] bg-[#FFF8EA] border border-[#C6A15B]/40 rounded-full focus:outline-none focus:border-[#641B2E]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-full bg-[#641B2E] text-[#FFF8EA] hover:bg-[#800020] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Saree Concierge' : 'Open Saree Concierge'}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#641B2E] text-[#FFF8EA] shadow-lg hover:bg-[#800020] border border-[#C6A15B]/60 transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageSquareHeart className="w-5 h-5 text-[#C6A15B]" />
        <span className="hidden sm:inline text-xs font-medium tracking-wide">Saree Concierge</span>
      </button>
    </div>
  );
}
