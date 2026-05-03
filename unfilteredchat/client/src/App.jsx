import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const STORAGE_KEY = "unfilteredchat.username";

const formatTime = (value) => {
  if (!value) {
    return "";
  }

  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function App() {
  const [username, setUsername] = useState(() =>
    localStorage.getItem(STORAGE_KEY) || ""
  );
  const [nameInput, setNameInput] = useState(username);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("idle");

  const isLoggedIn = useMemo(() => username.trim().length > 0, [username]);

  const loadMessages = async () => {
    setStatus("loading");
    try {
      const response = await fetch(`${API_URL}/api/messages?limit=200`);
      const data = await response.json();
      setMessages(Array.isArray(data) ? data : []);
      setStatus("ready");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  useEffect(() => {
    loadMessages();
    // Poll to keep the open forum chat fresh.
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = (event) => {
    event.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) {
      return;
    }

    localStorage.setItem(STORAGE_KEY, cleanName);
    setUsername(cleanName);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUsername("");
    setNameInput("");
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }

    try {
      await fetch(`${API_URL}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, text })
      });
      setText("");
      loadMessages();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}/api/messages/${id}`, {
        method: "DELETE"
      });
      loadMessages();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="kicker">Open Forum</p>
          <h1>Unfiltered Chat Wall</h1>
          <p className="subtitle">
            Everyone can talk without filters. Be respectful, stay free.
          </p>
        </div>
        <div className="status">
          <span className={`pulse ${status}`} />
          <span>{status === "error" ? "offline" : "live"}</span>
        </div>
      </header>

      <section className="panel">
        {!isLoggedIn ? (
          <form className="login" onSubmit={handleLogin}>
            <label>
              Display name
              <input
                type="text"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                placeholder="e.g. Astra"
                maxLength={32}
                required
              />
            </label>
            <button type="submit">Enter the forum</button>
          </form>
        ) : (
          <div className="welcome">
            <div>
              <p className="label">Signed in as</p>
              <p className="value">{username}</p>
            </div>
            <button type="button" className="ghost" onClick={handleLogout}>
              Change name
            </button>
          </div>
        )}
      </section>

      <section className="panel chat">
        <div className="panel-head">
          <h2>Wall Messages</h2>
          <button type="button" className="ghost" onClick={loadMessages}>
            Refresh
          </button>
        </div>
        <div className="list">
          {messages.length === 0 ? (
            <div className="empty">No messages yet. Be the first.</div>
          ) : (
            messages.map((message) => (
              <article key={message._id} className="message">
                <div className="meta">
                  <span className="name">{message.username}</span>
                  <span className="time">{formatTime(message.createdAt)}</span>
                </div>
                <p>{message.text}</p>
                <button
                  type="button"
                  className="delete"
                  onClick={() => handleDelete(message._id)}
                >
                  Delete
                </button>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="panel">
        <form className="composer" onSubmit={handleSend}>
          <label>
            Write a message
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write anything..."
              maxLength={500}
              required
            />
          </label>
          <button type="submit" disabled={!isLoggedIn}>
            Send
          </button>
        </form>
        {!isLoggedIn && (
          <p className="hint">Sign in to send messages.</p>
        )}
      </section>
    </div>
  );
}
