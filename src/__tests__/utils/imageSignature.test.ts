import { describe, expect, it } from "vitest";
import { detectImageMime, hasMatchingImageSignature } from "@/utils/imageSignature";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x24, 0x00, 0x00, 0x00, // size
  0x57, 0x45, 0x42, 0x50, // WEBP
  0x56, 0x50, 0x38, 0x20,
]);

describe("imageSignature", () => {
  it("detects JPEG, PNG, and WebP magic bytes", () => {
    expect(detectImageMime(JPEG_BYTES)).toBe("image/jpeg");
    expect(detectImageMime(PNG_BYTES)).toBe("image/png");
    expect(detectImageMime(WEBP_BYTES)).toBe("image/webp");
  });

  it("returns null for non-image or truncated payloads", () => {
    expect(detectImageMime(new Uint8Array([]))).toBeNull();
    expect(detectImageMime(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(detectImageMime(new TextEncoder().encode("<svg></svg>"))).toBeNull();
    expect(detectImageMime(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    // RIFF header without WEBP marker (e.g. WAV)
    expect(
      detectImageMime(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45]),
      ),
    ).toBeNull();
  });

  it("validates that detected type matches declared MIME header", () => {
    expect(hasMatchingImageSignature(JPEG_BYTES, "image/jpeg")).toBe(true);
    expect(hasMatchingImageSignature(PNG_BYTES, "image/png")).toBe(true);
    expect(hasMatchingImageSignature(WEBP_BYTES, "image/webp")).toBe(true);

    expect(hasMatchingImageSignature(PNG_BYTES, "image/jpeg")).toBe(false);
    expect(hasMatchingImageSignature(JPEG_BYTES, "image/png")).toBe(false);
    expect(hasMatchingImageSignature(new TextEncoder().encode("<html>"), "image/png")).toBe(false);
  });
});
