import { Hono } from "hono";
import { derivePriority, needsSafeguarding } from "../lib/domain";
import { allowedUploadTypes, adminPrioritySchema, adminStatusSchema, maxUploadBytes, messageSchema, noteSchema, reportPayloadSchema, trackSchema } from "../lib/validation";
import { clientIp, enforceOrigin, generateAccessKey, generateCaseId, hashAccessKey, json, rateLimit, verifyAccessKey, type Env } from "@/server/security";
import { getAuthorizedAdmin, serviceSupabase } from "@/server/supabase";

const app = new Hono<{ Bindings: Env }>();
const deployVersion = "2026-08-09-indexing-fix";
const securityHeaders = {
  "x-dns-prefetch-control": "off",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
  "content-security-policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://*.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
};

app.use("/api/*", async (c, next) => {
  if (!enforceOrigin(c.req.raw, c.env)) return json({ error: "Invalid request origin." }, { status: 403 });
  await next();
});

async function getReporterCase(env: Env, caseId: string) {
  const db = serviceSupabase(env);
  const { data: report, error } = await db
    .from("reports")
    .select("id, case_id, status, priority, categories, created_at")
    .eq("case_id", caseId)
    .maybeSingle();
  if (error || !report) return null;
  const [{ data: timeline }, { data: messages }] = await Promise.all([
    db.from("report_status_history").select("id, status, created_at").eq("report_id", report.id).order("created_at"),
    db.from("report_messages").select("id, body, sender_type, created_at").eq("report_id", report.id).order("created_at")
  ]);
  return { report, timeline: timeline || [], messages: messages || [] };
}

async function audit(env: Env, action: string, reportId: string | null, actor: string | null, metadata: Record<string, unknown> = {}) {
  await serviceSupabase(env).from("audit_logs").insert({ action, report_id: reportId, actor_user_id: actor, metadata });
}

app.post("/api/reports", async (c) => {
  const ip = clientIp(c.req.raw);
  if (!rateLimit(`submit:${ip}`, 5, 60 * 60 * 1000)) return json({ error: "Too many submissions. Please wait before trying again." }, { status: 429 });

  const form = await c.req.raw.formData();
  const payloadRaw = form.get("payload");
  if (typeof payloadRaw !== "string") return json({ error: "Missing report payload." }, { status: 400 });
  const parsed = reportPayloadSchema.safeParse(JSON.parse(payloadRaw));
  if (!parsed.success) return json({ error: "Please review the highlighted fields.", issues: parsed.error.flatten() }, { status: 400 });

  const files = form.getAll("evidence").filter((value): value is File => value instanceof File);
  if (files.length > 8) return json({ error: "Upload up to 8 evidence files." }, { status: 400 });
  for (const file of files) {
    if (!allowedUploadTypes.has(file.type) || file.size > maxUploadBytes) {
      return json({ error: "One or more files are not allowed or exceed 25 MB." }, { status: 400 });
    }
  }

  const data = parsed.data;
  const caseId = generateCaseId();
  const accessKey = generateAccessKey();
  const key = await hashAccessKey(accessKey, undefined, c.env.ACCESS_KEY_PEPPER);
  const priority = derivePriority(data.categories, data.immediateDanger, data.whatHappened);
  const db = serviceSupabase(c.env);
  const { data: report, error } = await db
    .from("reports")
    .insert({
      case_id: caseId,
      access_key_hash: key.hash,
      access_key_salt: key.salt,
      categories: data.categories,
      is_anonymous: data.identityMode === "anonymous",
      reporter_name: data.identityMode === "identified" ? data.reporterName || null : null,
      reporter_email: data.identityMode === "identified" ? data.reporterEmail || null : null,
      reporter_phone: data.identityMode === "identified" ? data.reporterPhone || null : null,
      what_happened: data.whatHappened,
      happened_at: data.happenedAt || null,
      location: data.location || null,
      involved_people: data.involvedPeople || null,
      witnesses: data.witnesses || null,
      ongoing: data.ongoing,
      current_risk: data.currentRisk,
      immediate_danger: data.immediateDanger,
      priority,
      safeguarding_required: needsSafeguarding(data.categories)
    })
    .select("id")
    .single();
  if (error || !report) return json({ error: "The report could not be created." }, { status: 500 });

  await db.from("report_status_history").insert({ report_id: report.id, status: "NEW", actor_type: "system" });
  await audit(c.env, "REPORT_CREATED", report.id, null, { categories: data.categories, priority, hasEvidence: files.length > 0 });

  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = `${report.id}/${crypto.randomUUID()}.${ext}`;
    const upload = await db.storage.from("report-evidence").upload(path, file, {
      contentType: file.type,
      upsert: false
    });
    if (!upload.error) {
      await db.from("report_attachments").insert({
        report_id: report.id,
        storage_path: path,
        file_name: file.name.slice(0, 240),
        content_type: file.type,
        byte_size: file.size
      });
    }
  }

  return json({ caseId, accessKey }, { status: 201 });
});

app.post("/api/track", async (c) => {
  const ip = clientIp(c.req.raw);
  if (!rateLimit(`track:${ip}`, 8, 15 * 60 * 1000)) return json({ error: "Too many attempts. Please wait before trying again." }, { status: 429 });
  const parsed = trackSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Case ID or access key is not valid." }, { status: 400 });
  const db = serviceSupabase(c.env);
  const { data: report } = await db.from("reports").select("id, access_key_hash, access_key_salt").eq("case_id", parsed.data.caseId).maybeSingle();
  if (!report) return json({ error: "Case ID or access key is not valid." }, { status: 401 });
  const ok = await verifyAccessKey(parsed.data.accessKey, report.access_key_hash, report.access_key_salt, c.env.ACCESS_KEY_PEPPER);
  if (!ok) return json({ error: "Case ID or access key is not valid." }, { status: 401 });
  await audit(c.env, "REPORTER_TRACK_VIEW", report.id, null);
  return json(await getReporterCase(c.env, parsed.data.caseId));
});

app.post("/api/case/:caseId/messages", async (c) => {
  const parsed = messageSchema.extend({ accessKey: trackSchema.shape.accessKey }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Message could not be sent." }, { status: 400 });
  const caseId = c.req.param("caseId");
  const db = serviceSupabase(c.env);
  const { data: report } = await db.from("reports").select("id, access_key_hash, access_key_salt").eq("case_id", caseId).maybeSingle();
  if (!report || !(await verifyAccessKey(parsed.data.accessKey, report.access_key_hash, report.access_key_salt, c.env.ACCESS_KEY_PEPPER))) {
    return json({ error: "Case ID or access key is not valid." }, { status: 401 });
  }
  await db.from("report_messages").insert({ report_id: report.id, body: parsed.data.body, sender_type: "reporter" });
  await audit(c.env, "REPORTER_MESSAGE_ADDED", report.id, null);
  return json(await getReporterCase(c.env, caseId));
});

app.get("/api/admin/reports", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const url = new URL(c.req.url);
  let query = serviceSupabase(c.env)
    .from("reports")
    .select("id, case_id, categories, status, priority, is_anonymous, current_risk, immediate_danger, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(100);
  for (const key of ["priority", "status"] as const) {
    const value = url.searchParams.get(key);
    if (value) query = query.eq(key, value);
  }
  const { data, error } = await query;
  if (error) return json({ error: "Reports could not be loaded." }, { status: 500 });
  return json({ reports: data || [] });
});

app.get("/api/admin/reports/:id", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const id = c.req.param("id");
  const db = serviceSupabase(c.env);
  const { data: report, error } = await db.from("reports").select("*").eq("id", id).maybeSingle();
  if (error || !report) return json({ error: "Report not found." }, { status: 404 });
  const [attachments, messages, notes, history, logs] = await Promise.all([
    db.from("report_attachments").select("id, file_name, content_type, byte_size, created_at").eq("report_id", id).order("created_at"),
    db.from("report_messages").select("id, body, sender_type, created_at").eq("report_id", id).order("created_at"),
    db.from("internal_notes").select("id, body, created_at, author_user_id").eq("report_id", id).order("created_at", { ascending: false }),
    db.from("report_status_history").select("id, status, created_at").eq("report_id", id).order("created_at"),
    db.from("audit_logs").select("id, action, actor_user_id, created_at, metadata").eq("report_id", id).order("created_at", { ascending: false }).limit(50)
  ]);
  await audit(c.env, "ADMIN_REPORT_VIEWED", id, auth.user.id);
  return json({ report: { ...report, attachments: attachments.data || [], messages: messages.data || [], internal_notes: notes.data || [], status_history: history.data || [], audit_logs: logs.data || [] } });
});

app.post("/api/admin/reports/:id/messages", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const parsed = messageSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Message is invalid." }, { status: 400 });
  await serviceSupabase(c.env).from("report_messages").insert({ report_id: c.req.param("id"), body: parsed.data.body, sender_type: "staff", author_user_id: auth.user.id });
  await audit(c.env, "ADMIN_MESSAGE_ADDED", c.req.param("id"), auth.user.id);
  return json({ ok: true });
});

app.post("/api/admin/reports/:id/notes", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const parsed = noteSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Internal note is invalid." }, { status: 400 });
  await serviceSupabase(c.env).from("internal_notes").insert({ report_id: c.req.param("id"), body: parsed.data.body, author_user_id: auth.user.id });
  await audit(c.env, "INTERNAL_NOTE_ADDED", c.req.param("id"), auth.user.id);
  return json({ ok: true });
});

app.post("/api/admin/reports/:id/status", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const parsed = adminStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Status update is invalid." }, { status: 400 });
  const db = serviceSupabase(c.env);
  await db.from("reports").update({ status: parsed.data.status }).eq("id", c.req.param("id"));
  await db.from("report_status_history").insert({ report_id: c.req.param("id"), status: parsed.data.status, actor_type: "admin", actor_user_id: auth.user.id, reason: parsed.data.reason || null });
  await audit(c.env, "STATUS_CHANGED", c.req.param("id"), auth.user.id, { status: parsed.data.status });
  return json({ ok: true });
});

app.post("/api/admin/reports/:id/priority", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const parsed = adminPrioritySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Priority update is invalid." }, { status: 400 });
  await serviceSupabase(c.env).from("reports").update({ priority: parsed.data.priority }).eq("id", c.req.param("id"));
  await audit(c.env, "PRIORITY_CHANGED", c.req.param("id"), auth.user.id, { priority: parsed.data.priority, reason: parsed.data.reason });
  return json({ ok: true });
});

app.get("/api/admin/reports/:id/attachments", async (c) => {
  const auth = await getAuthorizedAdmin(c.env, c.req.raw, ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"]);
  if ("error" in auth) return json({ error: auth.error }, { status: auth.status });
  const attachmentId = new URL(c.req.url).searchParams.get("attachmentId");
  if (!attachmentId) return json({ error: "Missing attachment." }, { status: 400 });
  const db = serviceSupabase(c.env);
  const { data: attachment } = await db.from("report_attachments").select("storage_path, report_id").eq("id", attachmentId).eq("report_id", c.req.param("id")).maybeSingle();
  if (!attachment) return json({ error: "Attachment not found." }, { status: 404 });
  const { data, error } = await db.storage.from("report-evidence").createSignedUrl(attachment.storage_path, 60);
  if (error || !data) return json({ error: "Attachment could not be opened." }, { status: 500 });
  await audit(c.env, "ATTACHMENT_SIGNED_URL_CREATED", c.req.param("id"), auth.user.id, { attachmentId });
  return json({ url: data.signedUrl });
});

app.all("/api/*", () => json({ error: "Not found." }, { status: 404 }));

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return withSecurityHeaders(await app.fetch(request, env, ctx), url.pathname);
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404) return withSecurityHeaders(response, url.pathname);
    return withSecurityHeaders(await env.ASSETS.fetch(new Request(new URL("/", request.url), request)), url.pathname);
  }
};

function withSecurityHeaders(response: Response, pathname = "/") {
  const next = new Response(response.body, response);
  for (const [key, value] of Object.entries(securityHeaders)) next.headers.set(key, value);
  next.headers.set("x-lukintosh-speakup-version", deployVersion);
  if (shouldNoIndex(pathname)) {
    next.headers.set("x-robots-tag", "noindex, nofollow");
  }
  if (next.headers.get("content-type")?.includes("text/html")) {
    next.headers.set("cache-control", "no-store");
  }
  return next;
}

function shouldNoIndex(pathname: string) {
  return ["/api", "/admin", "/report", "/track", "/case"].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
