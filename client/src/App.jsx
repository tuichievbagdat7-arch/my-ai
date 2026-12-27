
import { useState, useEffect, useRef } from "react";
import "./App.css";

const STORAGE_KEY = "my-ai-chats-v1";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function createChat() {
  return {
    id: crypto.randomUUID(),
    title: "Новый чат",
    messages: [],
    updatedAt: Date.now()
  };
}

function App() {
  const [chats, setChats] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;

      return Array.isArray(parsed) && parsed.length
        ? parsed
        : [createChat()];
    } catch {
      return [createChat()];
    }
  });

  const [activeId, setActiveId] = useState(
    () => {
      try {
        const saved = JSON.parse(
          localStorage.getItem(STORAGE_KEY) || "null"
        );
        return saved?.[0]?.id || null;
      } catch {
        return null;
      }
    }
  );

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const activeChat =
    chats.find(chat => chat.id === activeId) || chats[0];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    if (!activeId && chats[0]) {
      setActiveId(chats[0].id);
    }
  }, [activeId, chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [activeChat?.messages, loading]);

  function updateChat(id, callback) {
    setChats(prev =>
      prev.map(chat =>
        chat.id === id
          ? callback(chat)
          : chat
      )
    );
  }

  function newChat() {
    if (loading) return;

    const chat = createChat();

    setChats(prev => [chat, ...prev]);
    setActiveId(chat.id);
    setInput("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  function selectChat(id) {
    if (loading) return;

    setActiveId(id);
    setInput("");
    setSidebarOpen(false);
  }

  function deleteChat(id) {
    if (loading) return;

    const remaining = chats.filter(chat => chat.id !== id);

    if (remaining.length === 0) {
      const fresh = createChat();
      setChats([fresh]);
      setActiveId(fresh.id);
      return;
    }

    setChats(remaining);

    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading || !activeChat) return;

    const text = input.trim();
    const chatId = activeChat.id;

    const updated = [
      ...activeChat.messages,
      { role: "user", text }
    ];

    updateChat(chatId, chat => ({
      ...chat,
      title:
        chat.messages.length === 0
          ? text.slice(0, 35)
          : chat.title,
      messages: updated,
      updatedAt: Date.now()
    }));

    setInput("");
    setLoading(true);

    try {
      const response = await fetch(
  `     ${API_URL}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            messages: updated
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error?.message ||
          data.error ||
          "Ошибка сервера"
        );
      }

      updateChat(chatId, chat => ({
        ...chat,
        messages: [
          ...chat.messages,
          { role: "model", text: data.reply || "" }
        ],
        updatedAt: Date.now()
      }));

    } catch (error) {
      updateChat(chatId, chat => ({
        ...chat,
        messages: [
          ...chat.messages,
          {
            role: "model",
            text: "Ошибка: " + error.message
          }
        ],
        updatedAt: Date.now()
      }));
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="app-shell">

      {sidebarOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon">✦</div>
            <span>My<span className="brand-accent">AI</span></span>
          </div>

          <button
            className="icon-button mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Закрыть меню"
          >
            ✕
          </button>
        </div>

        <button className="new-chat-btn" onClick={newChat}>
          <span>＋</span>
          Новый чат
          <span className="shortcut">⌘ K</span>
        </button>

        <div className="history-heading">
          <span>ТВОИ ДИАЛОГИ</span>
          <span className="history-count">{chats.length}</span>
        </div>

        <div className="history-list">
          {chats.map(chat => (
            <div
              key={chat.id}
              className={`history-item ${activeId === chat.id ? "active" : ""}`}
            >
              <button
                className="history-select"
                onClick={() => selectChat(chat.id)}
                title={chat.title}
              >
                <span className="history-icon">◈</span>
                <span className="history-title">
                  {chat.title}
                </span>
              </button>

              <button
                className="delete-chat"
                onClick={() => deleteChat(chat.id)}
                title="Удалить чат"
                aria-label="Удалить чат"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="user-card">
            <div className="avatar">M</div>
            <div className="user-info">
              <strong>My AI</strong>
              <span>Personal Assistant</span>
            </div>
            <span className="status-dot" />
          </div>
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Открыть меню"
            >
              ☰
            </button>
            <div className="topbar-label">
              <span className="topbar-dot" />
              AI ASSISTANT
            </div>
          </div>

          <div className="topbar-right">
            <span className="model-label">
              <span className="model-dot" />
              Gemini
            </span>
          </div>
        </header>

        <section className="chat-area">

          {activeChat?.messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-orb">
                <div className="orb-inner">✦</div>
              </div>

              <div className="welcome-tag">
                <span /> YOUR PERSONAL AI
              </div>

              <h1>
                Чем могу
                <span> помочь?</span>
              </h1>

              <p className="welcome-description">
                Задай вопрос, придумай идею или начни
                новый проект. Я готов помочь.
              </p>

              <div className="suggestions">
                <button onClick={() => setInput("Придумай интересную идею для проекта")}>
                  <span>✧</span>
                  <strong>Идеи для проекта</strong>
                  <small>Найти вдохновение</small>
                </button>

                <button onClick={() => setInput("Объясни мне JavaScript для новичка")}>
                  <span>⌘</span>
                  <strong>Изучить программирование</strong>
                  <small>Учиться шаг за шагом</small>
                </button>

                <button onClick={() => setInput("Напиши интересную историю")}>
                  <span>✎</span>
                  <strong>Создать историю</strong>
                  <small>Дать волю фантазии</small>
                </button>

                <button onClick={() => setInput("Помоги мне разобраться с ошибкой в коде")}>
                  <span>⚡</span>
                  <strong>Исправить код</strong>
                  <small>Найти решение</small>
                </button>
              </div>
            </div>
          ) : (
            <div className="conversation">
              {activeChat?.messages.map((message, index) => (
                <div
                  key={index}
                  className={`message-row ${message.role === "user" ? "user-row" : "ai-row"}`}
                >
                  {message.role === "model" && (
                    <div className="message-avatar">✦</div>
                  )}

                  <div className={`message-bubble ${message.role}`}>
                    <div className="message-author">
                      {message.role === "user" ? "Ты" : "My AI"}
                    </div>
                    <div className="message-text">
                      {message.text}
                    </div>
                  </div>

                  {message.role === "user" && (
                    <div className="user-message-avatar">M</div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="message-row ai-row">
                  <div className="message-avatar">✦</div>
                  <div className="typing-bubble">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}

        </section>

        <footer className="composer-area">
          <div className="composer">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Напиши сообщение для My AI..."
              rows={1}
              disabled={loading}
            />

            <div className="composer-bottom">
              <span className="composer-hint">
                <span className="hint-dot" />
                Gemini AI
              </span>

              <button
                className="send-button"
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                aria-label="Отправить сообщение"
              >
                ➤
              </button>
            </div>
          </div>

          <p className="disclaimer">
            My AI может ошибаться. Проверяй важную информацию.
          </p>
        </footer>

      </main>
    </div>
  );
}

export default App;
