// src/main.jsx — app router.
// Logged out:  Landing (public site) -> Auth (login/register)
// Logged in :  candidate | employer dashboard, or admin console
import React, { useEffect, useState, useCallback } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import Auth from "./Auth.jsx";
import Landing from "./Landing.jsx";
import AdminApp from "./AdminApp.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { myProfile, myCandidate, myEmployer } from "./lib/db";

function Entry() {
  const [session, setSession] = useState({ status: "checking", profile: null, candidate: null, employer: null });
  const [view, setView] = useState({ screen: "landing", mode: "register", role: "candidate" });

  const refresh = useCallback(async () => {
    setSession((s) => ({ ...s, status: "checking" }));
    try {
      const profile = await myProfile();
      if (!profile) {
        setSession({ status: "out", profile: null, candidate: null, employer: null });
        return;
      }
      const candidate = profile.role === "candidate" ? await myCandidate() : null;
      const employer = profile.role === "employer" ? await myEmployer() : null;
      setSession({ status: "in", profile, candidate, employer });
    } catch (e) {
      console.error("Session load failed:", e);
      setSession({ status: "out", profile: null, candidate: null, employer: null });
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const handleLogout = useCallback(async () => {
    setView({ screen: "landing", mode: "register", role: "candidate" });
    await refresh();
  }, [refresh]);

  if (session.status === "checking")
    return <div style={{ fontFamily: "Inter, system-ui, sans-serif", minHeight: "100vh",
      display: "grid", placeItems: "center", color: "#8696A6" }}>Loading…</div>;

  // ── logged out: public site, then auth ──
  if (session.status === "out") {
    if (view.screen === "auth")
      return <Auth initialMode={view.mode} initialRole={view.role}
        onBack={() => setView({ ...view, screen: "landing" })} onAuthed={refresh} />;
    return <Landing onStart={(mode, role = "candidate") =>
      setView({ screen: "auth", mode, role })} />;
  }

  // ── logged in ──
  if (session.profile.role === "admin")
    return <AdminApp profile={session.profile} onLogout={handleLogout} />;

  return <App authProfile={session.profile} candidate={session.candidate}
    employer={session.employer} onLogout={handleLogout} />;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><ErrorBoundary><Entry /></ErrorBoundary></React.StrictMode>
);
