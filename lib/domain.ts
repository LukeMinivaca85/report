export const reportCategories = [
  "Physical abuse",
  "Psychological or emotional abuse",
  "Sexual harassment or abuse",
  "Workplace harassment",
  "Bullying",
  "Discrimination",
  "Threats or intimidation",
  "Exploitation",
  "Abuse of power",
  "Retaliation",
  "Child safety concern",
  "Fraud or corruption",
  "Privacy violation",
  "Unsafe working conditions",
  "Other misconduct"
] as const;

export const statuses = [
  "NEW",
  "RISK_ASSESSMENT",
  "UNDER_REVIEW",
  "INVESTIGATING",
  "AWAITING_REPORTER",
  "ESCALATED",
  "RESOLVED",
  "CLOSED"
] as const;

export const priorities = ["LOW", "NORMAL", "HIGH", "CRITICAL"] as const;
export const adminRoles = ["Investigator", "Safeguarding Officer", "Compliance Officer", "Administrator"] as const;
export type ReportCategory = (typeof reportCategories)[number];
export type ReportStatus = (typeof statuses)[number];
export type Priority = (typeof priorities)[number];
export type AdminRole = (typeof adminRoles)[number];

export function derivePriority(categories: string[], immediateDanger: string, details: string): Priority {
  const text = `${categories.join(" ")} ${immediateDanger} ${details}`.toLowerCase();
  if (
    categories.includes("Child safety concern") ||
    immediateDanger === "Yes" ||
    text.includes("sexual") ||
    text.includes("weapon") ||
    text.includes("kill") ||
    text.includes("serious physical")
  ) {
    return "CRITICAL";
  }
  if (text.includes("threat") || text.includes("violence") || text.includes("retaliation")) return "HIGH";
  return "NORMAL";
}

export function needsSafeguarding(categories: string[]) {
  return categories.includes("Child safety concern");
}
