import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const TOKEN_KEY = "unfilteredchat.token";
const USERNAME_KEY = "unfilteredchat.username";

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
  const [authToken, setAuthToken] = useState(() =>
    localStorage.getItem(TOKEN_KEY) || ""
  );
  const [authUser, setAuthUser] = useState(() =>
    localStorage.getItem(USERNAME_KEY) || ""
  );
  const [view, setView] = useState(() => (authToken ? "chat" : "login"));
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirm, setRegisterConfirm] = useState("");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("idle");
  const [authError, setAuthError] = useState("");

  const isLoggedIn = useMemo(() => authToken.trim().length > 0, [authToken]);

  const saveAuth = (token, username) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USERNAME_KEY, username);
    setAuthToken(token);
    setAuthUser(username);
    setView("chat");
  };

  const clearAuth = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    setAuthToken("");
    setAuthUser("");
    setView("login");
  };

  const loadMessages = async () => {
    if (!authToken) {
      return;
    }

    setStatus("loading");
    try {
      const response = await fetch(`${API_URL}/api/messages?limit=200`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (response.status === 401) {
        clearAuth();
        return;
      }

      const data = await response.json();
      setMessages(Array.isArray(data) ? data : []);
      setStatus("ready");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, [isLoggedIn, authToken]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError("");

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginName.trim(),
          password: loginPassword
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error || "Login failed");
        return;
      }

      saveAuth(data.token, data.user.username);
      setLoginPassword("");
    } catch (error) {
      console.error(error);
      setAuthError("Login failed");
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthError("");

    if (registerPassword !== registerConfirm) {
      setAuthError("Passwords do not match");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: registerName.trim(),
          password: registerPassword
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error || "Registration failed");
        return;
      }

      saveAuth(data.token, data.user.username);
      setRegisterPassword("");
      setRegisterConfirm("");
    } catch (error) {
      console.error(error);
      setAuthError("Registration failed");
    }
  };

  const handleLogout = () => {
    clearAuth();
    setLoginName("");
    setLoginPassword("");
    setRegisterName("");
    setRegisterPassword("");
    setRegisterConfirm("");
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ text })
      });

      if (response.status === 401) {
        clearAuth();
        return;
      }

      setText("");
      loadMessages();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/messages/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (response.status === 401) {
        clearAuth();
        return;
      }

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
          <h1>The Un######ed Wall of Chat</h1>
          <p className="subtitle">
            Everyone can talk without filters. Be respectful, stay free.
          </p>
        </div>
        {view === "chat" && (
          <div className="status">
            <span className={`pulse ${status}`} />
            <span>{status === "error" ? "offline" : "live"}</span>
          </div>
        )}
      </header>

      {view !== "chat" ? (
        <section className="panel">
          {view === "login" ? (
            <form className="login" onSubmit={handleLogin}>
              <label>
                Username
                <input
                  type="text"
                  value={loginName}
                  onChange={(event) => setLoginName(event.target.value)}
                  placeholder="e.g. noobmaster69"
                  maxLength={32}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  placeholder="Your password"
                  required
                />
              </label>
              {authError && <p className="hint">{authError}</p>}
              <button type="submit">Sign in</button>
              <button
                type="button"
                className="ghost"
                onClick={() => setView("register")}
              >
                Need an account? Register
              </button>
            </form>
          ) : (
            <form className="login" onSubmit={handleRegister}>
              <label>
                Username
                <input
                  type="text"
                  value={registerName}
                  onChange={(event) => setRegisterName(event.target.value)}
                  placeholder="e.g. Astra"
                  maxLength={32}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={registerPassword}
                  onChange={(event) => setRegisterPassword(event.target.value)}
                  placeholder="Create a password"
                  minLength={6}
                  required
                />
              </label>
              <label>
                Confirm password
                <input
                  type="password"
                  value={registerConfirm}
                  onChange={(event) => setRegisterConfirm(event.target.value)}
                  placeholder="Repeat the password"
                  minLength={6}
                  required
                />
              </label>
              {authError && <p className="hint">{authError}</p>}
              <button type="submit">Create account</button>
              <button
                type="button"
                className="ghost"
                onClick={() => setView("login")}
              >
                Already have an account? Sign in
              </button>
            </form>
          )}
        </section>
      ) : (
        <>
          <section className="panel welcome">
            <div>
              <p className="label">Signed in as</p>
              <p className="value">{authUser}</p>
            </div>
            <button type="button" className="ghost" onClick={handleLogout}>
              Sign out
            </button>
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
                      <span className="time">
                        {formatTime(message.createdAt)}
                      </span>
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
              <button type="submit">Send</button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
