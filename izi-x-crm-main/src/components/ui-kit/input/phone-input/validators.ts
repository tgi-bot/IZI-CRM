const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;

export function isValidPhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') {
    return false;
  }

  return PHONE_E164_REGEX.test(phone.trim());
}
