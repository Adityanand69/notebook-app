import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Client-side validation
    if (password.length < 6) {
      setError("Password kam se kam 6 characters ka hona chahiye.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.msg);

      // Token aur user info localStorage mein save karo
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Signup fail ho gayi. Dobara try karo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <h1>📓 Notebook</h1>
          <p>Create Your Account And Keep Writing</p>
        </div>

        {/* Error Message */}
        {error && <p className="error-msg">{error}</p>}

        {/* Signup Form */}
        <form onSubmit={handleSignup}>
          <div className="form-group">
            <label htmlFor="name">Profile Name</label>
            <input
              id="name"
              type="text"
              placeholder="Write Your Short Name Here"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" placeholder="Minmum six character" value={password} onChange={(e) => setPassword(e.target.value)} required  />
          </div>

          <button className="btn-primary" disabled={loading}>
            {loading ? "Account is Creating....." : "Create Account"}
          </button>
        </form>

        {/* Footer Link */}
        <div className="auth-footer">
          All ready have Account?{" "}
          <Link to="/login">LOGIN</Link>

        </div>
      </div>
    </div>
  );
}