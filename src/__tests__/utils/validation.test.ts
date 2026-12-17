import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, isValidIndonesianPhone } from "@/utils/validation";

describe("isValidIndonesianPhone", () => {
  it.each(["08123456789", "+628123456789", "628123456789", "0812-3456-7890", "+62 812 3456 7890"])(
    "accepts %s",
    (phone) => {
      expect(isValidIndonesianPhone(phone)).toBe(true);
    },
  );

  it.each(["", "12345", "0712345678", "+6581234567", "08123abc789", "081234"])(
    "rejects %s",
    (phone) => {
      expect(isValidIndonesianPhone(phone)).toBe(false);
    },
  );
});

describe("MIN_PASSWORD_LENGTH", () => {
  it("requires at least eight characters", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
  });
});
