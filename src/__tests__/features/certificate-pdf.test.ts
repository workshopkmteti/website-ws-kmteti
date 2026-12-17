// @vitest-environment node

import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createCertificatePdf } from "@/features/lms/certificatePdf";

describe("certificate PDF", () => {
  it("encodes a certificate with the participant, program, date and ID", async () => {
    const registrationId = "827e1b71-5591-41e8-a011-c0a9299d39d7";
    const participantName = "Alya Lê Putri";
    const programTitle = "Pelatihan Genap - MatLab";
    const issuedAt = new Date("2026-12-17T18:00:00Z");

    const { id, bytes } = await createCertificatePdf({
      registrationId,
      participantName,
      programTitle,
      issuedAt,
    });
    const pdf = await PDFDocument.load(bytes);

    expect(id).toBe(`WS-KMTETI-${registrationId}`);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toContain(programTitle);
    expect(pdf.getSubject()).toContain(participantName);
    expect(pdf.getKeywords()).toContain(id);
    expect(pdf.getCreationDate()).toEqual(issuedAt);
  });
});
