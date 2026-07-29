// src/ErrorBoundary.jsx — stops one component crash from blanking the whole app.
import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { console.error("App error:", err, info); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ fontFamily: '"Inter", system-ui, sans-serif', minHeight: "100vh",
        display: "grid", placeItems: "center", background: "#F5F7F8", padding: 24 }}>
        <div style={{ background: "#fff", border: "1px solid #E4EAEF", borderRadius: 16,
          padding: 30, maxWidth: 440, textAlign: "center" }}>
          <h3 style={{ fontSize: 19, fontWeight: 720, margin: 0 }}>Something went wrong</h3>
          <p style={{ fontSize: 14, color: "#46586A", marginTop: 10 }}>
            The page hit an unexpected error. Reloading usually fixes it.
          </p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 16,
            background: "#0C5A56", color: "#fff", border: "none", borderRadius: 10,
            padding: "11px 20px", fontWeight: 650, fontSize: 14, cursor: "pointer",
            fontFamily: "inherit" }}>Reload</button>
        </div>
      </div>
    );
  }
}
