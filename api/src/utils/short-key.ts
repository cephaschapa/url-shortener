import { nanoid } from "nanoid";

const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateShortKey(length = 7) {
  let result = "";

  for (let i = 0; i < length; i++) {
    const index = Math.floor(Math.random() * ALPHABET.length);
    result += ALPHABET[index];
  }

  return result;
}

export function generateNanoidShortKey(length = 7) {
  return nanoid(length);
}

export function isValidCustomAlias(alias: string) {
  return /^[a-zA-Z0-9_-]+$/.test(alias);
}

export const RESERVED_ALIASES = new Set([
  "api",
  "admin",
  "auth",
  "login",
  "register",
  "logout",
  "user",
  "short",
  "url",
  "dashboard",
  "health",
]);
