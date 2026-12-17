import { describe, expect, it } from "vitest";
import { unwrapRelation } from "@/utils/relation";

describe("unwrapRelation", () => {
  it("returns an object relation unchanged", () => {
    expect(unwrapRelation({ id: 1 })).toEqual({ id: 1 });
  });

  it("returns the first item of an array relation", () => {
    expect(unwrapRelation([{ id: 1 }, { id: 2 }])).toEqual({ id: 1 });
  });

  it("returns null for empty relations", () => {
    expect(unwrapRelation([])).toBeNull();
    expect(unwrapRelation(null)).toBeNull();
    expect(unwrapRelation(undefined)).toBeNull();
  });
});
