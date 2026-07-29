// src/Auth.jsx  — Milestone M1
// Register + login screen. Talks to the database ONLY through lib/db.js.
import React, { useState } from "react";
import { register, login, requestPasswordReset, checkInvite, consumeInvite } from "./lib/db";

const C = {
  bg: "#F5F7F8", surface: "#fff", ink: "#0E1A24", soft: "#46586A",
  faint: "#8696A6", line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF", red: "#B23F2C",
};
const input = {
  width: "100%", padding: "11px 12px", borderRadius: 10, fontSize: 14,
  border: `1px solid ${C.line}`, outline: "none", boxSizing: "border-box",
  fontFamily: "inherit", color: C.ink, background: "#fff",
};
const label = { fontSize: 12.5, fontWeight: 600, color: C.soft, marginBottom: 5, display: "block" };

export default function Auth({ onAuthed, initialMode = "register", initialRole = "candidate", onBack }) {
  const [mode, setMode] = useState(initialMode);  // 'register' | 'login'
  const [role, setRole] = useState(initialRole);  // 'candidate' | 'employer'
  const [f, setF] = useState({
    fullName: "", email: "", password: "", invite: "",
    city: "", regState: "Delhi", experience: 2,   // candidate
    hospital: "", empCity: "", empState: "Delhi", // employer
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setErr(""); setBusy(true);
    try {
      if (mode === "register") {
        const inv = await checkInvite(f.invite);
        if (!inv) { setErr("That invite code is invalid or used up. Ask your Corivia contact for one."); setBusy(false); return; }
        const extra = role === "candidate"
          ? { role_title: "Staff Nurse", city: f.city, home_state: f.regState,
              reg_state: f.regState, experience_years: Number(f.experience) || 0 }
          : { name: f.hospital || f.fullName, kind: "Hospital",
              city: f.empCity, state: f.empState, contact_name: f.fullName };
        await register({ email: f.email, password: f.password, fullName: f.fullName, role, extra });
        await consumeInvite(f.invite);
      }
      // ensure a live session (works once "Confirm email" is off in Supabase)
      await login({ email: f.email, password: f.password });
      onAuthed();
    } catch (e) {
      setErr(e.message || "Something went wrong. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  };

  const Tab = ({ id, children }) => (
    <button onClick={() => setMode(id)} style={{
      flex: 1, padding: "9px 0", border: "none", cursor: "pointer", fontFamily: "inherit",
      fontSize: 14, fontWeight: 650, borderRadius: 9,
      background: mode === id ? "#fff" : "transparent", color: mode === id ? C.brand : C.faint,
      boxShadow: mode === id ? "0 1px 3px rgba(0,0,0,.08)" : "none",
    }}>{children}</button>
  );
  const RoleBtn = ({ id, children }) => (
    <button onClick={() => setRole(id)} style={{
      flex: 1, padding: "10px 0", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5,
      fontWeight: 600, borderRadius: 10,
      border: `1.5px solid ${role === id ? C.brand : C.line}`,
      background: role === id ? C.brandSoft : "#fff", color: role === id ? C.brand : C.soft,
    }}>{children}</button>
  );

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: C.bg, minHeight: "100vh",
      display: "grid", placeItems: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <div style={{ fontWeight: 750, fontSize: 24, letterSpacing: "-.02em", color: C.ink }}>Corivia</div>
          <div style={{ fontSize: 13, color: C.faint }}>Trusted workforce mobility</div>
        </div>

        <div style={{ background: C.surface, border: `1px solid ${C.line}`, borderRadius: 18, padding: 24 }}>
          <div style={{ display: "flex", gap: 4, background: C.bg, padding: 4, borderRadius: 11, marginBottom: 18 }}>
            <Tab id="register">Create account</Tab>
            <Tab id="login">Log in</Tab>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            {mode === "register" && (
              <>
                <div>
                  <span style={label}>I am a…</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <RoleBtn id="candidate">Nurse / worker</RoleBtn>
                    <RoleBtn id="employer">Hospital / employer</RoleBtn>
                  </div>
                </div>
                <div>
                  <span style={label}>{role === "employer" ? "Your name (HR contact)" : "Full name"}</span>
                  <input style={input} value={f.fullName} onChange={set("fullName")} placeholder="e.g. Priya Nair" />
                </div>
                <div>
                  <span style={label}>Invite code</span>
                  <input style={input} value={f.invite} onChange={set("invite")}
                    placeholder="e.g. CORIVIA-NURSE" />
                </div>
              </>
            )}

            <div>
              <span style={label}>Email</span>
              <input style={input} type="email" value={f.email} onChange={set("email")} placeholder="you@example.com" />
            </div>
            <div>
              <span style={label}>Password</span>
              <input style={input} type="password" value={f.password} onChange={set("password")} placeholder="At least 6 characters" />
            </div>

            {mode === "register" && role === "candidate" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><span style={label}>City</span>
                  <input style={input} value={f.city} onChange={set("city")} placeholder="Kochi" /></div>
                <div><span style={label}>Registered in (state)</span>
                  <select style={input} value={f.regState} onChange={set("regState")}>
                    {["Delhi","Maharashtra","Karnataka","Tamil Nadu","Kerala","Telangana"].map(s => <option key={s}>{s}</option>)}
                  </select></div>
                <div><span style={label}>Experience (yrs)</span>
                  <input style={input} type="number" value={f.experience} onChange={set("experience")} /></div>
              </div>
            )}
            {mode === "register" && role === "employer" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ gridColumn: "1 / -1" }}><span style={label}>Hospital / employer name</span>
                  <input style={input} value={f.hospital} onChange={set("hospital")} placeholder="Sunrise Multispecialty" /></div>
                <div><span style={label}>City</span>
                  <input style={input} value={f.empCity} onChange={set("empCity")} placeholder="New Delhi" /></div>
                <div><span style={label}>State</span>
                  <select style={input} value={f.empState} onChange={set("empState")}>
                    {["Delhi","Maharashtra","Karnataka","Tamil Nadu","Kerala","Telangana"].map(s => <option key={s}>{s}</option>)}
                  </select></div>
              </div>
            )}

            {mode === "login" && (
              <button onClick={async () => {
                  if (!f.email) { setErr("Enter your email first, then click this again."); return; }
                  try { await requestPasswordReset(f.email); setErr(""); setNote("Password reset link sent — check your email."); }
                  catch (e) { setErr(e.message || "Could not send reset email"); }
                }}
                style={{ background: "none", border: "none", color: C.brand, fontSize: 12.5,
                  fontWeight: 600, cursor: "pointer", fontFamily: "inherit", padding: 0,
                  textAlign: "left", alignSelf: "flex-start" }}>Forgot password?</button>
            )}

            {note && <div style={{ fontSize: 13, color: C.brand, background: C.brandSoft,
              padding: "9px 12px", borderRadius: 9 }}>{note}</div>}
            {err && <div style={{ fontSize: 13, color: C.red, background: "#F8E7E3",
              padding: "9px 12px", borderRadius: 9 }}>{err}</div>}

            <button onClick={submit} disabled={busy} style={{
              marginTop: 4, padding: "12px 0", borderRadius: 10, border: "none",
              background: C.brand, color: "#fff", fontWeight: 650, fontSize: 15,
              cursor: busy ? "wait" : "pointer", opacity: busy ? 0.6 : 1, fontFamily: "inherit" }}>
              {busy ? "Please wait…" : mode === "register" ? "Create account" : "Log in"}
            </button>
          </div>
        </div>
        {onBack && (
          <p style={{ textAlign: "center", marginTop: 14 }}>
            <button onClick={onBack} style={{ background: "none", border: "none", color: C.soft,
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              &larr; Back to site
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
