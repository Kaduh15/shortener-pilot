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

export const MIN_CUSTOM_CODE_LENGTH = 3;
export const MAX_CUSTOM_CODE_LENGTH = 30;
const CUSTOM_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Nomes reservados às rotas fixas da aplicação. Comparação sem diferenciar
 * caixa. Toda rota fixa nova deve entrar aqui (fonte única).
 */
export const RESERVED_CODES: ReadonlySet<string> = new Set([
  "stats",
  "api",
  "health",
  "assets",
]);

export const INVALID_CUSTOM_CODE_MESSAGE =
  "Nome inválido. Use de 3 a 30 caracteres: letras, números, hífen ou sublinhado, sem espaços ou acentos.";
export const RESERVED_CUSTOM_CODE_MESSAGE = "Esse nome é reservado. Escolha outro nome.";

export type CustomCodeValidation =
  | { ok: true; customCode: string | null }
  | { ok: false; message: string };

/**
 * Valida o nome personalizado opcional.
 * Ausente, vazio ou só espaços => customCode null (código automático).
 * Caso contrário: trim, 3-30 caracteres em ^[A-Za-z0-9_-]+$ (caixa preservada)
 * e fora da lista de reservadas (comparação sem caixa).
 */
export function validateCustomCode(value: unknown): CustomCodeValidation {
  if (value === undefined || value === null) {
    return { ok: true, customCode: null };
  }
  if (typeof value !== "string") {
    return { ok: false, message: INVALID_CUSTOM_CODE_MESSAGE };
  }

  const customCode = value.trim();
  if (customCode === "") {
    return { ok: true, customCode: null };
  }
  if (
    customCode.length < MIN_CUSTOM_CODE_LENGTH ||
    customCode.length > MAX_CUSTOM_CODE_LENGTH ||
    !CUSTOM_CODE_PATTERN.test(customCode)
  ) {
    return { ok: false, message: INVALID_CUSTOM_CODE_MESSAGE };
  }
  if (RESERVED_CODES.has(customCode.toLowerCase())) {
    return { ok: false, message: RESERVED_CUSTOM_CODE_MESSAGE };
  }
  return { ok: true, customCode };
}
