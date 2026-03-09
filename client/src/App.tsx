import { useState, useRef, useEffect } from "react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const text = input.trim();
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    setIsLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt: text }),
      });

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      const data = await response.json() as { text?: string };
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.text ?? "No response received.",
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Something went wrong"}`,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">⬡</div>
          <div>
            <h1>Research Agent</h1>
            <span className="subtitle">Powered by Llama 3.3 · Cloudflare Agents SDK</span>
          </div>
        </div>
        <div className="status-pill">
          <span className="dot" />
          Live
        </div>
      </header>

      <div className="main">
        <section className="chat-pane">
          <div className="messages">
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🔬</div>
                <h2>Start researching</h2>
                <p>Ask anything. I'll help you research topics, answer questions, and save notes to persistent memory.</p>
                <div className="suggestions">
                  {[
                    "Explain how Cloudflare Durable Objects work",
                    "What is RAG and when should I use it?",
                    "Save a note about WebSockets",
                    "List my saved notes",
                  ].map((s) => (
                    <button key={s} className="suggestion" onClick={() => { setInput(s); }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.role}`}>
                <div className="message-role">
                  {msg.role === "user" ? "You" : "Agent"}
                </div>
                <div className="message-content">
                  {msg.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="message assistant">
                <div className="message-role">Agent</div>
                <div className="message-content thinking">
                  <span /><span /><span />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="input-area">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything… (Enter to send)"
              rows={1}
              disabled={isLoading}
            />
            <button onClick={handleSend} disabled={isLoading || !input.trim()} className="send-btn">
              {isLoading ? "…" : "↑"}
            </button>
          </div>
        </section>

        <aside className="sidebar">
          <div className="sidebar-section">
            <h3>Session State</h3>
            <div className="stat-grid">
              <div className="stat">
                <div className="stat-value">{messages.length}</div>
                <div className="stat-label">Messages</div>
              </div>
              <div className="stat">
                <div className="stat-value">{isLoading ? 1 : 0}</div>
                <div className="stat-label">Active requests</div>
              </div>
            </div>
            <div className="session-id">
              <span className="badge">Mode</span>
              <code>HTTP Chat</code>
            </div>
          </div>

          <div className="sidebar-section">
            <h3>Architecture</h3>
            <ul className="arch-list">
              <li>
                <span className="arch-icon">🧠</span>
                <div>
                  <strong>LLM</strong>
                  <small>Llama 3.3 70B via Workers AI</small>
                </div>
              </li>
              <li>
                <span className="arch-icon">⚙️</span>
                <div>
                  <strong>Coordination</strong>
                  <small>AIChatAgent + Durable Objects</small>
                </div>
              </li>
              <li>
                <span className="arch-icon">💬</span>
                <div>
                  <strong>User Input</strong>
                  <small>WebSocket via useAgentChat</small>
                </div>
              </li>
              <li>
                <span className="arch-icon">💾</span>
                <div>
                  <strong>Memory</strong>
                  <small>SQLite + synced state</small>
                </div>
              </li>
            </ul>
          </div>

          <div className="sidebar-section">
            <h3>Available Tools</h3>
            <ul className="tool-list">
              <li><code>/api/chat</code> — Send prompt to Llama 3.3</li>
              <li><code>state</code> — Local chat history in UI</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
