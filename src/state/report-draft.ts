import type { ReportDraft } from "@/types/report";

export const emptyDraft: ReportDraft = {
  categories: [],
  identityMode: "anonymous",
  reporterName: "",
  reporterEmail: "",
  reporterPhone: "",
  whatHappened: "",
  happenedAt: "",
  location: "",
  involvedPeople: "",
  witnesses: "",
  ongoing: "I'm not sure",
  currentRisk: "I'm not sure",
  immediateDanger: "No",
  evidence: [],
  consentToProcess: false
};

export function loadDraft(): ReportDraft {
  try {
    const raw = sessionStorage.getItem("speakup:draft");
    if (!raw) return emptyDraft;
    const parsed = JSON.parse(raw) as Omit<ReportDraft, "evidence">;
    return { ...emptyDraft, ...parsed, evidence: [] };
  } catch {
    return emptyDraft;
  }
}

export function saveDraft(draft: ReportDraft) {
  const serializable = { ...draft, evidence: [] };
  sessionStorage.setItem("speakup:draft", JSON.stringify(serializable));
}

export function clearDraft() {
  sessionStorage.removeItem("speakup:draft");
}
