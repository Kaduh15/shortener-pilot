import { z } from "zod";

export const MAX_URL_LENGTH = 2048;

const urlSchema = z
  .string({ invalid_type_error: "url deve ser texto" })
  .trim()
  .min(1)
  .max(MAX_URL_LENGTH)
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL deve ser http ou https válida");

export type UrlValidation =
  | { ok: true; url: string }
  | { ok: false };

/**
 * Valida e normaliza a URL recebida (trim + protocolo http/https).
 * Rejeita vazio, texto inválido, protocolos como javascript:/data: e
 * URLs acima de 2048 caracteres.
 */
export function validateUrl(value: unknown): UrlValidation {
  const result = urlSchema.safeParse(value);
  if (!result.success) {
    return { ok: false };
  }
  return { ok: true, url: result.data };
}
