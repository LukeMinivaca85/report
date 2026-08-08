import { describe, expect, it } from "vitest";
import { derivePriority, needsSafeguarding } from "../lib/domain";
import { reportPayloadSchema, trackSchema } from "../lib/validation";

describe("SpeakUp safety rules", () => {
  it("assigns critical priority for child safety concerns", () => {
    expect(derivePriority(["Child safety concern"], "No", "A valid narrative about a serious concern.")).toBe("CRITICAL");
    expect(needsSafeguarding(["Child safety concern"])).toBe(true);
  });

  it("assigns critical priority for immediate danger", () => {
    expect(derivePriority(["Threats or intimidation"], "Yes", "Someone is at immediate risk.")).toBe("CRITICAL");
  });

  it("does not require identity fields for anonymous reports", () => {
    const result = reportPayloadSchema.safeParse({
      categories: ["Bullying"],
      identityMode: "anonymous",
      reporterName: "",
      reporterEmail: "",
      reporterPhone: "",
      whatHappened: "A detailed description of what happened that is long enough.",
      happenedAt: "",
      location: "",
      involvedPeople: "",
      witnesses: "",
      ongoing: "I'm not sure",
      currentRisk: "No",
      immediateDanger: "No",
      consentToProcess: true
    });
    expect(result.success).toBe(true);
  });

  it("validates non-enumerable case credential format", () => {
    expect(trackSchema.safeParse({ caseId: "LKNT-2026-8F39A2", accessKey: "ABCD-EFGH-2345" }).success).toBe(true);
    expect(trackSchema.safeParse({ caseId: "1", accessKey: "bad" }).success).toBe(false);
  });
});
