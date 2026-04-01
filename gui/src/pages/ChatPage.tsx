import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const WELCOME: Message = {
  id: uid(),
  role: "system",
  content:
    "Welcome to Claude Code. Type a message to start a conversation. " +
    "Use Shift+Enter for multi-line input.",
  timestamp: new Date(),
};

/** Persist messages to localStorage so they survive page reloads (offline). */
function loadMessages(): Message[] {
  try {
    const raw = localStorage.getItem("cc-chat-history");
    if (!raw) return [WELCOME];
    const parsed = JSON.parse(raw) as Message[];
    return parsed.map((m) => ({ ...m, timestamp: new Date(m.timestamp) }));
  } catch {
    return [WELCOME];
  }
}

function saveMessages(msgs: Message[]) {
  try {
    localStorage.setItem("cc-chat-history", JSON.stringify(msgs));
  } catch {
    /* quota exceeded — silently ignore */
  }
}

/** Simulated assistant reply when offline or no backend is connected. */
function simulatedReply(userText: string): string {
  const lower = userText.toLowerCase();
  if (lower.includes("help") || lower === "/?") {
    return (
      "Available commands:\n" +
      "  /help      — Show this help message\n" +
      "  /plugins   — List installed plugins\n" +
      "  /settings  — Open settings\n" +
      "  /clear     — Clear chat history\n" +
      "  /bug       — Report a bug\n\n" +
      "You can also type any natural-language request."
    );
  }
  if (lower.startsWith("/clear")) {
    return "__CLEAR__";
  }
  return (
    "This is a local GUI preview. To connect to the Claude Code backend, " +
    "run `claude --gui` in your project directory. Your message has been saved for when a connection is available."
  );
}

// ---------------------------------------------------------------------------
// Timestamp formatter
// ---------------------------------------------------------------------------
function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function ChatPage() {
  const online = useOnlineStatus();
  const [messages, setMessages] = useState<Message[]>(loadMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Persist messages.
  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  // Auto-resize textarea.
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
    }
  }, [input]);

  // ------ Send handler ------
  const send = () => {
    const text = input.trim();
    if (!text) return;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    // Simulate assistant response.
    setIsTyping(true);
    setTimeout(() => {
      const reply = simulatedReply(text);
      if (reply === "__CLEAR__") {
        setMessages([WELCOME]);
      } else {
        const assistantMsg: Message = {
          id: uid(),
          role: "assistant",
          content: reply,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
      setIsTyping(false);
    }, 400 + Math.random() * 400);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="chat-page">
      {/* ---- Header ---- */}
      <header className="chat-header">
        <h1>Chat</h1>
        <span className={`badge ${online ? "badge-success" : "badge-warning"}`}>
          {online ? "Connected" : "Offline mode"}
        </span>
      </header>

      {/* ---- Messages ---- */}
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble chat-bubble--${msg.role}`}>
            <div className="chat-bubble-header">
              <span className="chat-role">
                {msg.role === "user" ? "You" : msg.role === "assistant" ? "Claude" : "System"}
              </span>
              <span className="chat-time">{formatTime(msg.timestamp)}</span>
            </div>
            <pre className="chat-text">{msg.content}</pre>
          </div>
        ))}

        {isTyping && (
          <div className="chat-bubble chat-bubble--assistant">
            <div className="typing-indicator">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ---- Input ---- */}
      <form className="chat-input-bar" onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message… (Shift+Enter for new line)"
          rows={1}
        />
        <button type="submit" className="btn-primary chat-send-btn" disabled={!input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
