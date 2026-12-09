import crypto from "node:crypto";

/** Código base62 válido e aleatório para preencher dados de teste. */
export function randomCode(): string {
  return crypto.randomBytes(7).toString("hex").slice(0, 7);
}
