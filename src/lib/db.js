// src/lib/db.js
// THE ONLY FILE THAT TALKS TO SUPABASE.
// Every component calls these functions. No component imports supabase directly.
// Column names below match the applied migration exactly.

import { supabase } from "./supabase";

const initials = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

/* ── shape DB rows into what the UI expects ─────────────────────────────── */
const shapeJob = (r) => ({
  id: r.id,
  employerId: r.employer_id,
  title: r.title,
  city: r.city,
  state: r.state,
  salaryLpa: Number(r.salary_lpa ?? 0),
  regReq: r.reg_required,
  bgReq: r.bg_required,
  minExp: r.min_experience ?? 0,
  spec: r.specialty,
  seats: r.seats ?? 1,
  employerName: r.employers?.name || "",
  logo: initials(r.employers?.name || ""),
});

const shapeCandidate = (r) => ({
  id: r.id,
  profileId: r.profile_id,
  name: r.profiles?.full_name || "Candidate",
  photo: initials(r.profiles?.full_name || "C"),
  role: r.role_title || "Staff Nurse",
  city: r.city || "",
  exp: r.experience_years ?? 0,
  spec: r.specialty || "General",
  reg: { state: r.reg_state || "" },
  transfer: r.transfer_status || "not_started",
  transferTo: r.transfer_to_state,
  bgCheck: r.background_status || "pending",
  stageIndex: r.stage_index ?? 0,
});

const shapeEmployer = (r) => ({
  id: r.id,
  profileId: r.profile_id,
  name: r.name,
  kind: r.kind || "Hospital",
  city: r.city || "",
  state: r.state || "",
  contact: r.contact_name || "",
  logo: initials(r.name || "H"),
  verified: r.verified,
  rating: r.rating,
});

/* ══ AUTH ═══════════════════════════════════════════════════════════════ */
export async function register({ email, password, fullName, role, extra = {} }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) throw error;
  if (!data.user) throw new Error("Registration did not return a user.");
  const userId = data.user.id;

  // the DB trigger already created the profile row; set role + name
  const { error: pErr } = await supabase
    .from("profiles")
    .update({ role, full_name: fullName })
    .eq("id", userId);
  if (pErr) throw pErr;

  if (role === "candidate") {
    const { error: cErr } = await supabase.from("candidates").insert({
      profile_id: userId,
      role_title: extra.role_title || "Staff Nurse",
      city: extra.city || null,
      home_state: extra.home_state || null,
      reg_state: extra.reg_state || null,
      experience_years: extra.experience_years ?? 0,
      specialty: extra.specialty || "General",
      stage_index: 1,
    });
    if (cErr) throw cErr;
  } else if (role === "employer") {
    const { error: eErr } = await supabase.from("employers").insert({
      profile_id: userId,
      name: extra.name || fullName,
      kind: extra.kind || "Hospital",
      city: extra.city || null,
      state: extra.state || null,
      contact_name: extra.contact_name || fullName,
      verified: true,
    });
    if (eErr) throw eErr;
  }
  return data.user;
}

export async function login({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function logout() {
  await supabase.auth.signOut();
}

export async function currentUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function myProfile() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data || null;
}

export async function myCandidate() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await supabase
    .from("candidates").select("*, profiles(full_name)")
    .eq("profile_id", user.id).maybeSingle();
  return data ? shapeCandidate(data) : null;
}

export async function myEmployer() {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await supabase
    .from("employers").select("*")
    .eq("profile_id", user.id).maybeSingle();
  return data ? shapeEmployer(data) : null;
}

/* ══ JOBS ═══════════════════════════════════════════════════════════════ */
export async function getJobs() {
  const { data, error } = await supabase
    .from("jobs").select("*, employers(name, city, state)")
    .eq("status", "open").order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(shapeJob);
}

export async function employerJobs(employerId) {
  const { data, error } = await supabase
    .from("jobs").select("*, employers(name)")
    .eq("employer_id", employerId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(shapeJob);
}

export async function postJob(employerId, job) {
  const { data, error } = await supabase.from("jobs").insert({
    employer_id: employerId,
    title: job.title,
    city: job.city,
    state: job.state,
    salary_lpa: job.salaryLpa,
    min_experience: job.minExp,
    specialty: job.spec,
    seats: job.seats,
    reg_required: true,
    bg_required: true,
    status: "open",
  }).select("*, employers(name)").single();
  if (error) throw error;
  return shapeJob(data);
}

/* ══ APPLICATIONS ═══════════════════════════════════════════════════════ */
export async function applyToJob({ candidateId, jobId, employerId }) {
  const { data, error } = await supabase.from("applications")
    .insert({ candidate_id: candidateId, job_id: jobId, employer_id: employerId, status: "applied" })
    .select().single();
  if (error) {
    if (error.code === "23505") throw new Error("You have already applied to this role.");
    throw error;
  }
  return data;
}

// candidate view — includes live status set by the employer
export async function myApplications(candidateId) {
  const { data, error } = await supabase
    .from("applications").select("*, jobs(title, city, state, salary_lpa), employers(name)")
    .eq("candidate_id", candidateId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((a) => ({
    id: a.id,
    jobId: a.job_id,
    employerId: a.employer_id,
    status: a.status,
    jobTitle: a.jobs?.title || "Role",
    jobCity: a.jobs?.city || "",
    salaryLpa: Number(a.jobs?.salary_lpa ?? 0),
    employerName: a.employers?.name || "",
    logo: initials(a.employers?.name || "H"),
  }));
}

// employer view — who applied to my roles
export async function employerApplicants(employerId) {
  const { data, error } = await supabase
    .from("applications").select("*, jobs(*), candidates(*, profiles(full_name))")
    .eq("employer_id", employerId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || [])
    .filter((a) => a.jobs && a.candidates)
    .map((a) => ({
      id: a.id,
      status: a.status,
      job: shapeJob(a.jobs),
      candidate: shapeCandidate(a.candidates),
    }));
}

export async function setApplicationStatus(applicationId, status) {
  const { error } = await supabase.from("applications").update({ status }).eq("id", applicationId);
  if (error) throw error;
}

/* ══ ADMIN / OPERATOR ═══════════════════════════════════════════════════
   Owner-facing reads and verification actions. Still the only Supabase
   touchpoint — AdminApp imports these functions, never supabase itself. */

export async function adminOverview() {
  const [c, e, j, a] = await Promise.all([
    supabase.from("candidates").select("id", { count: "exact", head: true }),
    supabase.from("employers").select("id", { count: "exact", head: true }),
    supabase.from("jobs").select("id", { count: "exact", head: true }),
    supabase.from("applications").select("id", { count: "exact", head: true }),
  ]);
  return {
    candidates: c.count ?? 0,
    employers: e.count ?? 0,
    jobs: j.count ?? 0,
    applications: a.count ?? 0,
  };
}

export async function adminCandidates() {
  const { data, error } = await supabase
    .from("candidates").select("*, profiles(full_name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(shapeCandidate);
}

export async function adminEmployers() {
  const { data, error } = await supabase
    .from("employers").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(shapeEmployer);
}

export async function adminJobs() {
  const { data, error } = await supabase
    .from("jobs").select("*, employers(name)").order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(shapeJob);
}

export async function adminApplications() {
  const { data, error } = await supabase
    .from("applications")
    .select("*, jobs(title, city), candidates(*, profiles(full_name)), employers(name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((a) => ({
    id: a.id,
    status: a.status,
    createdAt: a.created_at,
    jobTitle: a.jobs?.title || "Role",
    jobCity: a.jobs?.city || "",
    employerName: a.employers?.name || "",
    candidateName: a.candidates?.profiles?.full_name || "Candidate",
  }));
}

// Verification actions — these drive the eligibility engine downstream.
export async function adminSetCandidateStage(candidateId, stageIndex) {
  const { error } = await supabase.from("candidates")
    .update({ stage_index: stageIndex }).eq("id", candidateId);
  if (error) throw error;
}

export async function adminApproveRegistration(candidateId, toState) {
  const { error } = await supabase.from("candidates")
    .update({ transfer_status: "approved", transfer_to_state: toState || null })
    .eq("id", candidateId);
  if (error) throw error;
}

export async function adminSetBackgroundCheck(candidateId, status) {
  // status: 'pending' | 'in_progress' | 'verified' | 'failed'
  const { error } = await supabase.from("candidates")
    .update({ background_status: status }).eq("id", candidateId);
  if (error) throw error;
}

export async function adminSetEmployerVerified(employerId, verified) {
  const { error } = await supabase.from("employers")
    .update({ verified }).eq("id", employerId);
  if (error) throw error;
}

/* ══ PROFILE EDITING ════════════════════════════════════════════════════ */
export async function updateCandidateProfile(candidateId, patch) {
  const { error } = await supabase.from("candidates").update({
    role_title: patch.role, city: patch.city, reg_state: patch.regState,
    home_state: patch.regState, experience_years: Number(patch.exp) || 0,
    specialty: patch.spec,
  }).eq("id", candidateId);
  if (error) throw error;
}

export async function updateEmployerProfile(employerId, patch) {
  const { error } = await supabase.from("employers").update({
    name: patch.name, kind: patch.kind, city: patch.city,
    state: patch.state, contact_name: patch.contact,
  }).eq("id", employerId);
  if (error) throw error;
}

export async function updateMyName(fullName) {
  const user = await currentUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) throw error;
}

/* ══ PASSWORD ═══════════════════════════════════════════════════════════ */
export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

/* ══ DOCUMENTS (Supabase Storage, private bucket) ═══════════════════════
   Files are stored as {auth.uid()}/{timestamp}-{filename}. Storage policies
   enforce that only the owner, an admin, or an employer with an application
   from that candidate can read them. */
const BUCKET = "documents";

export async function uploadDocument({ candidateId, kind, file }) {
  const user = await currentUser();
  if (!user) throw new Error("Not signed in");
  if (file.size > 10 * 1024 * 1024) throw new Error("File must be under 10 MB.");
  const safe = file.name.replace(/[^\w.\-]/g, "_");
  const path = `${user.id}/${Date.now()}-${safe}`;

  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
  if (upErr) throw upErr;

  const { error: rowErr } = await supabase.from("documents")
    .insert({ candidate_id: candidateId, kind, storage_path: path });
  if (rowErr) throw rowErr;
  return path;
}

export async function listDocuments(candidateId) {
  const { data, error } = await supabase.from("documents")
    .select("*").eq("candidate_id", candidateId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((d) => ({
    id: d.id, kind: d.kind, path: d.storage_path, createdAt: d.created_at,
    fileName: (d.storage_path || "").split("/").pop().replace(/^\d+-/, ""),
  }));
}

// private bucket → short-lived signed URL, generated on demand
export async function documentUrl(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteDocument(docId, path) {
  const { error: sErr } = await supabase.storage.from(BUCKET).remove([path]);
  if (sErr) throw sErr;
  const { error } = await supabase.from("documents").delete().eq("id", docId);
  if (error) throw error;
}

/* ══ MESSAGING ══════════════════════════════════════════════════════════ */
export async function getOrCreateThread({ employerId, candidateId, jobId }) {
  const { data: found } = await supabase.from("message_threads").select("*")
    .eq("employer_id", employerId).eq("candidate_id", candidateId).maybeSingle();
  if (found) return found.id;
  const { data, error } = await supabase.from("message_threads")
    .insert({ employer_id: employerId, candidate_id: candidateId, jobId: undefined, job_id: jobId || null })
    .select().single();
  if (error) throw error;
  return data.id;
}

export async function myThreads({ candidateId, employerId }) {
  let q = supabase.from("message_threads")
    .select("*, jobs(title), candidates(profile_id, profiles(full_name)), employers(name)")
    .order("created_at", { ascending: false });
  q = candidateId ? q.eq("candidate_id", candidateId) : q.eq("employer_id", employerId);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map((t) => ({
    id: t.id,
    jobTitle: t.jobs?.title || "General",
    counterpart: candidateId ? (t.employers?.name || "Hospital")
                             : (t.candidates?.profiles?.full_name || "Candidate"),
  }));
}

export async function threadMessages(threadId) {
  const { data, error } = await supabase.from("messages")
    .select("*").eq("thread_id", threadId).order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function sendMessage(threadId, body) {
  const user = await currentUser();
  if (!user) throw new Error("Not signed in");
  const { error } = await supabase.from("messages")
    .insert({ thread_id: threadId, sender_profile_id: user.id, body });
  if (error) throw error;
}

export async function myProfileId() {
  const user = await currentUser();
  return user?.id || null;
}

/* ══ APPLICATION EXTRAS ═════════════════════════════════════════════════ */
export async function withdrawApplication(applicationId) {
  const { error } = await supabase.from("applications").delete().eq("id", applicationId);
  if (error) throw error;
}

/* ══ VERIFICATION AUDIT TRAIL (admin) ═══════════════════════════════════ */
export async function logVerification({ candidateId, claim, source, method, status }) {
  const user = await currentUser();
  const { error } = await supabase.from("verifications").insert({
    candidate_id: candidateId, claim, source, method, status,
    verified_by: user?.id || null, verified_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function candidateVerifications(candidateId) {
  const { data, error } = await supabase.from("verifications")
    .select("*").eq("candidate_id", candidateId).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

/* ══ NOTIFICATIONS ══════════════════════════════════════════════════════ */
export async function getNotifications() {
  const user = await currentUser();
  if (!user) return [];
  const { data, error } = await supabase.from("notifications")
    .select("*").order("created_at", { ascending: false }).limit(30);
  if (error) throw error;
  return data || [];
}
export async function unreadCount() {
  const user = await currentUser();
  if (!user) return 0;
  const { count } = await supabase.from("notifications")
    .select("id", { count: "exact", head: true }).eq("read", false);
  return count || 0;
}
export async function markNotificationsRead() {
  const user = await currentUser();
  if (!user) return;
  await supabase.from("notifications").update({ read: true }).eq("read", false);
}

/* ══ INVITE CODES ═══════════════════════════════════════════════════════ */
export async function checkInvite(code) {
  const { data } = await supabase.from("invite_codes")
    .select("code, role_hint, uses_left").eq("code", code.trim()).maybeSingle();
  return data && data.uses_left > 0 ? data : null;
}
export async function consumeInvite(code) {
  const { data, error } = await supabase.rpc("consume_invite", { p_code: code.trim() });
  if (error) throw error;
  return data === true;
}
