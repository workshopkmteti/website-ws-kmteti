import { describe, expect, it } from "vitest";
import { getInitials } from "@/utils/initials";

describe("getInitials", () => {
  it("uses the first letters of up to two words", () => {
    expect(getInitials("alya putri maharani")).toBe("AP");
  });

  it("falls back when the name is blank", () => {
    expect(getInitials("  ")).toBe("JD");
  });
});
