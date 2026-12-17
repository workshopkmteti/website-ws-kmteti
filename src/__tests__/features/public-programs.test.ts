import { describe, expect, it } from "vitest";
import {
  PUBLIC_PROGRAM_COLUMNS,
  programStatusLabel,
  toPublicProgram,
  type PublicProgramRow,
} from "@/features/programs/public";

describe("public programs helpers", () => {
  it("selects only publicly readable columns without whatsapp_group_url or wildcard", () => {
    const columns = PUBLIC_PROGRAM_COLUMNS.split(",").map((column) => column.trim());
    expect(columns).toEqual([
      "id",
      "slug",
      "tag",
      "title",
      "description",
      "schedule",
      "prerequisites",
      "is_open",
    ]);
    expect(PUBLIC_PROGRAM_COLUMNS).not.toContain("whatsapp_group_url");
    expect(PUBLIC_PROGRAM_COLUMNS).not.toContain("*");
  });

  it("maps a database row into a PublicProgram using programLabel", () => {
    const row: PublicProgramRow = {
      id: "prog-1",
      slug: "image-processing",
      tag: " Pelatihan Genap ",
      title: " IMAGE PROCESSING ",
      description: " Belajar pengolahan citra digital dengan OpenCV. ",
      schedule: " 6 Sesi (Sabtu, 09:00 - 12:00 WIB) ",
      prerequisites: " Dasar Python ",
      is_open: true,
    };

    expect(toPublicProgram(row)).toEqual({
      id: "prog-1",
      slug: "image-processing",
      tag: "Pelatihan Genap",
      title: "IMAGE PROCESSING",
      label: "Pelatihan Genap - IMAGE PROCESSING",
      description: "Belajar pengolahan citra digital dengan OpenCV.",
      schedule: "6 Sesi (Sabtu, 09:00 - 12:00 WIB)",
      prerequisites: "Dasar Python",
      isOpen: true,
    });
  });

  it("normalizes null or whitespace-only optional fields to empty strings", () => {
    const row: PublicProgramRow = {
      id: "prog-2",
      slug: "stm32",
      tag: "Pelatihan Genap",
      title: "STM32",
      description: null,
      schedule: "   ",
      prerequisites: null,
      is_open: false,
    };

    expect(toPublicProgram(row)).toEqual({
      id: "prog-2",
      slug: "stm32",
      tag: "Pelatihan Genap",
      title: "STM32",
      label: "Pelatihan Genap - STM32",
      description: "",
      schedule: "",
      prerequisites: "",
      isOpen: false,
    });
  });

  it("formats registration open and closed statuses", () => {
    expect(programStatusLabel(true)).toBe("Pendaftaran Dibuka");
    expect(programStatusLabel(false)).toBe("Pendaftaran Ditutup");
  });
});
