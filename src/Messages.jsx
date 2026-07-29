// src/Messages.jsx — shared messaging for candidate and employer. Via lib/db.js only.
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Send, MessageSquare } from "lucide-react";
import { myThreads, threadMessages, sendMessage, myProfileId } from "./lib/db";

const T = { bg: "#F5F7F8", ink: "#0E1A24", inkSoft: "#46586A", inkFaint: "#8696A6",
  line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF", navy: "#10283F" };
const FONT = '"Inter", system-ui, sans-serif';

export default function Messages({ candidateId, employerId, isMobile }) {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [meId, setMeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const endRef = useRef(null);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    try {
      const t = await myThreads({ candidateId, employerId });
      setThreads(t);
      setActive((a) => a || t[0]?.id || null);
      setMeId(await myProfileId());
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [candidateId, employerId]);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  const loadMsgs = useCallback(async () => {
    if (!active) { setMsgs([]); return; }
    try { setMsgs(await threadMessages(active)); } catch (e) { console.error(e); }
  }, [active]);

  useEffect(() => { loadMsgs(); }, [loadMsgs]);

  // light polling so both sides see replies without a refresh
  useEffect(() => {
    if (!active) return;
    const id = setInterval(loadMsgs, 8000);
    return () => clearInterval(id);
  }, [active, loadMsgs]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || !active) return;
    setText("");
    try { await sendMessage(active, body); await loadMsgs(); }
    catch (e) { console.error(e); setText(body); }
  };

  if (loading) return <Note>Loading conversations…</Note>;
  if (threads.length === 0)
    return <Note>{employerId
      ? "No conversations yet. Open one from the Applicants tab to message a candidate."
      : "No messages yet. When a hospital contacts you about an application, it appears here."}</Note>;

  return (
    <div>
      <h2 style={{ fontSize: 25, fontWeight: 740, letterSpacing: "-.02em", margin: "0 0 18px" }}>Messages</h2>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "250px 1fr",
        gap: 16, height: isMobile ? "auto" : 520 }}>
        <div style={{ background: "#fff", border: `1px solid ${T.line}`, borderRadius: 16,
          padding: 8, overflowY: "auto", maxHeight: isMobile ? 200 : "none" }}>
          {threads.map((t) => (
            <button key={t.id} onClick={() => setActive(t.id)} style={{ display: "flex",
              flexDirection: "column", alignItems: "flex-start", width: "100%", textAlign: "left",
              padding: 11, borderRadius: 11, border: "none", cursor: "pointer", marginBottom: 4,
              background: t.id === active ? T.brandSoft : "transparent", fontFamily: FONT }}>
              <span style={{ fontSize: 13.5, fontWeight: 650, color: T.ink }}>{t.counterpart}</span>
              <span style={{ fontSize: 11.5, color: T.inkFaint }}>{t.jobTitle}</span>
            </button>
          ))}
        </div>

        <div style={{ background: "#fff", border: `1px solid ${T.line}`, borderRadius: 16,
          display: "flex", flexDirection: "column", minHeight: 360 }}>
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${T.line}`,
            fontWeight: 680, fontSize: 15, display: "flex", alignItems: "center", gap: 8 }}>
            <MessageSquare size={16} color={T.brand} />
            {threads.find((t) => t.id === active)?.counterpart || ""}
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 18, display: "flex",
            flexDirection: "column", gap: 10, maxHeight: 380 }}>
            {msgs.length === 0 && (
              <div style={{ fontSize: 13.5, color: T.inkFaint, textAlign: "center", marginTop: 20 }}>
                No messages yet — say hello.
              </div>
            )}
            {msgs.map((m) => {
              const mine = m.sender_profile_id === meId;
              return (
                <div key={m.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "78%",
                  background: mine ? T.brand : T.bg, color: mine ? "#fff" : T.ink,
                  padding: "10px 14px", borderRadius: 14, fontSize: 14, lineHeight: 1.45,
                  whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{m.body}</div>
              );
            })}
            <div ref={endRef} />
          </div>
          <div style={{ padding: 14, borderTop: `1px solid ${T.line}`, display: "flex", gap: 10 }}>
            <input value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Write a message…"
              style={{ flex: 1, padding: "10px 12px", borderRadius: 10, fontSize: 14,
                border: `1px solid ${T.line}`, outline: "none", fontFamily: FONT, boxSizing: "border-box" }} />
            <button onClick={send} style={{ background: T.brand, color: "#fff", border: "none",
              borderRadius: 10, padding: "10px 16px", fontWeight: 600, fontSize: 14,
              cursor: "pointer", fontFamily: FONT, display: "inline-flex", alignItems: "center", gap: 7 }}>
              <Send size={16} />Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const Note = ({ children }) => (
  <div style={{ background: "#fff", border: `1px solid ${T.line}`, borderRadius: 16,
    padding: 44, textAlign: "center", fontSize: 14, color: T.inkSoft, fontFamily: FONT }}>{children}</div>
);
