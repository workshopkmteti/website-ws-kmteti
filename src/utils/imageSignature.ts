export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const RIFF_HEADER = [0x52, 0x49, 0x46, 0x46] as const;
const WEBP_HEADER = [0x57, 0x45, 0x42, 0x50] as const;

function matchesAt(bytes: Uint8Array, offset: number, signature: readonly number[]): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[offset + i] !== signature[i]) return false;
  }
  return true;
}

export function detectImageMime(bytes: Uint8Array): AllowedImageMime | null {
  if (matchesAt(bytes, 0, JPEG_SIGNATURE)) return "image/jpeg";
  if (matchesAt(bytes, 0, PNG_SIGNATURE)) return "image/png";
  if (matchesAt(bytes, 0, RIFF_HEADER) && matchesAt(bytes, 8, WEBP_HEADER)) {
    return "image/webp";
  }
  return null;
}

export function hasMatchingImageSignature(bytes: Uint8Array, declaredMime: string): boolean {
  const detected = detectImageMime(bytes);
  return detected !== null && detected === declaredMime;
}
