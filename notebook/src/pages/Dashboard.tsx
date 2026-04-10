import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Entry {
  _id: string;
  title: string;
  content: string;
  mood: string;
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
}

// ─── Available Moods ──────────────────────────────────────────────────────────
const MOODS = ["😊 Khush", "😢 Udaas", "😤 Gussa", "😌 Sukoon", "🤔 Sochful", "😴 Thaka hua"];

export default function Dashboard() {
  const navigate = useNavigate();

  // ── User Info ──
  const storedUser = localStorage.getItem("user");
  const user: User | null = storedUser ? JSON.parse(storedUser) : null;

  // ── State ──────────────────────────────────────────────────────────────────
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New entry form fields
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // ── Helper: Auth Header ────────────────────────────────────────────────────
  // Har API call mein JWT token bhejna hoga
  const authHeader = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  // ── Entries Load Karo ──────────────────────────────────────────────────────
  const fetchEntries = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/entries", {
        headers: authHeader(),
      });

      if (res.status === 401) {
        // Token invalid — logout karo
        handleLogout();
        return;
      }

      const data = await res.json();
      setEntries(data);
    } catch (err) {
      console.error("Entries load nahi hui:", err);
    } finally {
      setLoadingEntries(false);
    }
  };

  // Component mount hone pe entries load karo
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchEntries();
  }, []);

  // ── New Entry Save Karo ────────────────────────────────────────────────────
  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!title.trim() || !content.trim()) {
      setFormError("Title aur content dono zaroori hain.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("http://localhost:5000/api/entries", {
        method: "POST",
        headers: authHeader(),
        body: JSON.stringify({ title, content, mood }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.msg);

      // Naya entry list ke upar add karo
      setEntries([data, ...entries]);

      // Form reset karo
      setTitle("");
      setContent("");
      setMood(MOODS[0]);
      setShowForm(false);
    } catch (err: any) {
      setFormError(err.message || "Entry save nahi hui.");
    } finally {
      setSaving(false);
    }
  };

  // ── Entry Delete Karo ──────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!window.confirm("Kya sach mein ye entry delete karni hai?")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/entries/${id}`, {
        method: "DELETE",
        headers: authHeader(),
      });

      if (!res.ok) throw new Error("Delete fail");

      // State se bhi hatao
      setEntries(entries.filter((e) => e._id !== id));
    } catch (err) {
      alert("Entry delete nahi hui. Dobara try karo.");
    }
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // ── Date Format Helper ─────────────────────────────────────────────────────
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("hi-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="dashboard">
      {/* ── Header ── */}
      <header className="dash-header">
        <div className="dash-logo">📓 Notebook</div>
        <div className="dash-user">
          <span> {user?.name} 👋</span>
          <button className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="dash-main">
        {/* ── Top Bar ── */}
        <div className="dash-top">
          <h2>Meri Diary ({entries.length} entries)</h2>
          <button
            className="btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? "✕ Band Karo" : "+ Naya Likhna"}
          </button>
        </div>

        {/* ── New Entry Form ── */}
        {showForm && (
          <div className="entry-form-card">
            <h3>✍️ Whats Write Today?</h3>

            {formError && <p className="error-msg">{formError}</p>}

            <form onSubmit={handleAddEntry}>
              {/* Title */}
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  placeholder="Aaj ka title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Mood Selector */}
              <div className="form-group">
                <label>Today Mood</label>
                <div className="mood-selector">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`mood-btn ${mood === m ? "active" : ""}`}
                      onClick={() => setMood(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content */}
              <div className="form-group">
                <label>Writing...</label>
                <textarea
                  rows={5}
                  placeholder="Today what happen? what think ? How is Filling?"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>

              <button className="btn-primary" disabled={saving}>
                {saving ? "Saveing ..." : "💾 Save it please"}
              </button>
            </form>
          </div>
        )}

        {/* ── Entries List ── */}
        {loadingEntries ? (
          <p className="loading-text">Entries Are Loding...</p>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <p>📭 Here No any Entery </p>
            <p>Up-side"+ Create new " Press and Start Here  !</p>
          </div>
        ) : (
          <div className="entries-grid">
            {entries.map((entry) => (
              <div key={entry._id} className="entry-card">
                {/* Card Header */}
                <div className="entry-card-header">
                  <h3>{entry.title}</h3>
                  <span className="mood-badge">{entry.mood}</span>
                </div>

                {/* Content Preview */}
                <p className="entry-content">{entry.content}</p>

                {/* Footer */}
                <div className="entry-footer">
                  <span className="entry-date">
                    📅 {formatDate(entry.createdAt)}
                  </span>
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(entry._id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}