import { describe, expect, it } from "vitest";
import { countAbsences, isCertificateEligible } from "@/features/lms/eligibility";

describe("countAbsences", () => {
  it("counts every session without a present record as an absence", () => {
    expect(countAbsences([{ present: true }, { present: false }, { present: true }])).toBe(4);
  });

  it("treats a participant with no records as absent from all six sessions", () => {
    expect(countAbsences([])).toBe(6);
    expect(countAbsences(null)).toBe(6);
  });

  it("counts zero absences when all six sessions are present", () => {
    expect(countAbsences(Array.from({ length: 6 }, () => ({ present: true })))).toBe(0);
  });
});

describe("certificate eligibility with unmarked sessions", () => {
  it("is not granted before attendance has been recorded", () => {
    expect(isCertificateEligible(true, countAbsences([]))).toBe(false);
  });

  it("is granted with four present sessions and a submitted final project", () => {
    const records = Array.from({ length: 4 }, () => ({ present: true }));

    expect(isCertificateEligible(true, countAbsences(records))).toBe(true);
  });

  it("is not granted without a final project", () => {
    expect(isCertificateEligible(false, 0)).toBe(false);
  });
});
