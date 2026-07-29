// src/Landing.jsx — public marketing front door. No database access.
import React from "react";
import {
  HeartHandshake, Stethoscope, Building2, ShieldCheck, Fingerprint,
  ScrollText, MapPin, BadgeCheck, Briefcase, Check, FileText, ChevronRight,
  ArrowRight, Lock,
} from "lucide-react";

const T = {
  bg: "#F5F7F8", surface: "#fff", ink: "#0E1A24", inkSoft: "#46586A",
  inkFaint: "#8696A6", line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF", navy: "#10283F",
};
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const STEPS = [
  { icon: FileText, label: "Profile" },
  { icon: ShieldCheck, label: "Aadhaar verified" },
  { icon: BadgeCheck, label: "Council registration" },
  { icon: Fingerprint, label: "Background check" },
  { icon: Briefcase, label: "Job offer" },
  { icon: MapPin, label: "Joining" },
  { icon: Check, label: "Joined" },
];

const CORRIDORS = [
  { flag: "🇩🇪", to: "Germany", note: "Acute care-worker shortage; active India drives." },
  { flag: "🇦🇪", to: "UAE", note: "Fast visas, large Indian nursing diaspora." },
  { flag: "🇬🇧", to: "UK", note: "NHS & private care recruiting Indian nurses." },
  { flag: "🇦🇺", to: "Australia", note: "Highest pay growth; tighter registration." },
];

const Card = ({ children, style, pad = 20 }) => (
  <div style={{ background: T.surface, border: `1px solid ${T.line}`, borderRadius: 16, padding: pad, ...style }}>{children}</div>
);
const Badge = ({ children, style }) => (
  <span style={{ background: T.brandSoft, color: T.brand, border: "1px solid #CDE3E1",
    fontSize: 12, fontWeight: 600, padding: "4px 11px", borderRadius: 999,
    display: "inline-flex", alignItems: "center", gap: 6, ...style }}>{children}</span>
);
const Btn = ({ children, onClick, variant = "primary", size = "md", icon: Ic, style }) => {
  const base = {
    primary: { background: T.brand, color: "#fff", border: `1px solid ${T.brand}` },
    dark: { background: T.navy, color: "#fff", border: `1px solid ${T.navy}` },
    ghost: { background: "transparent", color: T.ink, border: `1px solid ${T.line}` },
  }[variant];
  return <button onClick={onClick} style={{ ...base, padding: size === "lg" ? "13px 22px" : "10px 16px",
    borderRadius: 10, fontWeight: 600, fontSize: size === "lg" ? 15 : 14, cursor: "pointer",
    display: "inline-flex", alignItems: "center", gap: 8, fontFamily: FONT, ...style }}>
    {children}{Ic && <Ic size={17} />}</button>;
};

export default function Landing({ onStart }) {
  // onStart(mode, role) -> opens the Auth screen pre-set
  return (
    <div style={{ fontFamily: FONT, background: T.bg, color: T.ink, minHeight: "100vh" }}>
      {/* nav */}
      <header style={{ borderBottom: `1px solid ${T.line}`, background: "#fff", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "14px 24px",
          display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: T.brand,
              display: "grid", placeItems: "center" }}><HeartHandshake size={19} color="#fff" /></div>
            <div>
              <div style={{ fontWeight: 750, fontSize: 18, lineHeight: 1 }}>Corivia</div>
              <div style={{ fontSize: 10, color: T.inkFaint, letterSpacing: ".05em" }}>TRUSTED WORKFORCE MOBILITY</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Btn variant="ghost" onClick={() => onStart("login")}>Log in</Btn>
            <Btn onClick={() => onStart("register", "candidate")}>Get started</Btn>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "0 24px 64px" }}>
        {/* hero */}
        <section style={{ paddingTop: 56, maxWidth: 740 }}>
          <Badge>🇮🇳 Built for India · nationwide nurse placement</Badge>
          <h1 style={{ fontSize: 46, lineHeight: 1.08, fontWeight: 760, letterSpacing: "-.025em", margin: "18px 0 0" }}>
            Hiring a nurse in India still runs on unverified CVs.<br />
            <span style={{ color: T.brand }}>We made trust the default.</span>
          </h1>
          <p style={{ fontSize: 17, color: T.inkSoft, lineHeight: 1.55, marginTop: 18, maxWidth: 640 }}>
            Corivia verifies every nurse to Indian standards — Aadhaar, INC and State Nursing
            Council registration, police checks — and places them anywhere in the country.
            When you move states, we handle the registration transfer.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 26, flexWrap: "wrap" }}>
            <Btn size="lg" icon={ArrowRight} onClick={() => onStart("register", "candidate")}>
              I'm a nurse — find work</Btn>
            <Btn size="lg" variant="dark" icon={ArrowRight} onClick={() => onStart("register", "employer")}>
              I'm hiring — post a role</Btn>
          </div>
        </section>

        {/* pipeline strip */}
        <section style={{ marginTop: 46 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em",
            textTransform: "uppercase", color: T.inkFaint, marginBottom: 14 }}>How placement works</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {STEPS.map((s, i) => (
              <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#fff",
                  border: `1px solid ${T.line}`, borderRadius: 999, padding: "8px 14px" }}>
                  <s.icon size={15} color={T.brand} />
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{s.label}</span>
                </div>
                {i < STEPS.length - 1 && <ChevronRight size={15} color={T.inkFaint} />}
              </div>
            ))}
          </div>
        </section>

        {/* trust */}
        <section style={{ marginTop: 46, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
          {[{ i: ShieldCheck, t: "Verified to Indian standards", d: "Aadhaar e-KYC plus INC and State Nursing Council register checks." },
            { i: Fingerprint, t: "Police-verified & reference-checked", d: "Background cleared before a hospital ever sees a profile." },
            { i: ScrollText, t: "No fee to the worker", d: "Hospitals pay on a confirmed hire. Placement rates are published." }].map((x) => (
            <Card key={x.t} pad={18} style={{ display: "flex", gap: 12 }}>
              <x.i size={20} color={T.brand} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 650 }}>{x.t}</div>
                <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 3, lineHeight: 1.45 }}>{x.d}</div>
              </div>
            </Card>
          ))}
        </section>

        {/* two audiences */}
        <section style={{ marginTop: 46, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          <Card pad={26} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: T.brand,
              display: "grid", placeItems: "center" }}><Stethoscope size={24} color="#fff" /></div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em",
                textTransform: "uppercase", color: T.inkFaint }}>For nurses & healthcare workers</div>
              <h3 style={{ fontSize: 21, fontWeight: 700, margin: "6px 0 8px" }}>Get verified once. Get placed anywhere in India.</h3>
              <p style={{ fontSize: 14.5, color: T.inkSoft, lineHeight: 1.5, margin: 0 }}>
                One verified profile, roles you actually qualify for, and we handle interstate
                registration, police checks and joining.
              </p>
            </div>
            <Btn icon={ArrowRight} style={{ alignSelf: "flex-start" }}
              onClick={() => onStart("register", "candidate")}>Create nurse account</Btn>
          </Card>
          <Card pad={26} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: T.navy,
              display: "grid", placeItems: "center" }}><Building2 size={24} color="#fff" /></div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em",
                textTransform: "uppercase", color: T.inkFaint }}>For hospitals & care homes</div>
              <h3 style={{ fontSize: 21, fontWeight: 700, margin: "6px 0 8px" }}>Hire council-registered, police-verified nurses</h3>
              <p style={{ fontSize: 14.5, color: T.inkSoft, lineHeight: 1.5, margin: 0 }}>
                Post a role, see candidates ranked by real readiness, shortlist and hire —
                with verification done before they reach you.
              </p>
            </div>
            <Btn variant="dark" icon={ArrowRight} style={{ alignSelf: "flex-start" }}
              onClick={() => onStart("register", "employer")}>Create hospital account</Btn>
          </Card>
        </section>

        {/* V2 corridors */}
        <section style={{ marginTop: 46 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ background: "#F8ECD9", color: "#C77B22", border: "1px solid #ECD7B6",
              fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999,
              display: "inline-flex", alignItems: "center", gap: 5 }}><Lock size={11} /> V2</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>India first. Then the world.</div>
              <div style={{ fontSize: 13, color: T.inkSoft }}>
                Verified at home, the same rails carry you abroad. These corridors open next.</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {CORRIDORS.map((c) => (
              <Card key={c.to} pad={16}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 14.5 }}>🇮🇳 {c.flag} India → {c.to}</span>
                  <span style={{ background: T.bg, color: T.inkSoft, border: `1px solid ${T.line}`,
                    fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 999,
                    display: "inline-flex", alignItems: "center", gap: 5 }}><Lock size={11} />Coming soon</span>
                </div>
                <div style={{ fontSize: 12.5, color: T.inkSoft, marginTop: 9 }}>{c.note}</div>
              </Card>
            ))}
          </div>
        </section>

        {/* closing CTA */}
        <section style={{ marginTop: 52 }}>
          <Card pad={32} style={{ textAlign: "center", background: T.navy, border: "none", color: "#fff" }}>
            <h3 style={{ fontSize: 25, fontWeight: 740, letterSpacing: "-.02em", margin: 0 }}>
              Ready to get started?</h3>
            <p style={{ fontSize: 15, color: "#B7C6D3", marginTop: 10, maxWidth: 480, marginInline: "auto" }}>
              Create an account in under a minute. Nurses never pay a placement fee.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 20, flexWrap: "wrap" }}>
              <Btn size="lg" onClick={() => onStart("register", "candidate")}>I'm a nurse</Btn>
              <Btn size="lg" variant="ghost" style={{ color: "#fff", borderColor: "#3A5670" }}
                onClick={() => onStart("register", "employer")}>I'm hiring</Btn>
            </div>
          </Card>
        </section>
      </main>

      <footer style={{ borderTop: `1px solid ${T.line}`, background: "#fff" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "20px 24px", display: "flex",
          justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 12.5, color: T.inkFaint }}>© Corivia · Trusted workforce mobility</span>
          <button onClick={() => onStart("login")} style={{ background: "none", border: "none",
            color: T.inkSoft, fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: FONT }}>
            Team / owner login
          </button>
        </div>
      </footer>
    </div>
  );
}
