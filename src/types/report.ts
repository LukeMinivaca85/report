import type { Priority, ReportCategory, ReportStatus } from "../../lib/domain";

export type IdentityMode = "anonymous" | "identified";
export type YesNoUnsure = "Yes" | "No" | "I'm not sure";

export type ReportDraft = {
  categories: ReportCategory[];
  identityMode: IdentityMode;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  whatHappened: string;
  happenedAt: string;
  location: string;
  involvedPeople: string;
  witnesses: string;
  ongoing: YesNoUnsure;
  currentRisk: YesNoUnsure;
  immediateDanger: YesNoUnsure;
  evidence: File[];
  consentToProcess: boolean;
};

export type SubmitSuccess = {
  caseId: string;
  accessKey: string;
};

export type CaseMessage = {
  id: string;
  body: string;
  sender_type: "reporter" | "staff";
  created_at: string;
};

export type CaseTimelineItem = {
  id: string;
  status: ReportStatus;
  created_at: string;
};

export type ReporterCase = {
  report: {
    id: string;
    case_id: string;
    status: ReportStatus;
    priority: Priority;
    categories: ReportCategory[];
    created_at: string;
  };
  timeline: CaseTimelineItem[];
  messages: CaseMessage[];
};

export type AdminReportListItem = {
  id: string;
  case_id: string;
  categories: ReportCategory[];
  status: ReportStatus;
  priority: Priority;
  is_anonymous: boolean;
  current_risk: YesNoUnsure;
  immediate_danger: YesNoUnsure;
  created_at: string;
  updated_at: string;
};

export type AdminReportDetail = AdminReportListItem & {
  reporter_name: string | null;
  reporter_email: string | null;
  reporter_phone: string | null;
  what_happened: string;
  happened_at: string | null;
  location: string | null;
  involved_people: string | null;
  witnesses: string | null;
  ongoing: YesNoUnsure;
  attachments: Array<{ id: string; file_name: string; content_type: string; byte_size: number; created_at: string }>;
  messages: CaseMessage[];
  internal_notes: Array<{ id: string; body: string; created_at: string; author_user_id: string }>;
  status_history: CaseTimelineItem[];
  audit_logs: Array<{ id: string; action: string; actor_user_id: string | null; created_at: string; metadata: Record<string, unknown> }>;
};
