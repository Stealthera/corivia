// src/NotificationBell.jsx — bell with unread badge + dropdown. Via lib/db.js.
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Bell } from "lucide-react";
import { getNotifications, unreadCount, markNotificationsRead } from "./lib/db";

const T = { ink: "#0E1A24", inkSoft: "#46586A", inkFaint: "#8696A6", line: "#E4EAEF",
  brand: "#0C5A56", brandSoft: "#E5F0EF", red: "#B23F2C" };
const FONT = '"Inter", system-ui, sans-serif';

export default function NotificationBell({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const refresh = useCallback(async () => {
    try { setUnread(await unreadCount()); } catch {}
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15000); // poll unread count
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = async () => {
    const next = !open; setOpen(next);
    if (next) {
      try {
        setItems(await getNotifications());
        await markNotificationsRead();
        setUnread(0);
      } catch {}
    }
  };

  const timeAgo = (iso) => {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={toggle} style={{ position: "relative", width: 38, height: 38,
        borderRadius: 10, border: `1px solid ${T.line}`, background: "#fff",
        display: "grid", placeItems: "center", cursor: "pointer" }}>
        <Bell size={18} color={T.inkSoft} />
        {unread > 0 && (
          <span style={{ position: "absolute", top: -5, right: -5, minWidth: 18, height: 18,
            padding: "0 5px", borderRadius: 999, background: T.red, color: "#fff", fontSize: 11,
            fontWeight: 700, display: "grid", placeItems: "center", fontFamily: FONT }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{ position: "absolute", right: 0, top: 46, width: 320, maxHeight: 400,
          overflowY: "auto", background: "#fff", border: `1px solid ${T.line}`, borderRadius: 14,
          boxShadow: "0 12px 30px rgba(0,0,0,.14)", zIndex: 200, fontFamily: FONT }}>
          <div style={{ padding: "13px 16px", borderBottom: `1px solid ${T.line}`,
            fontWeight: 700, fontSize: 14 }}>Notifications</div>
          {items.length === 0 ? (
            <div style={{ padding: 28, textAlign: "center", color: T.inkFaint, fontSize: 13.5 }}>
              Nothing yet.
            </div>
          ) : items.map((n) => (
            <button key={n.id} onClick={() => { if (n.link_tab && onNavigate) onNavigate(n.link_tab); setOpen(false); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "12px 16px",
                border: "none", borderBottom: `1px solid ${T.line}`, background: n.read ? "#fff" : T.brandSoft,
                cursor: n.link_tab ? "pointer" : "default", fontFamily: FONT }}>
              <div style={{ fontSize: 13.5, fontWeight: 650, color: T.ink }}>{n.title}</div>
              {n.body && <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 2 }}>{n.body}</div>}
              <div style={{ fontSize: 11, color: T.inkFaint, marginTop: 3 }}>{timeAgo(n.created_at)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
