// src/Documents.jsx — document upload + viewer. All access via lib/db.js.
import React, { useState, useEffect, useCallback } from "react";
import { Upload, FileText, Trash2, Eye, Check, Clock } from "lucide-react";
import { uploadDocument, listDocuments, documentUrl, deleteDocument } from "./lib/db";

const T = { bg: "#F5F7F8", ink: "#0E1A24", inkSoft: "#46586A", inkFaint: "#8696A6",
  line: "#E4EAEF", brand: "#0C5A56", brandSoft: "#E5F0EF", green: "#1E8E63",
  greenSoft: "#E0F1E9", red: "#B23F2C" };
const FONT = '"Inter", system-ui, sans-serif';

const KINDS = [
  { id: "aadhaar", label: "Aadhaar / ID proof", hint: "Front & back, or PDF" },
  { id: "license", label: "Nursing council registration", hint: "State council certificate" },
  { id: "degree", label: "Nursing degree / diploma", hint: "Final marksheet or degree" },
  { id: "experience", label: "Experience certificate", hint: "From a previous employer" },
];

export default function Documents({ candidateId, readOnly = false, title = "Documents", sub }) {
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { setDocs(await listDocuments(candidateId)); }
    catch (e) { setMsg(e.message); }
  }, [candidateId]);

  useEffect(() => { load(); }, [load]);

  const onPick = async (kind, file) => {
    if (!file) return;
    setBusy(kind); setMsg("");
    try {
      await uploadDocument({ candidateId, kind, file });
      await load(); setMsg("Uploaded.");
    } catch (e) { setMsg(e.message || "Upload failed"); }
    setBusy("");
  };

  const view = async (path) => {
    try { window.open(await documentUrl(path), "_blank", "noopener"); }
    catch (e) { setMsg(e.message || "Could not open file"); }
  };

  const remove = async (d) => {
    setBusy(d.id);
    try { await deleteDocument(d.id, d.path); await load(); }
    catch (e) { setMsg(e.message || "Delete failed"); }
    setBusy("");
  };

  const byKind = (k) => docs.filter((d) => d.kind === k);

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 25, fontWeight: 740, letterSpacing: "-.02em", margin: 0 }}>{title}</h2>
        <p style={{ fontSize: 14, color: T.inkSoft, marginTop: 4, marginBottom: 0 }}>
          {sub || "Upload once. Shared only with hospitals you apply to, and our verification team."}
        </p>
      </div>

      {msg && (
        <div style={{ fontSize: 13, padding: "9px 13px", borderRadius: 9, marginBottom: 14,
          background: msg === "Uploaded." ? T.greenSoft : "#F8E7E3",
          color: msg === "Uploaded." ? T.green : T.red }}>{msg}</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {KINDS.map((k) => {
          const files = byKind(k.id);
          return (
            <div key={k.id} style={{ background: "#fff", border: `1px solid ${T.line}`,
              borderRadius: 16, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between",
                alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10,
                    background: files.length ? T.greenSoft : T.bg, display: "grid", placeItems: "center" }}>
                    {files.length ? <Check size={18} color={T.green} /> : <FileText size={17} color={T.inkFaint} />}
                  </div>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 650 }}>{k.label}</div>
                    <div style={{ fontSize: 12.5, color: T.inkFaint }}>
                      {files.length ? `${files.length} file${files.length > 1 ? "s" : ""} uploaded` : k.hint}
                    </div>
                  </div>
                </div>
                {!readOnly && (
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 7,
                    background: T.brandSoft, color: T.brand, border: "1px solid #CDE3E1",
                    padding: "8px 13px", borderRadius: 10, fontSize: 13, fontWeight: 600,
                    cursor: busy === k.id ? "wait" : "pointer", fontFamily: FONT }}>
                    <Upload size={15} />{busy === k.id ? "Uploading…" : "Upload"}
                    <input type="file" accept="image/*,application/pdf" style={{ display: "none" }}
                      onChange={(e) => { onPick(k.id, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                )}
              </div>

              {files.length > 0 && (
                <div style={{ marginTop: 12, borderTop: `1px solid ${T.line}`, paddingTop: 10,
                  display: "flex", flexDirection: "column", gap: 7 }}>
                  {files.map((d) => (
                    <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <FileText size={14} color={T.inkFaint} />
                      <span style={{ fontSize: 13, flex: 1, overflow: "hidden",
                        textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.fileName}</span>
                      <button onClick={() => view(d.path)} style={btn}><Eye size={14} /> View</button>
                      {!readOnly && (
                        <button onClick={() => remove(d)} disabled={busy === d.id}
                          style={{ ...btn, color: T.red }}><Trash2 size={14} /></button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p style={{ fontSize: 12, color: T.inkFaint, marginTop: 16, lineHeight: 1.5 }}>
        Files are stored privately. Links expire after 5 minutes. Max 10&nbsp;MB — JPG, PNG or PDF.
      </p>
    </div>
  );
}

const btn = { display: "inline-flex", alignItems: "center", gap: 5, background: "transparent",
  border: `1px solid ${T.line}`, borderRadius: 8, padding: "5px 10px", fontSize: 12.5,
  fontWeight: 600, color: T.inkSoft, cursor: "pointer", fontFamily: FONT };
