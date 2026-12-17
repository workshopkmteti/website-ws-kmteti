export const MIN_PASSWORD_LENGTH = 8;

const INDONESIAN_MOBILE_PATTERN = /^(?:\+62|62|0)8\d{8,11}$/;

export function isValidIndonesianPhone(phone: string): boolean {
  return INDONESIAN_MOBILE_PATTERN.test(phone.replace(/[\s-]/g, ""));
}
