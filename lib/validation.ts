import { z } from "zod";
import { reportCategories, priorities, statuses } from "./domain";

export const reportPayloadSchema = z.object({
  categories: z.array(z.enum(reportCategories)).min(1).max(8),
  identityMode: z.enum(["anonymous", "identified"]),
  reporterName: z.string().trim().max(160).optional().or(z.literal("")),
  reporterEmail: z.string().trim().email().max(254).optional().or(z.literal("")),
  reporterPhone: z.string().trim().max(64).optional().or(z.literal("")),
  whatHappened: z.string().trim().min(20).max(12000),
  happenedAt: z.string().trim().max(160).optional().or(z.literal("")),
  location: z.string().trim().max(500).optional().or(z.literal("")),
  involvedPeople: z.string().trim().max(3000).optional().or(z.literal("")),
  witnesses: z.string().trim().max(3000).optional().or(z.literal("")),
  ongoing: z.enum(["Yes", "No", "I'm not sure"]),
  currentRisk: z.enum(["Yes", "No", "I'm not sure"]),
  immediateDanger: z.enum(["Yes", "No", "I'm not sure"]),
  consentToProcess: z.literal(true)
}).superRefine((data, ctx) => {
  if (data.identityMode === "identified" && !data.reporterName && !data.reporterEmail) {
    ctx.addIssue({ code: "custom", message: "Share a name or email, or choose anonymous reporting.", path: ["reporterName"] });
  }
});

export const trackSchema = z.object({
  caseId: z.string().trim().regex(/^LKNT-\d{4}-[A-Z0-9]{6,10}$/),
  accessKey: z.string().trim().regex(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
});

export const messageSchema = z.object({
  body: z.string().trim().min(2).max(5000)
});

export const adminStatusSchema = z.object({
  status: z.enum(statuses),
  reason: z.string().trim().max(1000).optional().or(z.literal(""))
});

export const adminPrioritySchema = z.object({
  priority: z.enum(priorities),
  reason: z.string().trim().min(3).max(1000)
});

export const noteSchema = z.object({
  body: z.string().trim().min(2).max(8000)
});

export const allowedUploadTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
  "audio/mpeg",
  "audio/wav"
]);

export const maxUploadBytes = 25 * 1024 * 1024;
