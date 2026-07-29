// src/App.jsx — fully wired to Supabase through lib/db.js
// No component here imports supabase directly. All data flows via db.js.
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Stethoscope, Building2, ShieldCheck, MapPin, FileCheck2, LayoutDashboard,
  Briefcase, Users, Check, ChevronRight, Lock, Clock, BadgeCheck, LogOut,
  Plus, Send, X, FileText, Bell, Fingerprint, Globe, HeartHandshake, RefreshCw,
  MessageSquare, UserCog, XCircle, Search,
} from "lucide-react";
import {
  getJobs, employerJobs, postJob, applyToJob, myApplications,
  employerApplicants, setApplicationStatus, logout,
  updateCandidateProfile, updateEmployerProfile, withdrawApplication,
  getOrCreateThread,
} from "./lib/db";
import Documents from "./Documents.jsx";
import Messages from "./Messages.jsx";
import NotificationBell from "./NotificationBell.jsx";

/* ── design tokens ─────────────────────────────────────────────────────── */
const T = {
  bg: "#F5F7F8", surface: "#FFFFFF", ink: "#0E1A24", inkSoft: "#46586A",
  inkFaint: "#8696A6", line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF",
  amber: "#C77B22", amberSoft: "#F8ECD9", green: "#1E8E63", greenSoft: "#E0F1E9",
  red: "#B23F2C", redSoft: "#F8E7E3", navy: "#10283F",
};
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const lpa = (n) => `₹${Number(n).toFixed(1)} LPA`;

const STAGES = [
  { key: "profile", label: "Profile", icon: FileText, desc: "Professional profile created" },
  { key: "kyc", label: "Aadhaar verified", icon: ShieldCheck, desc: "Identity confirmed via Aadhaar e-KYC" },
  { key: "council", label: "Council registration", icon: BadgeCheck, desc: "INC + State Nursing Council verified" },
  { key: "bgcheck", label: "Background check", icon: Fingerprint, desc: "Police verification & references" },
  { key: "offer", label: "Job offer", icon: Briefcase, desc: "Matched, interviewed, offer accepted" },
  { key: "joining", label: "Joining", icon: MapPin, desc: "Relocation & joining formalities" },
  { key: "onboard", label: "Joined", icon: Check, desc: "On the floor at the hospital" },
];

const CORRIDORS = [
  { flag: "🇩🇪", to: "Germany", note: "Acute care-worker shortage; active India drives." },
  { flag: "🇦🇪", to: "UAE", note: "Fast visas, large Indian nursing diaspora." },
  { flag: "🇬🇧", to: "UK", note: "NHS & private care recruiting Indian nurses." },
  { flag: "🇦🇺", to: "Australia", note: "Highest pay growth; tighter registration." },
];

const STATUS = {
  applied: { label: "Applied", tone: "ink", note: "Your application has been received." },
  shortlisted: { label: "Shortlisted", tone: "amber", note: "The hospital shortlisted you — expect contact soon." },
  offer: { label: "Offer sent", tone: "amber", note: "You have an offer. Review and respond." },
  hired: { label: "Hired", tone: "green", note: "Confirmed hire. Joining steps unlocked." },
  rejected: { label: "Not selected", tone: "ink", note: "This role has moved on." },
};

/* ── atoms ─────────────────────────────────────────────────────────────── */
const tone = (k) => ({
  ink: { bg: T.bg, fg: T.inkSoft, bd: T.line },
  brand: { bg: T.brandSoft, fg: T.brand, bd: "#CDE3E1" },
  amber: { bg: T.amberSoft, fg: T.amber, bd: "#ECD7B6" },
  green: { bg: T.greenSoft, fg: T.green, bd: "#BFE3D2" },
  red: { bg: T.redSoft, fg: T.red, bd: "#EDC9C1" },
}[k] || {});

function Badge({ children, t = "ink", style }) {
  const c = tone(t);
  return <span style={{ background: c.bg, color: c.fg, border: `1px solid ${c.bd}`,
    fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 999,
    whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 5, ...style }}>{children}</span>;
}

function Btn({ children, onClick, variant = "primary", size = "md", disabled, icon: Ic, style }) {
  const pad = size === "sm" ? "7px 12px" : size === "lg" ? "13px 22px" : "10px 16px";
  const base = {
    primary: { background: T.brand, color: "#fff", border: `1px solid ${T.brand}` },
    dark: { background: T.navy, color: "#fff", border: `1px solid ${T.navy}` },
    ghost: { background: "transparent", color: T.ink, border: `1px solid ${T.line}` },
    soft: { background: T.brandSoft, color: T.brand, border: "1px solid #CDE3E1" },
  }[variant];
  return <button onClick={disabled ? undefined : onClick} disabled={disabled}
    style={{ ...base, padding: pad, borderRadius: 10, fontWeight: 600,
      fontSize: size === "sm" ? 13 : 14, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.45 : 1, display: "inline-flex", alignItems: "center",
      gap: 8, fontFamily: FONT, ...style }}>
    {Ic && <Ic size={size === "sm" ? 15 : 17} />}{children}</button>;
}

const Card = ({ children, style, pad = 20 }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 16, padding: pad, ...style }}>{children}</div>
);
const Avatar = ({ txt, size = 40, bg = T.brand }) => (
  <div style={{ width: size, height: size, borderRadius: 11, background: bg, color: "#fff",
    display: "grid", placeItems: "center", fontWeight: 700, fontSize: size * 0.36, flexShrink: 0 }}>{txt}</div>
);
const Eyebrow = ({ children }) => (
  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: T.inkFaint }}>{children}</div>
);
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: 10, fontSize: 14,
  border: `1px solid ${T.line}`, background: "#fff", color: T.ink, fontFamily: FONT,
  outline: "none", boxSizing: "border-box" };
const Input = (p) => <input {...p} style={{ ...inputStyle, ...p.style }} />;
const Select = ({ children, ...p }) => <select {...p} style={{ ...inputStyle, ...p.style }}>{children}</select>;
const Field = ({ label, children }) => (
  <label style={{ display: "block" }}>
    <div style={{ fontSize: 12.5, fontWeight: 600, color: T.inkSoft, marginBottom: 6 }}>{label}</div>
    {children}
  </label>
);
const PageHead = ({ title, sub, right }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end",
    marginBottom: 22, gap: 16, flexWrap: "wrap" }}>
    <div>
      <h2 style={{ fontSize: 25, fontWeight: 740, letterSpacing: "-.02em", margin: 0 }}>{title}</h2>
      {sub && <p style={{ fontSize: 14, color: T.inkSoft, marginTop: 4, marginBottom: 0 }}>{sub}</p>}
    </div>
    {right}
  </div>
);
const Empty = ({ title, body }) => (
  <Card style={{ textAlign: "center", padding: 48 }}>
    <div style={{ width: 52, height: 52, borderRadius: 13, background: T.bg, margin: "0 auto",
      display: "grid", placeItems: "center" }}><Bell size={24} color={T.inkFaint} /></div>
    <h3 style={{ fontSize: 17.5, fontWeight: 700, marginTop: 14 }}>{title}</h3>
    <p style={{ fontSize: 14, color: T.inkSoft, marginTop: 6, maxWidth: 380, marginInline: "auto" }}>{body}</p>
  </Card>
);
const iconBtn = { width: 34, height: 34, borderRadius: 9, border: `1px solid ${T.line}`,
  background: "#fff", display: "grid", placeItems: "center", cursor: "pointer", color: T.inkSoft };

function Overlay({ children, onClose, width = 540 }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(14,26,36,.4)",
      display: "grid", placeItems: "center", padding: 20, zIndex: 50 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 18,
        padding: 26, width: "100%", maxWidth: width, maxHeight: "88vh", overflowY: "auto" }}>{children}</div>
    </div>
  );
}
const MiniStat = ({ label, value, icon: Ic, onClick }) => (
  <Card pad={18} style={{ cursor: onClick ? "pointer" : "default" }}>
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: T.brandSoft,
        display: "grid", placeItems: "center" }}><Ic size={19} color={T.brand} /></div>
      <div>
        <div style={{ fontSize: 21, fontWeight: 740 }}>{value}</div>
        <div style={{ fontSize: 12.5, color: T.inkFaint }}>{label}</div>
      </div>
    </div>
  </Card>
);

/* ── pipeline spine ────────────────────────────────────────────────────── */
function PipelineSpine({ cand }) {
  return (
    <div>
      {STAGES.map((s, i) => {
        const done = i < cand.stageIndex, active = i === cand.stageIndex;
        const Ic = s.icon;
        return (
          <div key={s.key} style={{ display: "flex", gap: 14 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ width: 32, height: 32, borderRadius: 9,
                background: done ? T.green : active ? T.amber : "#fff",
                border: `2px solid ${done ? T.green : active ? T.amber : T.line}`,
                display: "grid", placeItems: "center",
                color: done || active ? "#fff" : T.inkFaint, flexShrink: 0 }}>
                {done ? <Check size={16} /> : <Ic size={15} />}
              </div>
              {i < STAGES.length - 1 && <div style={{ width: 2, flex: 1, minHeight: 22,
                background: done ? T.green : T.line }} />}
            </div>
            <div style={{ paddingBottom: 18, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontWeight: 650, fontSize: 14, color: active || done ? T.ink : T.inkFaint }}>{s.label}</span>
                {active && <Badge t="amber">In progress</Badge>}
                {done && <Badge t="green">Done</Badge>}
              </div>
              <div style={{ fontSize: 12.5, color: T.inkFaint, marginTop: 2 }}>{s.desc}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── eligibility engine ────────────────────────────────────────────────── */
function eligibility(cand, job) {
  const gaps = [];
  const regOk = cand.reg.state === job.state || cand.transfer === "approved";
  if (job.regReq && !regOk)
    gaps.push({ k: "reg", txt: `${job.state} Nursing Council registration required`,
      fix: cand.transfer === "in_review" ? `Transfer from ${cand.reg.state} in progress`
        : `Registered in ${cand.reg.state || "another state"} — transfer needed` });
  if (job.bgReq && cand.bgCheck !== "verified")
    gaps.push({ k: "bg", txt: "Police verification required",
      fix: cand.bgCheck === "in_progress" ? "Background check in progress" : "Background check not started" });
  if (cand.exp < job.minExp)
    gaps.push({ k: "exp", txt: `${job.minExp}+ years experience required`, fix: `You have ${cand.exp} years` });
  return { ok: gaps.length === 0, gaps, score: Math.max(8, 100 - gaps.length * 26) };
}

/* ── verification dossier ──────────────────────────────────────────────── */
function VerificationDossier({ cand }) {
  const chain = [
    { claim: "Identity (Aadhaar)", source: "UIDAI · Aadhaar e-KYC", method: "OTP + demographic match", status: cand.stageIndex >= 2 ? "verified" : "pending" },
    { claim: "INC registration", source: "Indian Nursing Council · register", method: "Primary-source lookup", status: cand.stageIndex >= 3 ? "verified" : "in_progress" },
    { claim: "State council registration", source: `${cand.reg.state || "State"} Nurses & Midwives Council`, method: "Register lookup", status: cand.transfer === "approved" ? "verified" : "in_progress" },
    { claim: "Background check", source: "Police verification · screening partner", method: "Address + record check", status: cand.bgCheck === "verified" ? "verified" : cand.bgCheck === "in_progress" ? "in_progress" : "pending" },
    { claim: "Experience", source: `${cand.exp} yrs · prior-employer reference`, method: "Direct reference", status: cand.exp > 0 ? "verified" : "pending" },
  ];
  const map = { verified: "green", in_progress: "amber", pending: "ink" };
  const label = { verified: "Verified", in_progress: "In progress", pending: "Pending" };
  const done = chain.filter((c) => c.status === "verified").length;
  return (
    <Card pad={0}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${T.line}`, display: "flex", alignItems: "center", gap: 11 }}>
        <Fingerprint size={19} color={T.brand} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Verification layers</div>
          <div style={{ fontSize: 12.5, color: T.inkFaint }}>Checked at the source. No fee is ever charged to the worker.</div>
        </div>
        <Badge t="brand">{done}/{chain.length} cleared</Badge>
      </div>
      {chain.map((x, i) => (
        <div key={x.claim} style={{ display: "flex", gap: 14, padding: "14px 20px",
          borderBottom: i < chain.length - 1 ? `1px solid ${T.line}` : "none" }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: T.bg,
            display: "grid", placeItems: "center", flexShrink: 0 }}>
            {x.status === "verified" ? <Check size={16} color={T.green} />
              : x.status === "in_progress" ? <Clock size={15} color={T.amber} />
              : <Lock size={14} color={T.inkFaint} />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontSize: 14, fontWeight: 650 }}>{x.claim}</span>
              <Badge t={map[x.status]}>{label[x.status]}</Badge>
            </div>
            <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 3 }}>{x.source}</div>
            <div style={{ fontSize: 11.5, color: T.inkFaint, marginTop: 3 }}>{x.method}</div>
          </div>
        </div>
      ))}
    </Card>
  );
}

/* ── responsive helper ─────────────────────────────────────────────────── */
export function useIsMobile(bp = 860) {
  const [m, setM] = useState(typeof window !== "undefined" ? window.innerWidth < bp : false);
  useEffect(() => {
    const on = () => setM(window.innerWidth < bp);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [bp]);
  return m;
}

/* ── shell ─────────────────────────────────────────────────────────────── */
function Shell({ who, nav, tab, setTab, onLogout, children, accent = T.brand, headerRight }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row",
      minHeight: "100vh", fontFamily: FONT, color: T.ink }}>
      <aside style={{ width: isMobile ? "auto" : 248,
        borderRight: isMobile ? "none" : `1px solid ${T.line}`,
        borderBottom: isMobile ? `1px solid ${T.line}` : "none", background: "#fff",
        padding: isMobile ? "14px 16px" : "22px 16px",
        display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "0 6px" }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: accent,
            display: "grid", placeItems: "center" }}><HeartHandshake size={17} color="#fff" /></div>
          <span style={{ fontWeight: 750, fontSize: 17 }}>Corivia</span>
        </div>
        <div style={{ marginTop: isMobile ? 12 : 22, display: "flex",
          flexDirection: isMobile ? "row" : "column", gap: 3,
          overflowX: isMobile ? "auto" : "visible" }}>
          {nav.map((n) => {
            const on = tab === n.key;
            return (
              <button key={n.key} onClick={() => setTab(n.key)} style={{ display: "flex",
                alignItems: "center", gap: 11, padding: "9px 12px", borderRadius: 10, border: "none",
                cursor: "pointer", fontFamily: FONT, fontSize: 14, fontWeight: on ? 650 : 500,
                textAlign: "left", background: on ? T.brandSoft : "transparent",
                color: on ? accent : T.inkSoft, width: isMobile ? "auto" : "100%",
                whiteSpace: "nowrap", flexShrink: 0 }}>
                <n.icon size={17} />{n.label}
                {n.badge ? <span style={{ marginLeft: "auto", background: accent, color: "#fff",
                  fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "1px 7px" }}>{n.badge}</span> : null}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: isMobile ? 12 : "auto",
          borderTop: `1px solid ${T.line}`, paddingTop: 14,
          display: "flex", justifyContent: "space-between", gap: 10,
          flexDirection: isMobile ? "row" : "column",
          alignItems: isMobile ? "center" : "stretch" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 6px" }}>
            <Avatar txt={who.photo} size={36} bg={accent} />
            <div style={{ overflow: "hidden" }}>
              <div style={{ fontSize: 13.5, fontWeight: 650, whiteSpace: "nowrap",
                overflow: "hidden", textOverflow: "ellipsis" }}>{who.name}</div>
              <div style={{ fontSize: 12, color: T.inkFaint }}>{who.sub}</div>
            </div>
          </div>
          <button onClick={onLogout} style={{ marginTop: isMobile ? 0 : 12, display: "flex",
            alignItems: "center", gap: 9, padding: "8px 12px", borderRadius: 10, border: "none",
            cursor: "pointer", fontFamily: FONT, fontSize: 13.5, fontWeight: 600,
            color: T.inkSoft, background: "transparent", width: isMobile ? "auto" : "100%" }}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: isMobile ? "20px 16px" : "26px 30px",
        maxWidth: 1080, width: "100%", boxSizing: "border-box" }}>
        {headerRight && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>{headerRight}</div>
        )}
        {children}
      </main>
    </div>
  );
}

/* ══ CANDIDATE ══════════════════════════════════════════════════════════ */
function CandidateApp({ me, onLogout, flash }) {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState("overview");
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openJob, setOpenJob] = useState(null);
  const [q, setQ] = useState("");
  const [filterState, setFilterState] = useState("All");
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [j, a] = await Promise.all([getJobs(), myApplications(me.id)]);
      setJobs(j); setApps(a);
    } catch (e) { flash(e.message || "Could not load data"); }
    setLoading(false);
  }, [me.id, flash]);

  useEffect(() => { load(); }, [load]);

  const apply = async (job) => {
    try {
      await applyToJob({ candidateId: me.id, jobId: job.id, employerId: job.employerId });
      setOpenJob(null); await load(); setTab("apps");
      flash("Application sent");
    } catch (e) { flash(e.message || "Could not apply"); }
  };

  const withdraw = async (id) => {
    try { await withdrawApplication(id); await load(); flash("Application withdrawn"); }
    catch (e) { flash(e.message || "Could not withdraw"); }
  };

  const appliedIds = new Set(apps.map((a) => a.jobId));

  const states = useMemo(() => ["All", ...Array.from(new Set(jobs.map((j) => j.state).filter(Boolean)))], [jobs]);
  const visibleJobs = useMemo(() => jobs.filter((job) => {
    if (filterState !== "All" && job.state !== filterState) return false;
    if (eligibleOnly && !eligibility(me, job).ok) return false;
    if (q.trim()) {
      const hay = `${job.title} ${job.employerName} ${job.city} ${job.spec}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  }), [jobs, filterState, eligibleOnly, q, me]);

  const nav = [
    { key: "overview", label: "My journey", icon: LayoutDashboard },
    { key: "jobs", label: "Jobs for me", icon: Briefcase, badge: jobs.length || null },
    { key: "apps", label: "Applications", icon: FileCheck2, badge: apps.length || null },
    { key: "docs", label: "Documents", icon: FileText },
    { key: "messages", label: "Messages", icon: MessageSquare },
    { key: "trust", label: "Trust file", icon: ShieldCheck },
    { key: "profile", label: "My profile", icon: UserCog },
    { key: "global", label: "Go global", icon: Globe },
  ];

  return (
    <Shell who={{ name: me.name, sub: me.role, photo: me.photo }} nav={nav} tab={tab}
      setTab={setTab} onLogout={onLogout}
      headerRight={<NotificationBell onNavigate={setTab} />}>
      {tab === "overview" && (
        <>
          <PageHead title={`Welcome, ${me.name.split(" ")[0]}`}
            sub="Your route to a verified nursing placement in India."
            right={<Btn size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.4fr 1fr", gap: 18 }}>
            <Card>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
                <Eyebrow>Placement pipeline</Eyebrow>
                <Badge t="brand">{Math.round((me.stageIndex / (STAGES.length - 1)) * 100)}% to joining</Badge>
              </div>
              <PipelineSpine cand={me} />
            </Card>
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <Card>
                <Eyebrow>State council registration</Eyebrow>
                <div style={{ marginTop: 10 }}>
                  <Badge t={me.transfer === "approved" ? "green" : me.transfer === "in_review" ? "amber" : "ink"}>
                    {me.transfer === "approved" ? `Registered in ${me.reg.state}`
                      : me.transfer === "in_review" ? `Transfer to ${me.transferTo} in review`
                      : `Registered in ${me.reg.state || "—"}`}
                  </Badge>
                </div>
                <p style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 10 }}>
                  To work in another state your registration must transfer to that State Nursing Council. Corivia files it for you.
                </p>
              </Card>
              <MiniStat label="Open applications" value={apps.length} icon={FileCheck2} onClick={() => setTab("apps")} />
            </div>
          </div>
        </>
      )}

      {tab === "jobs" && (
        <>
          <PageHead title="Jobs for you" sub="Live roles posted by hospitals — ranked by what you qualify for."
            right={<Btn size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
          {!loading && jobs.length > 0 && (
            <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 220px", minWidth: 180 }}>
                <Search size={15} color={T.inkFaint} style={{ position: "absolute", left: 11, top: 11 }} />
                <Input value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder="Search title, hospital, city…" style={{ paddingLeft: 32 }} />
              </div>
              <Select value={filterState} onChange={(e) => setFilterState(e.target.value)} style={{ width: "auto" }}>
                {states.map((st) => <option key={st}>{st}</option>)}
              </Select>
              <button onClick={() => setEligibleOnly((v) => !v)} style={{ display: "inline-flex",
                alignItems: "center", gap: 6, padding: "9px 13px", borderRadius: 10, cursor: "pointer",
                fontFamily: FONT, fontSize: 13, fontWeight: 600,
                border: `1px solid ${eligibleOnly ? T.brand : T.line}`,
                background: eligibleOnly ? T.brandSoft : "#fff", color: eligibleOnly ? T.brand : T.inkSoft }}>
                <Check size={14} /> Eligible only
              </button>
            </div>
          )}
          {loading ? <Empty title="Loading roles…" body="Fetching live jobs from the database." />
            : jobs.length === 0 ? <Empty title="No roles posted yet"
                body="When a hospital posts a role it appears here instantly." />
            : visibleJobs.length === 0 ? <Empty title="No roles match"
                body="Try clearing the search or filters." />
            : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {visibleJobs.map((job) => {
                const el = eligibility(me, job);
                const done = appliedIds.has(job.id);
                return (
                  <Card key={job.id} pad={18}>
                    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                      <Avatar txt={job.logo} size={46} bg={T.navy} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                          <div>
                            <div style={{ fontSize: 16.5, fontWeight: 700 }}>{job.title}</div>
                            <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 2, display: "flex", gap: 12, flexWrap: "wrap" }}>
                              <span>{job.employerName}</span>
                              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={13} />{job.city}</span>
                              <span style={{ fontWeight: 600, color: T.ink }}>{lpa(job.salaryLpa)}</span>
                            </div>
                          </div>
                          {done ? <Badge t="green"><Check size={13} />Applied</Badge>
                            : el.ok ? <Badge t="green"><Check size={13} />Eligible</Badge>
                            : <Badge t="amber"><Clock size={13} />{el.gaps.length} to clear</Badge>}
                        </div>
                        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                          <Badge>{job.state} registration</Badge>
                          <Badge>{job.minExp}+ yrs</Badge>
                          <Badge>{job.spec}</Badge>
                          <Badge>{job.seats} seats</Badge>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                      <Btn size="sm" variant="ghost" icon={ChevronRight} onClick={() => setOpenJob(job)}>
                        View & check eligibility</Btn>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "apps" && (
        <>
          <PageHead title="Your applications" sub="Live status — updated the moment a hospital acts."
            right={<Btn size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
          {apps.length === 0 ? <Empty title="No applications yet" body="Find a role under “Jobs for me” and apply." />
            : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {apps.map((a) => {
                const st = STATUS[a.status] || STATUS.applied;
                return (
                  <Card key={a.id} pad={18}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <Avatar txt={a.logo} size={42} bg={T.navy} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15.5, fontWeight: 680 }}>{a.jobTitle}</div>
                        <div style={{ fontSize: 13, color: T.inkSoft }}>{a.employerName} · {a.jobCity}</div>
                      </div>
                      <Badge t={st.tone}>{st.label}</Badge>
                    </div>
                    <div style={{ marginTop: 12, padding: "10px 13px", borderRadius: 10,
                      background: tone(st.tone).bg, fontSize: 13, color: T.inkSoft }}>{st.note}</div>
                    {(a.status === "applied" || a.status === "shortlisted") && (
                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
                        <Btn size="sm" variant="ghost" onClick={() => withdraw(a.id)}>Withdraw application</Btn>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "docs" && <Documents candidateId={me.id} />}

      {tab === "messages" && <Messages candidateId={me.id} isMobile={isMobile} />}

      {tab === "profile" && <CandidateProfile me={me} flash={flash} />}

      {tab === "trust" && (
        <>
          <PageHead title="Your trust file" sub="What a hospital sees — every claim, checked at the source." />
          <VerificationDossier cand={me} />
        </>
      )}

      {tab === "global" && (
        <>
          <PageHead title="Go global" sub="V2 — the same verified profile, carried abroad." />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {CORRIDORS.map((c) => (
              <Card key={c.to} pad={16}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 14.5 }}>🇮🇳 {c.flag} India → {c.to}</span>
                  <Badge><Lock size={11} /> Coming soon</Badge>
                </div>
                <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 9 }}>{c.note}</div>
              </Card>
            ))}
          </div>
        </>
      )}

      {openJob && (
        <Overlay onClose={() => setOpenJob(null)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 19, fontWeight: 720 }}>{openJob.title}</div>
              <div style={{ fontSize: 13.5, color: T.inkSoft }}>{openJob.employerName} · {openJob.city}</div>
            </div>
            <button onClick={() => setOpenJob(null)} style={iconBtn}><X size={18} /></button>
          </div>
          {(() => {
            const el = eligibility(me, openJob);
            return (
              <div style={{ marginTop: 20, padding: 16, borderRadius: 12,
                background: el.ok ? T.greenSoft : T.amberSoft,
                border: `1px solid ${el.ok ? tone("green").bd : tone("amber").bd}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, fontWeight: 700,
                  color: el.ok ? T.green : T.amber, fontSize: 14.5 }}>
                  {el.ok ? <Check size={18} /> : <Clock size={18} />}
                  {el.ok ? "You qualify for this role today" : "Almost there — what's left"}
                </div>
                {!el.ok && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                    {el.gaps.map((g) => (
                      <div key={g.k} style={{ display: "flex", gap: 10 }}>
                        <Lock size={16} color={T.amber} style={{ marginTop: 1, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{g.txt}</div>
                          <div style={{ fontSize: 12.5, color: T.inkSoft }}>{g.fix}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
          <p style={{ fontSize: 13.5, color: T.inkSoft, lineHeight: 1.55, marginTop: 18 }}>
            You can apply now even with open checks — Corivia advances registration and police
            verification in parallel while the hospital reviews you.
          </p>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <Btn size="lg" icon={Send} disabled={appliedIds.has(openJob.id)} onClick={() => apply(openJob)}>
              {appliedIds.has(openJob.id) ? "Already applied" : "Apply with my verified profile"}
            </Btn>
            <Btn variant="ghost" size="lg" onClick={() => setOpenJob(null)}>Not now</Btn>
          </div>
        </Overlay>
      )}
    </Shell>
  );
}

/* ══ EMPLOYER ═══════════════════════════════════════════════════════════ */
function EmployerApp({ emp, onLogout, flash }) {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState("overview");
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [dossier, setDossier] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [j, a] = await Promise.all([employerJobs(emp.id), employerApplicants(emp.id)]);
      setJobs(j); setApplicants(a);
    } catch (e) { flash(e.message || "Could not load data"); }
    setLoading(false);
  }, [emp.id, flash]);

  useEffect(() => { load(); }, [load]);

  const submitJob = async () => {
    if (!form.title.trim()) { flash("Give the role a title first"); return; }
    try {
      await postJob(emp.id, { ...form, salaryLpa: Number(form.salaryLpa),
        minExp: Number(form.minExp), seats: Number(form.seats) });
      setForm(null); await load();
      flash("Role posted — it is now live for candidates");
    } catch (e) { flash(e.message || "Could not post role"); }
  };

  const move = async (appId, status) => {
    try { await setApplicationStatus(appId, status); await load();
      flash(status === "shortlisted" ? "Candidate shortlisted" : `Status set to ${status}`);
    } catch (e) { flash(e.message || "Could not update status"); }
  };

  const openChat = async (a) => {
    try {
      await getOrCreateThread({ employerId: emp.id, candidateId: a.candidate.id, jobId: a.job.id });
      setTab("messages"); flash(`Conversation opened with ${a.candidate.name}`);
    } catch (e) { flash(e.message || "Could not open conversation"); }
  };

  const blank = { title: "", city: emp.city, state: emp.state || "Delhi",
    salaryLpa: 4, minExp: 2, spec: "Geriatrics", seats: 1 };
  const nav = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "jobs", label: "Job posts", icon: Briefcase, badge: jobs.length || null },
    { key: "applicants", label: "Applicants", icon: Users, badge: applicants.length || null },
    { key: "messages", label: "Messages", icon: MessageSquare },
    { key: "profile", label: "Hospital profile", icon: UserCog },
  ];

  return (
    <Shell accent={T.navy} who={{ name: emp.contact || emp.name, sub: emp.name, photo: emp.logo }}
      nav={nav} tab={tab} setTab={setTab} onLogout={onLogout}
      headerRight={<NotificationBell onNavigate={setTab} />}>
      {tab === "overview" && (
        <>
          <PageHead title={emp.name} sub={`${emp.kind} · ${emp.city}`}
            right={<div style={{ display: "flex", gap: 8 }}>
              <Badge t="green"><BadgeCheck size={14} />Verified employer</Badge>
              <Btn size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>
            </div>} />
          <div style={{ display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(3,1fr)", gap: 16 }}>
            <MiniStat label="Open roles" value={jobs.length} icon={Briefcase} onClick={() => setTab("jobs")} />
            <MiniStat label="Applicants" value={applicants.length} icon={Users} onClick={() => setTab("applicants")} />
            <MiniStat label="Shortlisted"
              value={applicants.filter((a) => a.status === "shortlisted").length} icon={Check} />
          </div>
          <Card style={{ marginTop: 18 }}>
            <Eyebrow>Why Corivia candidates join faster</Eyebrow>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginTop: 14 }}>
              {[{ i: ShieldCheck, t: "Verified to Indian standards", d: "Aadhaar e-KYC plus INC and State Council checks." },
                { i: Fingerprint, t: "Police-verified upfront", d: "Background cleared before you ever see a profile." },
                { i: MapPin, t: "Interstate registration handled", d: "We file the State Council transfer." }].map((x) => (
                <div key={x.t} style={{ display: "flex", gap: 11 }}>
                  <x.i size={20} color={T.brand} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 650 }}>{x.t}</div>
                    <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 2 }}>{x.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {tab === "jobs" && (
        <>
          <PageHead title="Job posts" sub="Post a role — it goes live to candidates immediately."
            right={!form && <Btn icon={Plus} onClick={() => setForm(blank)}>Post a role</Btn>} />
          {form && (
            <Card style={{ marginBottom: 18 }}>
              <Eyebrow>New role</Eyebrow>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <Field label="Role title">
                    <Input value={form.title} placeholder="e.g. Staff Nurse — Geriatrics"
                      onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </Field>
                </div>
                <Field label="City"><Input value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
                <Field label="State (registration required)">
                  <Select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
                    {["Delhi","Maharashtra","Karnataka","Tamil Nadu","Telangana","Kerala","Gujarat"].map((s) => <option key={s}>{s}</option>)}
                  </Select></Field>
                <Field label="Annual CTC (₹ LPA)"><Input type="number" step="0.1" value={form.salaryLpa}
                  onChange={(e) => setForm({ ...form, salaryLpa: e.target.value })} /></Field>
                <Field label="Min. experience (yrs)"><Input type="number" value={form.minExp}
                  onChange={(e) => setForm({ ...form, minExp: e.target.value })} /></Field>
                <Field label="Specialty">
                  <Select value={form.spec} onChange={(e) => setForm({ ...form, spec: e.target.value })}>
                    {["Geriatrics","Critical Care","General","Paediatrics","Operation Theatre"].map((s) => <option key={s}>{s}</option>)}
                  </Select></Field>
                <Field label="Seats"><Input type="number" value={form.seats}
                  onChange={(e) => setForm({ ...form, seats: e.target.value })} /></Field>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                <Btn onClick={submitJob} icon={Check}>Post role</Btn>
                <Btn variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
              </div>
            </Card>
          )}
          {loading ? <Empty title="Loading…" body="Fetching your roles." />
            : jobs.length === 0 && !form ? <Empty title="No roles posted yet" body="Click “Post a role” to publish your first opening." />
            : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {jobs.map((j) => {
                const count = applicants.filter((a) => a.job.id === j.id).length;
                return (
                  <Card key={j.id} pad={18} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15.5, fontWeight: 680 }}>{j.title}</div>
                      <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 2 }}>
                        {j.city} · {lpa(j.salaryLpa)} · {j.state} reg · {j.minExp}+ yrs · {j.seats} seats</div>
                    </div>
                    <Badge t={count ? "brand" : "ink"}>{count} applicant{count !== 1 ? "s" : ""}</Badge>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "messages" && <Messages employerId={emp.id} isMobile={isMobile} />}

      {tab === "profile" && <EmployerProfile emp={emp} flash={flash} />}

      {tab === "applicants" && (
        <>
          <PageHead title="Applicants" sub="Real candidates who applied to your roles."
            right={<Btn size="sm" variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
          {dossier && (
            <Overlay onClose={() => setDossier(null)} width={560}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <span style={{ fontSize: 18, fontWeight: 720 }}>How we verified {dossier.name}</span>
                <button onClick={() => setDossier(null)} style={iconBtn}><X size={18} /></button>
              </div>
              <VerificationDossier cand={dossier} />
              <div style={{ marginTop: 20 }}>
                <Documents candidateId={dossier.id} readOnly
                  title="Submitted documents"
                  sub="Uploaded by the candidate and shared with you because they applied to your role." />
              </div>
            </Overlay>
          )}
          {applicants.length === 0 ? <Empty title="No applicants yet"
            body="Post a role, then candidates who apply will appear here in real time." />
            : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {applicants.map((a) => {
                const el = eligibility(a.candidate, a.job);
                const st = STATUS[a.status] || STATUS.applied;
                return (
                  <Card key={a.id} pad={18}>
                    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                      <Avatar txt={a.candidate.photo} size={48} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                          <div>
                            <div style={{ fontSize: 16, fontWeight: 700 }}>{a.candidate.name}
                              <span style={{ fontSize: 13.5, fontWeight: 500, color: T.inkSoft }}> · {a.job.title}</span>
                            </div>
                            <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 3, display: "flex", gap: 12, flexWrap: "wrap" }}>
                              <span>{a.candidate.exp} yrs · {a.candidate.spec}</span>
                              <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={13} />{a.candidate.city}</span>
                              <span>{a.candidate.reg.state} reg</span>
                            </div>
                          </div>
                          <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
                            <div style={{ width: 54, height: 54, borderRadius: "50%",
                              background: `conic-gradient(${el.score >= 80 ? T.green : el.score >= 50 ? T.amber : T.red} ${el.score * 3.6}deg, ${T.bg} 0deg)`,
                              display: "grid", placeItems: "center" }}>
                              <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#fff",
                                display: "grid", placeItems: "center", fontWeight: 740, fontSize: 15,
                                color: el.score >= 80 ? T.green : el.score >= 50 ? T.amber : T.red }}>{Math.round(el.score)}</div>
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase",
                              color: T.inkFaint, marginTop: 4 }}>Readiness</div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 9, marginTop: 16, flexWrap: "wrap",
                          justifyContent: "space-between", alignItems: "center" }}>
                          <Badge t={st.tone}>{st.label}</Badge>
                          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                            <Btn size="sm" variant="ghost" icon={Fingerprint}
                              onClick={() => setDossier(a.candidate)}>Verification</Btn>
                            <Btn size="sm" variant="ghost" icon={MessageSquare}
                              onClick={() => openChat(a)}>Message</Btn>
                            {a.status === "applied" && (
                              <Btn size="sm" variant="soft" onClick={() => move(a.id, "shortlisted")}>Shortlist</Btn>
                            )}
                            {a.status === "shortlisted" && (
                              <Btn size="sm" variant="soft" onClick={() => move(a.id, "offer")}>Send offer</Btn>
                            )}
                            {a.status === "offer" && (
                              <Btn size="sm" onClick={() => move(a.id, "hired")}>Confirm hire</Btn>
                            )}
                            {a.status !== "hired" && a.status !== "rejected" && (
                              <Btn size="sm" variant="ghost" icon={XCircle}
                                onClick={() => move(a.id, "rejected")}>Reject</Btn>
                            )}
                            {a.status === "hired" && <Badge t="green"><Check size={13} />Hired</Badge>}
                            {a.status === "rejected" && <Badge>Not selected</Badge>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </Shell>
  );
}


/* ══ PROFILE EDITORS ════════════════════════════════════════════════════ */
function CandidateProfile({ me, flash }) {
  const [f, setF] = useState({ role: me.role, city: me.city, regState: me.reg.state,
    exp: me.exp, spec: me.spec });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await updateCandidateProfile(me.id, f);
      flash("Profile saved — reload to see it everywhere");
    } catch (e) { flash(e.message || "Could not save"); }
    setBusy(false);
  };
  return (
    <>
      <PageHead title="My profile" sub="Keep this accurate — hospitals match on it." />
      <Card style={{ maxWidth: 620 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <Field label="Job title"><Input value={f.role}
              onChange={(e) => setF({ ...f, role: e.target.value })} /></Field>
          </div>
          <Field label="City"><Input value={f.city}
            onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          <Field label="Registered state">
            <Select value={f.regState} onChange={(e) => setF({ ...f, regState: e.target.value })}>
              {["Delhi","Maharashtra","Karnataka","Tamil Nadu","Telangana","Kerala","Gujarat"].map((x) => <option key={x}>{x}</option>)}
            </Select></Field>
          <Field label="Experience (years)"><Input type="number" value={f.exp}
            onChange={(e) => setF({ ...f, exp: e.target.value })} /></Field>
          <Field label="Specialty">
            <Select value={f.spec} onChange={(e) => setF({ ...f, spec: e.target.value })}>
              {["Geriatrics","Critical Care","General","Paediatrics","Operation Theatre"].map((x) => <option key={x}>{x}</option>)}
            </Select></Field>
        </div>
        <Btn onClick={save} disabled={busy} icon={Check} style={{ marginTop: 18 }}>
          {busy ? "Saving…" : "Save changes"}</Btn>
      </Card>
    </>
  );
}

function EmployerProfile({ emp, flash }) {
  const [f, setF] = useState({ name: emp.name, kind: emp.kind, city: emp.city,
    state: emp.state, contact: emp.contact });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await updateEmployerProfile(emp.id, f);
      flash("Hospital profile saved — reload to see it everywhere");
    } catch (e) { flash(e.message || "Could not save"); }
    setBusy(false);
  };
  return (
    <>
      <PageHead title="Hospital profile" sub="Candidates see this on every role you post." />
      <Card style={{ maxWidth: 620 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <Field label="Hospital name"><Input value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          </div>
          <Field label="Type"><Input value={f.kind}
            onChange={(e) => setF({ ...f, kind: e.target.value })} /></Field>
          <Field label="HR contact"><Input value={f.contact}
            onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
          <Field label="City"><Input value={f.city}
            onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          <Field label="State">
            <Select value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>
              {["Delhi","Maharashtra","Karnataka","Tamil Nadu","Telangana","Kerala","Gujarat"].map((x) => <option key={x}>{x}</option>)}
            </Select></Field>
        </div>
        <Btn onClick={save} disabled={busy} icon={Check} style={{ marginTop: 18 }}>
          {busy ? "Saving…" : "Save changes"}</Btn>
      </Card>
    </>
  );
}

/* ══ ROOT ═══════════════════════════════════════════════════════════════ */
export default function App({ authProfile, candidate, employer, onLogout }) {
  const [toast, setToast] = useState(null);
  const flash = useCallback((m) => { setToast(m); setTimeout(() => setToast(null), 3000); }, []);

  const doLogout = async () => { await logout(); onLogout(); };

  let body;
  if (authProfile?.role === "employer" && employer) {
    body = <EmployerApp emp={employer} onLogout={doLogout} flash={flash} />;
  } else if (authProfile?.role === "candidate" && candidate) {
    body = <CandidateApp me={candidate} onLogout={doLogout} flash={flash} />;
  } else {
    body = (
      <div style={{ fontFamily: FONT, minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <Card style={{ maxWidth: 460, textAlign: "center" }}>
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>Profile incomplete</h3>
          <p style={{ fontSize: 14, color: T.inkSoft, marginTop: 8 }}>
            Your login worked, but no {authProfile?.role === "employer" ? "employer" : "candidate"} record
            is linked to it. This happens if registration was interrupted. Log out and register again.
          </p>
          <Btn onClick={doLogout} style={{ marginTop: 16 }} icon={LogOut}>Log out</Btn>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: FONT, background: T.bg, color: T.ink, minHeight: "100vh" }}>
      {body}
      {toast && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: T.navy, color: "#fff", padding: "12px 20px", borderRadius: 12, fontSize: 14,
          fontWeight: 600, display: "flex", alignItems: "center", gap: 9, zIndex: 100 }}>
          <Check size={17} color={T.green} />{toast}
        </div>
      )}
    </div>
  );
}
