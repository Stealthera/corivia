// src/AdminApp.jsx — owner / operator console.
// All data access goes through lib/db.js. No direct Supabase usage.
import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard, Users, Building2, Briefcase, FileCheck2, ShieldCheck,
  Check, Clock, Lock, LogOut, RefreshCw, HeartHandshake, BadgeCheck, MapPin,
} from "lucide-react";
import {
  adminOverview, adminCandidates, adminEmployers, adminJobs, adminApplications,
  adminSetCandidateStage, adminApproveRegistration, adminSetBackgroundCheck,
  adminSetEmployerVerified, logout,
} from "./lib/db";

const T = {
  bg: "#F5F7F8", surface: "#fff", ink: "#0E1A24", inkSoft: "#46586A",
  inkFaint: "#8696A6", line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF",
  amber: "#C77B22", amberSoft: "#F8ECD9", green: "#1E8E63", greenSoft: "#E0F1E9",
  red: "#B23F2C", redSoft: "#F8E7E3", navy: "#10283F",
};
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const lpa = (n) => `₹${Number(n).toFixed(1)} LPA`;

const STAGE_LABELS = ["Profile", "Aadhaar", "Council", "Background", "Offer", "Joining", "Joined"];

const tone = (k) => ({
  ink: { bg: T.bg, fg: T.inkSoft, bd: T.line },
  brand: { bg: T.brandSoft, fg: T.brand, bd: "#CDE3E1" },
  amber: { bg: T.amberSoft, fg: T.amber, bd: "#ECD7B6" },
  green: { bg: T.greenSoft, fg: T.green, bd: "#BFE3D2" },
  red: { bg: T.redSoft, fg: T.red, bd: "#EDC9C1" },
}[k] || {});

const Badge = ({ children, t = "ink", style }) => {
  const c = tone(t);
  return <span style={{ background: c.bg, color: c.fg, border: `1px solid ${c.bd}`,
    fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 999, whiteSpace: "nowrap",
    display: "inline-flex", alignItems: "center", gap: 5, ...style }}>{children}</span>;
};
const Card = ({ children, style, pad = 20 }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 16, padding: pad, ...style }}>{children}</div>
);
const Btn = ({ children, onClick, variant = "primary", size = "sm", icon: Ic, disabled, style }) => {
  const base = {
    primary: { background: T.brand, color: "#fff", border: `1px solid ${T.brand}` },
    ghost: { background: "transparent", color: T.ink, border: `1px solid ${T.line}` },
    soft: { background: T.brandSoft, color: T.brand, border: "1px solid #CDE3E1" },
  }[variant];
  return <button onClick={disabled ? undefined : onClick} disabled={disabled}
    style={{ ...base, padding: size === "sm" ? "7px 12px" : "10px 16px", borderRadius: 10,
      fontWeight: 600, fontSize: size === "sm" ? 13 : 14, cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.45 : 1, display: "inline-flex", alignItems: "center", gap: 7,
      fontFamily: FONT, ...style }}>{Ic && <Ic size={15} />}{children}</button>;
};
const Avatar = ({ txt, size = 40, bg = T.brand }) => (
  <div style={{ width: size, height: size, borderRadius: 11, background: bg, color: "#fff",
    display: "grid", placeItems: "center", fontWeight: 700, fontSize: size * 0.36, flexShrink: 0 }}>{txt}</div>
);
const Eyebrow = ({ children }) => (
  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: T.inkFaint }}>{children}</div>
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
const MiniStat = ({ label, value, icon: Ic }) => (
  <Card pad={18}>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: T.brandSoft,
        display: "grid", placeItems: "center" }}><Ic size={19} color={T.brand} /></div>
      <div>
        <div style={{ fontSize: 21, fontWeight: 740 }}>{value}</div>
        <div style={{ fontSize: 12.5, color: T.inkFaint }}>{label}</div>
      </div>
    </div>
  </Card>
);
const Empty = ({ title, body }) => (
  <Card style={{ textAlign: "center", padding: 44 }}>
    <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3>
    <p style={{ fontSize: 14, color: T.inkSoft, marginTop: 6 }}>{body}</p>
  </Card>
);

export default function AdminApp({ profile, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({ candidates: 0, employers: 0, jobs: 0, applications: 0 });
  const [cands, setCands] = useState([]);
  const [emps, setEmps] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c, e, j, a] = await Promise.all([
        adminOverview(), adminCandidates(), adminEmployers(), adminJobs(), adminApplications(),
      ]);
      setStats(s); setCands(c); setEmps(e); setJobs(j); setApps(a);
    } catch (err) { flash(err.message || "Could not load"); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (fn, msg) => {
    try { await fn(); await load(); flash(msg); }
    catch (e) { flash(e.message || "Action failed"); }
  };

  const doLogout = async () => { await logout(); onLogout(); };

  const nav = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "verify", label: "Verification queue", icon: ShieldCheck, badge: cands.length || null },
    { key: "employers", label: "Hospitals", icon: Building2, badge: emps.length || null },
    { key: "jobs", label: "All jobs", icon: Briefcase, badge: jobs.length || null },
    { key: "apps", label: "All applications", icon: FileCheck2, badge: apps.length || null },
  ];

  const stageDist = STAGE_LABELS.map((label, i) => ({
    label, count: cands.filter((c) => c.stageIndex === i).length,
  }));
  const maxCount = Math.max(1, ...stageDist.map((s) => s.count));

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: FONT, color: T.ink, background: T.bg }}>
      <aside style={{ width: 250, borderRight: `1px solid ${T.line}`, background: "#fff",
        padding: "22px 16px", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "0 6px" }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: T.navy,
            display: "grid", placeItems: "center" }}><HeartHandshake size={17} color="#fff" /></div>
          <div>
            <div style={{ fontWeight: 750, fontSize: 16, lineHeight: 1 }}>Corivia</div>
            <div style={{ fontSize: 10, color: T.inkFaint, letterSpacing: ".05em" }}>OPERATOR CONSOLE</div>
          </div>
        </div>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 3 }}>
          {nav.map((n) => {
            const on = tab === n.key;
            return (
              <button key={n.key} onClick={() => setTab(n.key)} style={{ display: "flex",
                alignItems: "center", gap: 11, padding: "9px 12px", borderRadius: 10, border: "none",
                cursor: "pointer", fontFamily: FONT, fontSize: 14, fontWeight: on ? 650 : 500,
                textAlign: "left", background: on ? T.brandSoft : "transparent",
                color: on ? T.brand : T.inkSoft, width: "100%" }}>
                <n.icon size={17} />{n.label}
                {n.badge ? <span style={{ marginLeft: "auto", background: T.navy, color: "#fff",
                  fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "1px 7px" }}>{n.badge}</span> : null}
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: "auto", borderTop: `1px solid ${T.line}`, paddingTop: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 6px" }}>
            <Avatar txt="OP" size={36} bg={T.navy} />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 650 }}>{profile?.full_name || "Operator"}</div>
              <div style={{ fontSize: 12, color: T.inkFaint }}>Owner / admin</div>
            </div>
          </div>
          <button onClick={doLogout} style={{ marginTop: 12, display: "flex", alignItems: "center",
            gap: 9, padding: "8px 12px", borderRadius: 10, border: "none", cursor: "pointer",
            fontFamily: FONT, fontSize: 13.5, fontWeight: 600, color: T.inkSoft,
            background: "transparent", width: "100%" }}><LogOut size={16} /> Log out</button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: "26px 30px", maxWidth: 1100 }}>
        {tab === "overview" && (
          <>
            <PageHead title="Operator console" sub="Live state of the India domestic platform."
              right={<Btn variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
              <MiniStat label="Candidates" value={stats.candidates} icon={Users} />
              <MiniStat label="Hospitals" value={stats.employers} icon={Building2} />
              <MiniStat label="Jobs posted" value={stats.jobs} icon={Briefcase} />
              <MiniStat label="Applications" value={stats.applications} icon={FileCheck2} />
            </div>
            <Card style={{ marginTop: 18 }}>
              <Eyebrow>Candidates by pipeline stage</Eyebrow>
              <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 9 }}>
                {stageDist.map((s, i) => (
                  <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 12.5, color: T.inkSoft, width: 90, flexShrink: 0 }}>{s.label}</span>
                    <div style={{ flex: 1, height: 22, background: T.bg, borderRadius: 6, overflow: "hidden" }}>
                      <div style={{ width: `${(s.count / maxCount) * 100}%`, height: "100%",
                        background: i < 4 ? T.brand : T.amber, borderRadius: 6, minWidth: s.count ? 4 : 0 }} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, width: 24, textAlign: "right" }}>{s.count}</span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 14, marginBottom: 0 }}>
                Candidates stall at council registration and background checks — that is the
                friction Corivia exists to clear. Act on them in the verification queue.
              </p>
            </Card>
          </>
        )}

        {tab === "verify" && (
          <>
            <PageHead title="Verification queue"
              sub="Your actions here directly change what each candidate qualifies for."
              right={<Btn variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
            {loading ? <Empty title="Loading…" body="Fetching candidates." />
              : cands.length === 0 ? <Empty title="No candidates yet" body="Registered nurses appear here for verification." />
              : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {cands.map((c) => (
                  <Card key={c.id} pad={18}>
                    <div style={{ display: "flex", gap: 15, alignItems: "flex-start" }}>
                      <Avatar txt={c.photo} size={46} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                          <div>
                            <div style={{ fontSize: 16, fontWeight: 700 }}>{c.name}</div>
                            <div style={{ fontSize: 13, color: T.inkSoft, marginTop: 3,
                              display: "flex", gap: 12, flexWrap: "wrap" }}>
                              <span>{c.role} · {c.exp} yrs</span>
                              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                <MapPin size={13} />{c.city || "—"}</span>
                              <span>{c.reg.state || "—"} reg</span>
                            </div>
                          </div>
                          <Badge t="brand">Stage: {STAGE_LABELS[c.stageIndex] || "—"}</Badge>
                        </div>

                        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                          <Badge t={c.stageIndex >= 2 ? "green" : "ink"}>
                            Aadhaar {c.stageIndex >= 2 ? "verified" : "pending"}</Badge>
                          <Badge t={c.transfer === "approved" ? "green" : c.transfer === "in_review" ? "amber" : "ink"}>
                            Registration {c.transfer === "approved" ? "approved" : c.transfer === "in_review" ? "in review" : "not started"}</Badge>
                          <Badge t={c.bgCheck === "verified" ? "green" : c.bgCheck === "in_progress" ? "amber" : "ink"}>
                            Police {c.bgCheck === "verified" ? "cleared" : c.bgCheck === "in_progress" ? "in progress" : "pending"}</Badge>
                        </div>

                        <div style={{ display: "flex", gap: 9, marginTop: 15, flexWrap: "wrap" }}>
                          <Btn variant="soft" icon={ShieldCheck} disabled={c.stageIndex >= 2}
                            onClick={() => act(() => adminSetCandidateStage(c.id, 2), `Aadhaar verified for ${c.name}`)}>
                            Verify Aadhaar</Btn>
                          <Btn variant="soft" icon={BadgeCheck} disabled={c.transfer === "approved"}
                            onClick={() => act(async () => {
                              await adminApproveRegistration(c.id, c.reg.state);
                              await adminSetCandidateStage(c.id, Math.max(c.stageIndex, 3));
                            }, `Council registration approved for ${c.name}`)}>
                            Approve registration</Btn>
                          <Btn variant="soft" icon={Check} disabled={c.bgCheck === "verified"}
                            onClick={() => act(async () => {
                              await adminSetBackgroundCheck(c.id, "verified");
                              await adminSetCandidateStage(c.id, Math.max(c.stageIndex, 4));
                            }, `Police check cleared for ${c.name}`)}>
                            Clear police check</Btn>
                          {c.bgCheck === "pending" && (
                            <Btn variant="ghost" icon={Clock}
                              onClick={() => act(() => adminSetBackgroundCheck(c.id, "in_progress"), "Marked in progress")}>
                              Mark in progress</Btn>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "employers" && (
          <>
            <PageHead title="Hospitals" sub="Approve employers before they hire."
              right={<Btn variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
            {emps.length === 0 ? <Empty title="No hospitals yet" body="Registered employers appear here." />
              : (
              <Card pad={0}>
                {emps.map((e, i) => (
                  <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 14,
                    padding: "15px 18px", borderBottom: i < emps.length - 1 ? `1px solid ${T.line}` : "none" }}>
                    <Avatar txt={e.logo} size={40} bg={T.navy} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 650 }}>{e.name}</div>
                      <div style={{ fontSize: 12.5, color: T.inkSoft }}>{e.kind} · {e.city} · {e.contact}</div>
                    </div>
                    <Badge t={e.verified ? "green" : "amber"}>{e.verified ? "Verified" : "Unverified"}</Badge>
                    <Btn variant={e.verified ? "ghost" : "soft"}
                      onClick={() => act(() => adminSetEmployerVerified(e.id, !e.verified),
                        e.verified ? "Verification removed" : "Hospital verified")}>
                      {e.verified ? "Revoke" : "Verify"}</Btn>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}

        {tab === "jobs" && (
          <>
            <PageHead title="All jobs" sub="Every role posted across the platform."
              right={<Btn variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
            {jobs.length === 0 ? <Empty title="No jobs yet" body="Roles posted by hospitals appear here." />
              : (
              <Card pad={0}>
                {jobs.map((j, i) => (
                  <div key={j.id} style={{ display: "flex", alignItems: "center", gap: 14,
                    padding: "15px 18px", borderBottom: i < jobs.length - 1 ? `1px solid ${T.line}` : "none" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 650 }}>{j.title}</div>
                      <div style={{ fontSize: 12.5, color: T.inkSoft }}>
                        {j.employerName} · {j.city} · {lpa(j.salaryLpa)} · {j.state} reg · {j.seats} seats</div>
                    </div>
                    <Badge t="brand">{j.spec}</Badge>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}

        {tab === "apps" && (
          <>
            <PageHead title="All applications" sub="The full funnel across every hospital."
              right={<Btn variant="ghost" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
            {apps.length === 0 ? <Empty title="No applications yet" body="Applications appear here as candidates apply." />
              : (
              <Card pad={0}>
                {apps.map((a, i) => {
                  const t = a.status === "hired" ? "green" : a.status === "applied" ? "ink" : "amber";
                  return (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 14,
                      padding: "15px 18px", borderBottom: i < apps.length - 1 ? `1px solid ${T.line}` : "none" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14.5, fontWeight: 650 }}>
                          {a.candidateName} <span style={{ fontWeight: 500, color: T.inkSoft }}>→ {a.jobTitle}</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: T.inkSoft }}>{a.employerName} · {a.jobCity}</div>
                      </div>
                      <Badge t={t}>{a.status}</Badge>
                    </div>
                  );
                })}
              </Card>
            )}
          </>
        )}
      </main>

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
