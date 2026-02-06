export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export function validatePassword(password: string): boolean {
  if (!password || typeof password !== 'string') {
    return false;
  }

  const trimmedPassword = password.trim();

  if (
    trimmedPassword.length < MIN_PASSWORD_LENGTH ||
    trimmedPassword.length > MAX_PASSWORD_LENGTH
  ) {
    return false;
  }

  return true;
}
