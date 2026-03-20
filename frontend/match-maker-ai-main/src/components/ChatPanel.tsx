import { useState, useRef, useEffect } from "react";
import { Send, MessageSquare, AlertCircle, Bot, User, Sparkles } from "lucide-react";
import { sendChatMessage } from "@/lib/api";
import type { ChatMessage } from "@/types/api";

interface ChatPanelProps {
  sessionId: string;
}

const SUGGESTIONS = [
  "What are their strongest skills?",
  "Any leadership experience?",
  "Do they know PostgreSQL?",
];

export default function ChatPanel({ sessionId }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (question?: string) => {
    const q = (question || input).trim();
    if (!q || isLoading) return;

    setInput("");
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setIsLoading(true);

    try {
      const res = await sendChatMessage({ sessionId, question: q });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.answer, contextSnippets: res.contextSnippets },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col glass glow-border rounded-2xl overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-white/[0.06] px-5 py-3.5 bg-white/[0.02]">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
        </div>
        <h3 className="text-sm font-bold text-foreground tracking-tight">
          AI Chat
        </h3>
        <span className="ml-auto text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          RAG-powered
        </span>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-0">
        {messages.length === 0 && !isLoading && (
          <div className="flex h-full flex-col items-center justify-center text-center animate-fade-in px-2">
            <div className="mb-4 relative">
              <div className="absolute inset-0 rounded-2xl bg-primary/10 blur-xl animate-pulse-glow" />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl glass border-primary/20">
                <Bot className="h-8 w-8 text-primary" />
              </div>
            </div>
            <p className="text-sm font-medium text-foreground mb-1">
              Ask anything about this candidate
            </p>
            <p className="text-xs text-muted-foreground mb-5">
              Powered by retrieval-augmented generation
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  className="rounded-xl glass px-3 py-2 text-xs font-medium text-secondary-foreground
                    transition-all duration-300 hover:border-primary/20 hover:bg-primary/5 hover:text-primary
                    hover:shadow-[0_0_20px_-8px_hsl(var(--glow-primary)/0.3)]
                    opacity-0 animate-fade-in"
                  style={{ animationDelay: `${i * 100 + 200}ms`, animationFillMode: 'forwards' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2.5 animate-fade-in ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/10">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md shadow-[0_4px_20px_-5px_hsl(var(--glow-primary)/0.4)]"
                    : "glass rounded-bl-md"
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                {msg.contextSnippets && msg.contextSnippets.length > 0 && (
                  <details className="mt-2.5 border-t border-white/[0.06] pt-2">
                    <summary className="cursor-pointer text-[11px] font-medium opacity-60 hover:opacity-100 transition-opacity">
                      📎 Context ({msg.contextSnippets.length} snippets)
                    </summary>
                    <ul className="mt-1.5 space-y-1">
                      {msg.contextSnippets.map((s, j) => (
                        <li key={j} className="rounded-lg bg-white/[0.03] border border-white/[0.04] px-2.5 py-1.5 text-xs text-muted-foreground">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              {msg.role === "user" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-2.5 animate-fade-in">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Bot className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="rounded-2xl rounded-bl-md glass px-4 py-3">
                <span className="flex gap-1.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/50" style={{ animationDelay: "300ms" }} />
                </span>
              </div>
            </div>
          )}
        </div>
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 flex animate-fade-in items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-white/[0.06] p-3 bg-white/[0.01]">
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question…"
            disabled={isLoading}
            className="flex-1 rounded-xl bg-white/[0.04] border border-white/[0.06] px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground
              focus:outline-none focus:border-primary/30 focus:shadow-[0_0_20px_-8px_hsl(var(--glow-primary)/0.2)]
              transition-all duration-300 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground
              transition-all duration-300 hover:shadow-[0_0_20px_-5px_hsl(var(--glow-primary)/0.5)]
              active:scale-95 disabled:opacity-30 disabled:hover:shadow-none"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
